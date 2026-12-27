// Shows how the AM CVn light curve was made, the first time the card comes into view.
//
// It opens on one of the night's real images, cleaned with the May 20 flat
// (amcvn-frame.js), whose star then crosses the night and leaves a dot per image.
// If those pictures don't load, or the visitor asked to save data, it starts from the
// dots instead.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle. Here:
//   1. the images sit in time order across the night's 111 minutes;
//   2. every image slides smoothly into its place in one cycle;
//   3. the means are drawn one by one from left to right;
//   4. the fit line is drawn from left to right, and its shading runs down to the axis.
//   5. a circle opens on the finished curve onto the star itself, in 3D, which stays and
//      keeps moving (amcvn-finale.js).
// A button in the corner then plays it again (figure-turns.js, which also keeps it from
// playing at the same time as the X17 card). Nothing fades. The drop shadows on the fit and means are left off while the
// figure moves, since redrawing them every frame makes phones stutter, and come
// back at the end, when the figure is exactly the still one, before the circle opens.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

import { INTRO, createIntro, glide, loadFrames } from './amcvn-frame.js';
import { FINALE, createFinale, loadFinale } from './amcvn-finale.js';
import { mountFigureTurn } from './figure-turns.js';

const PATIENCE = 3000; // ms to wait for the opening's pictures once the card is in view
const HOLD = 500; // ms showing the night in time order
const FOLD = 2100; // ms for the images to slide into one cycle
const PAUSE = 300; // ms with the folded cycle shown
const DRAW = 2200; // ms to draw the means
const LINE = 1400; // ms for the fit line to be drawn
const SHADE = 800; // ms for the shading to run down from it
const BEAT = 150; // ms between those
const FOLD_START = HOLD;
const DRAW_START = FOLD_START + FOLD + PAUSE;
const LINE_START = DRAW_START + DRAW + BEAT;
const SHADE_START = LINE_START + LINE + BEAT;
const REST = 700; // ms on the finished curve before the circle opens
const END = SHADE_START + SHADE;
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const clamp = (u) => Math.max(0, Math.min(1, u));
const SVG_NS = 'http://www.w3.org/2000/svg';

function prepare(svg) {
  const group = (name) => svg.querySelector(`[data-amcvn="${name}"]`);
  const dots = group('dots');
  const span = Number(dots.dataset.span);
  // The plot runs from the first tick to the last: read both from the fold axis.
  const ticks = [...group('fold-axis').querySelectorAll('text.tick')].map((node) =>
    Number(node.getAttribute('x')),
  );
  const [left, right] = [Math.min(...ticks), Math.max(...ticks)];
  const points = [...dots.querySelectorAll('circle[data-t]')].map((node) => ({
    node,
    night: left + (Number(node.dataset.t) / span) * (right - left),
    folded: Number(node.getAttribute('cx')),
    cy: Number(node.getAttribute('cy')),
  }));
  const intro = createIntro({ svg, points, dots, timeAxis: group('time-axis'), left, right });

  const box = svg.viewBox.baseVal;
  const makeClip = (id, x) => {
    const node = document.createElementNS(SVG_NS, 'clipPath');
    node.id = id;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(box.y));
    rect.setAttribute('height', String(box.height));
    rect.setAttribute('width', '0');
    node.append(rect);
    return { node, rect, x };
  };
  const label = makeClip('amcvn-key', left - 6); // the means' key, uncovered with them
  const wipe = makeClip('amcvn-wipe', box.x);
  const shade = makeClip('amcvn-shade', box.x);
  shade.rect.setAttribute('width', String(box.width));
  const shading = group('fit').querySelector('polygon');
  const heights = shading
    .getAttribute('points')
    .trim()
    .split(/\s+/)
    .map((pair) => Number(pair.split(',')[1]));
  const [top, bottom] = [Math.min(...heights), Math.max(...heights)];

  // Everything the front draws as it crosses: a dot or mean grows from its centre over
  // `reach` units, and an error bar opens from its middle.
  const number = (node, name) => Number(node.getAttribute(name));
  const circle = (reach) => (node) => ({
    x: number(node, 'cx'),
    reach,
    size: number(node, 'r'),
    node,
  });
  const drawn = [
    ...[...group('means').querySelectorAll('circle')].map(circle(22)),
    ...[...group('means').querySelectorAll('line')].map((node) => ({
      x: number(node, 'x1'),
      reach: 22,
      bar: [number(node, 'y1'), number(node, 'y2')],
      node,
    })),
  ];

  const clipped = [
    [group('means').querySelector('text'), label],
    ...[...group('fit').children].map((node) => [node, node === shading ? shade : wipe]),
  ];

  const shadowed = [
    ...svg.querySelectorAll('[data-amcvn="fit"] [filter], [data-amcvn="means"] [filter]'),
  ].map((node) => [node, node.getAttribute('filter')]);
  return {
    svg,
    group,
    points,
    intro,
    drawn,
    label,
    wipe,
    shade,
    clipped,
    shadowed,
    box,
    left,
    right,
    top,
    bottom,
  };
}

function drawMark({ node, size, bar }, grown) {
  if (size) {
    node.setAttribute('r', (size * grown).toFixed(2));
    return;
  }
  const middle = (bar[0] + bar[1]) / 2;
  node.setAttribute('y1', (middle + (bar[0] - middle) * grown).toFixed(1));
  node.setAttribute('y2', (middle + (bar[1] - middle) * grown).toFixed(1));
}

