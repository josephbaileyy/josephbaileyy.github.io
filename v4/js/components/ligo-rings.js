// Shows how one ring photo gives a mirror's focal length, once, when the card comes into
// view.
//
// The still figure (content/research-figures.js, drawn by scripts/research-schematics.py)
// holds a real ring photo from Joseph's LIGO note, its real brightness, and a beam model
// fitted to it. Here:
//   1. the light is drawn from the laser to the splitter, out to the two mirrors, back,
//      and down to the camera;
//   2. the rings it makes there are drawn from their centre outward;
//   3. a line reaches out from the centre while the plot beside it draws the brightness at
//      that same distance, averaged all the way round (the thin circle);
//   4. the beam model is drawn through it, then the focal length that
//      the note gets this way.
// Then a button in the corner plays it again (figure-turns.js, which also makes the cards
// take turns). Nothing fades, and the last frame is exactly the still figure.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

import { glide } from './amcvn-frame.js';
import { clamp, make, pictureIn, smooth, stroke, wipe } from './figure-drawing.js';
import { mountFigureTurn } from './figure-turns.js';

// When each part of the light sets off, and for how long it travels.
const LIGHT = { in: [400, 800], out: [1200, 1000], back: [2200, 1000], camera: [3200, 900] };
const RINGS = 4300;
const GROW = 2300; // ms for the rings to be drawn
const SWEEP_START = RINGS + GROW + 500;
const SWEEP = 4800; // ms for the line to reach the outer rings
const FIT_START = SWEEP_START + SWEEP + 500;
const FIT = 3000; // ms to draw the beam model
const ANSWER_START = FIT_START + FIT + 300;
const ANSWER = 1500; // ms to draw the result
const END = ANSWER_START + ANSWER;
const KEY = 500; // ms to draw a word that names a curve

function prepare(svg) {
  const parts = (name) => [...svg.querySelectorAll(`[data-ligo="${name}"]`)];
  const [radius] = parts('radius');
  const [letter] = parts('r');
  const [centre] = parts('centre');
  const at = (node, ...names) => names.map((name) => Number(node.getAttribute(name)));
  const [x1, y1, x2, y2] = at(radius, 'x1', 'y1', 'x2', 'y2');
  const rings = svg.querySelector('#ligo-ring-clip circle');
  const curve = parts('brightness')[0]
    .querySelector('polyline')
    .getAttribute('points')
    .split(' ')
    .map((pair) => pair.split(',').map(Number));
  const pen = make('circle', { r: 2.6, fill: '#1b1b1a' });
  const reach = Math.hypot(x2 - x1, y2 - y1);
  const round = make('circle', { cx: x1, cy: y1, fill: 'none', stroke: '#fff', 'stroke-width': 1 });
  const drawn = (name) => ({ name, ...wipe(svg, parts(name)[0], `ligo-wipe-${name}`) });
  return {
    svg,
    light: Object.keys(LIGHT).flatMap((name) =>
      parts(name).map((node) => ({ name, ...stroke(node) })),
    ),
    rings,
    size: rings.r.baseVal.value,
    radius,
    line: [x1, y1, x2, y2],
    reach,
    letter,
    letterAt: at(letter, 'x', 'y'),
    centre,
    round,
    curve,
    pen,
    // Where the words start, measured because phones use larger letters.
    keys: ['photo-key', 'fit-key'].map((name) => {
      const [key] = parts(name);
      return at(key, 'x')[0] - key.getComputedTextLength() - 2;
    }),
    wipes: ['brightness', 'photo-key', 'fit', 'fit-key', 'answer'].map(drawn),
  };
}

function frame(figure, ms) {
  const since = (start, length) => clamp((ms - start) / length);
  figure.light.forEach((beam) => beam.show(glide(since(...LIGHT[beam.name]))));
  figure.rings.setAttribute('r', (figure.size * smooth(since(RINGS, GROW))).toFixed(2));

  // The line in the photo and the plot beside it are always at the same distance.
  const { line, radius, letter, letterAt, centre, round, curve, pen } = figure;
  const [x1, y1, x2, y2] = line;
  const reached = glide(since(SWEEP_START, SWEEP));
  const sweeping = reached > 0 && reached < 1;
  const visible = (node, shown) => node.setAttribute('visibility', shown ? 'inherit' : 'hidden');
  visible(radius, reached > 0);
  visible(letter, reached > 0.12);
  visible(centre, ms >= SWEEP_START - 300);
  visible(round, sweeping);
  visible(pen, sweeping);
  radius.setAttribute('x2', (x1 + (x2 - x1) * reached).toFixed(2));
  radius.setAttribute('y2', (y1 + (y2 - y1) * reached).toFixed(2));
  letter.setAttribute('x', (x1 + (letterAt[0] - x1) * reached).toFixed(2));
  letter.setAttribute('y', (y1 + (letterAt[1] - y1) * reached - 5 * (1 - reached)).toFixed(2));
  round.setAttribute('r', (figure.reach * reached).toFixed(2));
  const left = curve[0][0];
  const x = left + (curve.at(-1)[0] - left) * reached;
  const next = Math.max(1, curve.findIndex((point) => point[0] >= x));
  const [[xa, ya], [xb, yb]] = [curve[next - 1], curve[next]];
  pen.setAttribute('cx', x.toFixed(2));
  pen.setAttribute('cy', (ya + ((yb - ya) * (x - xa)) / (xb - xa)).toFixed(2));

  const width = figure.svg.viewBox.baseVal.width;
  const across = (start, length, from, to) => from + glide(since(start, length)) * (to - from);
  const edges = {
    brightness: reached < 1 ? x : width + 10,
    'photo-key': across(SWEEP_START, KEY, figure.keys[0], width + 10),
    fit: across(FIT_START, FIT, left - 2, width),
    'fit-key': across(FIT_START, KEY, figure.keys[1], width + 10),
    answer: across(ANSWER_START, ANSWER, 95, width - 95),
  };
  figure.wipes.forEach((part) => part.show(edges[part.name]));
}

function start(figure) {
  figure.radius.before(figure.round);
  figure.svg.append(figure.pen);
  frame(figure, 0);
}

function finish(figure) {
  const { line, radius, letter, letterAt, centre, rings } = figure;
  figure.light.forEach((beam) => beam.still());
  figure.wipes.forEach((part) => part.still());
  rings.setAttribute('r', String(figure.size));
  radius.setAttribute('x2', String(line[2]));
  radius.setAttribute('y2', String(line[3]));
  letter.setAttribute('x', String(letterAt[0]));
  letter.setAttribute('y', String(letterAt[1]));
  [radius, letter, centre].forEach((node) => node.removeAttribute('visibility'));
  figure.round.remove();
  figure.pen.remove();
}

export function mountLigoRings(root) {
  const svg = root?.querySelector('[data-ligo="radius"]')?.ownerSVGElement;
  if (!svg) return { destroy() {} };
  const figure = prepare(svg);
  return mountFigureTurn(svg, 'LIGO rings', {
    // The setup with its light off, so the light is the first thing drawn.
    reset: () => start(figure),
    frame: (ms) => frame(figure, ms),
    finish: () => finish(figure),
    load: () => pictureIn(svg),
    wait: () => finish(figure),
    end: END,
  });
}
