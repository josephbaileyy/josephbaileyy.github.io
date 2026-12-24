// Shows how the AM CVn light curve was made, the first time the card comes into view.
//
// It opens on one of the night's real images, cleaned with the May 20 flat
// (amcvn-frame.js), whose star then crosses the night and leaves a dot per image.
// If those pictures haven't loaded by then, or the visitor asked to save data, it
// starts from the dots instead.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle, drawn twice. Here:
//   1. the images sit in time order across the night's 111 minutes;
//   2. every image slides smoothly into its place in one cycle (the left half);
//   3. the right edge of the plot slides over and uncovers the second cycle,
//      whose copies are already in place, along with its time labels;
//   4. the means slide in from the left in one row, the fit line is drawn through them
//      from left to right, and its shading runs down from the line to the axis.
// A button in the corner then plays it again. Nothing fades. The drop shadows on the fit and means are left off while the
// figure moves, since redrawing them every frame makes phones stutter, and come
// back at the end, when the figure is exactly the still one.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

import { INTRO, createIntro, glide, loadFrames } from './amcvn-frame.js';

const HOLD = 500; // ms showing the night in time order
const FOLD = 2100; // ms for the images to slide into one cycle
const PAUSE = 300; // ms with one cycle shown
const EXTEND = 1300; // ms for the right edge to uncover the second cycle
const MEANS = 1400; // ms for the means to slide in
const LINE = 1400; // ms for the fit line to be drawn
const SHADE = 800; // ms for the shading to run down from it
const BEAT = 150; // ms between those three
const FOLD_START = HOLD;
const EXTEND_START = FOLD_START + FOLD + PAUSE;
const MEANS_START = EXTEND_START + EXTEND;
const LINE_START = MEANS_START + MEANS + BEAT;
const SHADE_START = LINE_START + LINE + BEAT;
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
  // The second cycle's copies stay where they are, hidden until the edge uncovers them.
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
  const middle = (left + right) / 2;
  // The means move as one row; their key stays put above them.
  const means = group('means');
  const key = means.querySelector('text');
  const row = document.createElementNS(SVG_NS, 'g');
  row.append(...[...means.children].filter((node) => node !== key));
  means.prepend(row);
  const slide = makeClip('amcvn-slide', left - 6);
  const label = makeClip('amcvn-key', left - 6);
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
  // The second cycle starts at the middle of the plot; its labels sit to the right of it.
  const reveal = makeClip('amcvn-reveal', middle - 4);
  const revealed = [
    group('echo'),
    ...[...group('fold-axis').querySelectorAll('text.tick')].filter(
      (node) => Number(node.getAttribute('x')) > middle + 1,
    ),
  ];

  const clipped = [
    [row, slide],
    [key, label],
    ...[...group('fit').children].map((node) => [node, node === shading ? shade : wipe]),
    ...revealed.map((node) => [node, reveal]),
  ];

  const shadowed = [
    ...svg.querySelectorAll('[data-amcvn="fit"] [filter], [data-amcvn="means"] [filter]'),
  ].map((node) => [node, node.getAttribute('filter')]);
  return {
    svg,
    group,
    points,
    intro,
    row,
    slide,
    label,
    wipe,
    shade,
    reveal,
    clipped,
    shadowed,
    box,
    left,
    right,
    top,
    bottom,
  };
}

function frame(figure, ms) {
  const { points, group, row, slide, label, wipe, shade, reveal, box, left, right, top, bottom } =
    figure;
  const folding = ms >= FOLD_START;
  group('time-axis').setAttribute('visibility', folding ? 'hidden' : 'visible');
  group('fold-axis').setAttribute('visibility', folding ? 'visible' : 'hidden');

  const fold = ease(clamp((ms - FOLD_START) / FOLD));
  points.forEach((point) => {
    point.node.setAttribute('cx', (point.night + (point.folded - point.night) * fold).toFixed(1));
  });
  // The right edge slides from the middle of the plot to its end.
  const extend = ease(clamp((ms - EXTEND_START) / EXTEND));
  // (20 past it: on phones the larger last label runs over the picture's edge.)
  const reach = (box.x + box.width + 20 - reveal.x) * extend;
  reveal.rect.setAttribute('width', reach.toFixed(1));

  // The means move as one row, so none of them cross, and appear at the plot's left edge.
  const arrived = glide(clamp((ms - MEANS_START) / MEANS));
  const away = (1 - arrived) * (right - left + 12);
  label.rect.setAttribute('width', (arrived * (right - left)).toFixed(1));
  row.setAttribute('transform', `translate(${(-away).toFixed(1)} 0)`);
  slide.rect.setAttribute('x', (slide.x + away).toFixed(1));
  slide.rect.setAttribute('width', away > right - left ? '0' : String(box.width));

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
  const { group, points, clipped, shadowed } = figure;
  points.forEach((point) => point.node.setAttribute('cx', point.folded.toFixed(1)));
  clipped.forEach(([node, clip]) => {
    node.removeAttribute('clip-path');
    clip.node.remove();
  });
  shadowed.forEach(([node, filter]) => node.setAttribute('filter', filter));
  figure.row.removeAttribute('transform');
  group('time-axis').setAttribute('opacity', '0');
  group('time-axis').removeAttribute('visibility');
  group('fold-axis').removeAttribute('visibility');
}

function replayButton() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'figure-replay';
  button.title = 'Replay';
  button.setAttribute('aria-label', 'Replay the AM CVn animation');
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8.5A7.5 7.5 0 1 1 4.5 12.5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  return button;
}

export function mountAmcvnFold(root) {
  const svg = root?.querySelector('[data-amcvn="dots"]')?.ownerSVGElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!svg || !('IntersectionObserver' in window) || reduce?.matches) return { destroy() {} };

  const figure = prepare(svg);
  const button = replayButton();
  let raf = 0;
  let waiting = true; // for the card's first time in view
  let opening = false; // true while the pictures are up
  let pictures = false; // true once they have loaded
  // Start from the night in time order, so the fold is the first thing seen.
  start(figure);

  const open = () => {
    opening = true;
    figure.intro.start();
  };
  const closeOpening = () => {
    if (opening) figure.intro.finish();
    opening = false;
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    closeOpening();
    finish(figure);
    button.classList.remove('is-playing');
  };
  const play = () => {
    waiting = false;
    button.classList.add('is-playing');
    let begin; // from the first frame's own clock, which can run behind performance.now()
    const step = (now) => {
      begin ??= now + (opening ? INTRO : 0);
      const ms = now - begin;
      if (ms >= END || reduce?.matches) {
        stop();
        svg.after(button);
        return;
      }
      if (ms < 0) figure.intro.frame(ms + INTRO);
      else {
        closeOpening();
        frame(figure, ms);
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  button.addEventListener('click', () => {
    if (raf) return;
    start(figure);
    if (pictures) open();
    play();
  });

  // Fetch the opening's pictures when the card is a screen or so away.
  const loader = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      loader.disconnect();
      loadFrames().then(
        () => {
          pictures = true;
          if (waiting) open();
        },
        () => {},
      );
    },
    { rootMargin: '100% 0px' },
  );
  if (!navigator.connection?.saveData) loader.observe(svg);

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      play();
    },
    { threshold: 0.5 },
  );
  observer.observe(svg);

  return {
    destroy() {
      waiting = false;
      loader.disconnect();
      observer.disconnect();
      stop();
      button.remove();
    },
  };
}