function frame(figure, ms) {
  const { points, group, drawn, label, wipe, shade, box, left, right, top, bottom } = figure;
  const folding = ms >= FOLD_START;
  group('time-axis').setAttribute('visibility', folding ? 'hidden' : 'visible');
  group('fold-axis').setAttribute('visibility', folding ? 'visible' : 'hidden');

  const fold = ease(clamp((ms - FOLD_START) / FOLD));
  points.forEach((point) => {
    point.node.setAttribute('cx', (point.night + (point.folded - point.night) * fold).toFixed(1));
  });
  // A front crosses the plot, drawing what it passes; it ends far enough past the edge
  // for the last mean to be whole.
  const front = left + glide(clamp((ms - DRAW_START) / DRAW)) * (right - left + 24);
  drawn.forEach((mark) => {
    const grown = clamp((front - mark.x) / mark.reach);
    if (grown === mark.grown) return;
    mark.grown = grown;
    drawMark(mark, grown);
  });
  label.rect.setAttribute('width', (front - left).toFixed(1));

  const line = ease(clamp((ms - LINE_START) / LINE));
  wipe.rect.setAttribute('width', line > 0 ? (left + (right + 4 - left) * line).toFixed(1) : '0');

  const shaded = ease(clamp((ms - SHADE_START) / SHADE));
  shade.rect.setAttribute('height', (top - box.y + (bottom - top) * shaded).toFixed(1));
}

function start(figure) {
  const { svg, group, clipped, shadowed } = figure;
  clipped.forEach(([node, clip]) => {
    svg.querySelector('defs').append(clip.node);
    node.setAttribute('clip-path', `url(#${clip.node.id})`);
  });
  shadowed.forEach(([node]) => node.removeAttribute('filter'));
  group('time-axis').setAttribute('opacity', '1');
  frame(figure, 0);
}

function finish(figure) {
  const { group, points, drawn, clipped, shadowed } = figure;
  points.forEach((point) => point.node.setAttribute('cx', point.folded.toFixed(1)));
  clipped.forEach(([node, clip]) => {
    node.removeAttribute('clip-path');
    clip.node.remove();
  });
  shadowed.forEach(([node, filter]) => node.setAttribute('filter', filter));
  drawn.forEach((mark) => {
    mark.grown = 1;
    drawMark(mark, 1);
  });
  group('time-axis').setAttribute('opacity', '0');
  group('time-axis').removeAttribute('visibility');
  group('fold-axis').removeAttribute('visibility');
}

export function mountAmcvnFold(root) {
  const svg = root?.querySelector('[data-amcvn="dots"]')?.ownerSVGElement;
  if (!svg) return { destroy() {} };

  const figure = prepare(svg);
  const saveData = Boolean(navigator.connection?.saveData);
  let opening = false; // true while the pictures are up
  let pictures = false; // true once they have loaded
  let used = false; // true once it has played
  let film = null; // the 3D view's film, once it has loaded
  let finale = null; // the 3D view, while it is there
  let folded = false; // true once the curve is finished and the 3D view has its turn

  const open = () => {
    opening = true;
    figure.intro.start();
  };
  const closeOpening = () => {
    if (opening) figure.intro.finish();
    opening = false;
  };
  const settle = () => {
    closeOpening();
    finish(figure);
  };
  const prepareFinale = () => {
    if (finale || !film) return;
    finale = createFinale(svg, figure.group('fit').querySelector('polyline'), film);
  };
  const closeFinale = () => {
    finale?.destroy();
    finale = null;
    folded = false;
  };
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  let arrive;
  const loaded = new Promise((resolve) => {
    arrive = resolve;
  });
  const turn = mountFigureTurn(svg, 'AM CVn', {
    // The card shows the opening's dark frame until its pictures are in, so someone who
    // jumps straight to it sees the opening too.
    reset() {
      closeFinale();
      start(figure);
      if (used ? pictures : !saveData) open();
    },
    load() {
      if (saveData) return undefined;
      const late = new Promise((resolve) => {
        setTimeout(resolve, PATIENCE);
      });
      return Promise.race([loaded, late]);
    },
    begin() {
      used = true;
      if (!pictures) closeOpening();
      prepareFinale();
      return opening ? -INTRO : 0;
    },
    frame(ms) {
      if (ms < 0) {
        figure.intro.frame(ms + INTRO);
        return;
      }
      closeOpening();
      if (ms < END) {
        prepareFinale();
        frame(figure, ms);
        return;
      }
      if (!folded) settle();
      folded = true;
      finale?.frame(Math.max(0, ms - END - REST));
    },
    // It ends on the 3D view; without one, or once motion is turned off, on the curve.
    finish() {
      if (!folded) settle();
      if (finale && folded && !reduce?.matches) finale.live();
      else closeFinale();
    },
    // On another card's turn it shows the finished light curve, as the other cards do.
    wait: settle,
    get end() {
      return finale ? END + REST + FINALE : END;
    },
  });

  // Fetch the opening's pictures when the card is a screen or so away.
  if (saveData || reduce?.matches || !('IntersectionObserver' in window)) return turn;
  const loader = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      loader.disconnect();
      loadFrames()
        .then(() => {
          pictures = true;
        })
        .catch(() => {})
        .finally(arrive);
      loadFinale()
        .then((loadedFilm) => {
          film = loadedFilm;
        })
        .catch(() => {});
    },
    { rootMargin: '100% 0px' },
  );
  loader.observe(svg);

  return {
    destroy() {
      loader.disconnect();
      turn.destroy();
      closeFinale();
    },
  };
}
