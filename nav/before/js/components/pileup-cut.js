// Shows how the Higgs factory study clears the clutter, once, when the card comes into
// view. Joseph's poster shows the same steps: a di-Higgs event, the event with pileup, and
// what the cut leaves.
//
// The event is a small scene in three dimensions (higgs-scene.js), an explanation and not
// simulated data. The camera moves slowly round it the whole time, which is what makes its
// depth easy to see. Meanwhile:
//   1. two beams of light are drawn in from the sides and meet in the middle;
//   2. the particles from the Higgs bosons fly out of that collision;
//   3. seven extra collisions appear along the beam, one after another, and their
//      particles are drawn over the event;
//   4. the low angles (|cos θ| > 0.8) grow from the middle. What the extra collisions left
//      there goes pale as the edge passes; the particles from the Higgs stay.
// Then a button in the corner plays it again (figure-turns.js, which also makes the cards
// take turns). Nothing fades, and the last frame is the still figure.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

import { glide } from './amcvn-frame.js';
import { clamp, smooth, wipe } from './figure-drawing.js';
import { mountFigureTurn } from './figure-turns.js';
import { LABELS, STILL, TURN, attributes, draw, leader } from './higgs-scene.js';

const BEAMS_START = 300; // ms on the empty figure
const BEAM = 2300; // ms for the beams to reach the middle
const HIT = BEAMS_START + BEAM;
const FLASH = 300; // ms for the collision's dot to grow
const JETS_START = HIT + 100;
const JET = 2000; // ms for the particles to fly out
const PILE_START = 5500;
const SPOT_STEP = 400; // ms between one extra collision and the next
const SPOT = 260; // ms for its dot to grow
const TRACK = 1500; // ms to draw its particles
const CUT_START = 10100;
const CUT = 3200; // ms for the cut to grow to its full size
const REMOVED_START = CUT_START + CUT + 200;
const KEPT_START = REMOVED_START + 900;
const TAIL = 700; // ms to draw a label's last word
const END = KEPT_START + TAIL + 300;
const LEADER = 600; // ms to draw the line from a label to what it names
// When each label's words are drawn, for how long, and when its last word is, if later.
const WORDS = {
  light: [BEAMS_START + 300, 1000],
  jets: [JETS_START + 900, 1400, KEPT_START],
  pileup: [PILE_START + 500, 1000],
  cut: [CUT_START + 900, 900, REMOVED_START],
};

function prepare(svg) {
  const paths = [...svg.querySelectorAll('[data-higgs="event"] > path')];
  return {
    svg,
    pool: paths.map((node) => ({ node, last: {} })),
    labels: Object.keys(LABELS).map((name) => {
      const text = svg.querySelector(`[data-higgs-label="${name}"]`);
      const line = svg.querySelector(`[data-higgs-leader="${name}"]`);
      return {
        name,
        text,
        words: wipe(svg, text, `higgs-wipe-${name}`),
        line: line?.querySelector('path'),
        dot: line?.querySelector('circle'),
        radius: line?.querySelector('circle').r.baseVal.value,
      };
    }),
  };
}

// The scene gives its shapes from the farthest to the nearest, and the paths lie in that
// order, so each frame hands every path its next shape.
function show(figure, moment) {
  const { shapes, targets } = draw(moment);
  figure.pool.forEach(({ node, last }, i) => {
    Object.entries(attributes(shapes[i])).forEach(([name, value]) => {
      if (last[name] === value) return;
      last[name] = value;
      node.setAttribute(name, value);
    });
  });
  return targets;
}

function point({ name, line, dot, radius }, target, drawn, landed) {
  if (!line) return;
  const { from } = LABELS[name];
  const end = from.map((v, i) => v + (target[i] - v) * drawn);
  line.setAttribute('d', drawn ? leader(from, end) : '');
  dot.setAttribute('cx', target[0].toFixed(1));
  dot.setAttribute('cy', target[1].toFixed(1));
  dot.setAttribute('r', (radius * landed).toFixed(2));
}

function frame(figure, ms) {
  const since = (start, length) => clamp((ms - start) / length);
  const spot = (k) => PILE_START + k * SPOT_STEP;
  const targets = show(figure, {
    turn: TURN.from + (TURN.to - TURN.from) * glide(since(0, END)),
    beam: glide(since(BEAMS_START, BEAM)),
    hit: smooth(since(HIT - FLASH / 2, FLASH)),
    jets: smooth(since(JETS_START, JET)),
    edge: glide(since(CUT_START, CUT)),
    spot: (k) => smooth(since(spot(k), SPOT)),
    track: (k) => smooth(since(spot(k) + SPOT / 2, TRACK)),
  });

  figure.labels.forEach((label) => {
    const { name, text, words } = label;
    const [start, length, later] = WORDS[name];
    const { x } = LABELS[name];
    const drawn = glide(since(start, length));
    if (drawn) {
      // Measured as it is drawn, since phones use larger letters.
      const whole = text.getComputedTextLength() + 2;
      const first = later
        ? text.getSubStringLength(0, text.firstChild.data.length) + 0.5
        : whole;
      words.show(x + drawn * first + glide(since(later ?? 0, TAIL)) * (whole - first));
    } else {
      words.show(x - 2);
    }
    const lead = start + length * 0.6;
    point(label, targets[name], glide(since(lead, LEADER)), smooth(since(lead + LEADER - 50, 180)));
  });
}

function finish(figure) {
  const targets = show(figure, STILL);
  figure.labels.forEach((label) => {
    label.words.still();
    point(label, targets[label.name], 1, 1);
  });
}

export function mountPileupCut(root) {
  const svg = root?.querySelector('[data-higgs="event"]')?.ownerSVGElement;
  if (!svg) return { destroy() {} };
  const figure = prepare(svg);
  return mountFigureTurn(svg, 'Higgs factory', {
    // The empty figure, so the beams are the first thing drawn.
    reset: () => frame(figure, 0),
    frame: (ms) => frame(figure, ms),
    finish: () => finish(figure),
    // An empty figure would look broken while another one plays.
    wait: () => finish(figure),
    end: END,
  });
}
