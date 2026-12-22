// Shows how the AM CVn light curve was folded, the first time the card comes into view.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle, drawn twice. Here:
//   1. the images sit in time order across the night's 111 minutes;
//   2. every image slides smoothly into its place in one cycle (the left half);
//   3. the right edge of the plot slides over and uncovers the second cycle,
//      whose copies are already in place, along with its time labels;
//   4. the fit line and the means are drawn in from left to right.
// Nothing fades. The drop shadows on the fit and means are left off while the
// figure moves, since redrawing them every frame makes phones stutter, and come
// back at the end, when the figure is exactly the still one.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

const HOLD = 700; // ms showing the night in time order
const FOLD = 1700; // ms for the images to slide into one cycle
const PAUSE = 250; // ms with one cycle shown
const EXTEND = 1100; // ms for the right edge to uncover the second cycle
const WIPE = 1000; // ms for the fit and means to be drawn across
const FOLD_START = HOLD;
const EXTEND_START = FOLD_START + FOLD + PAUSE;
const WIPE_START = EXTEND_START + EXTEND - 150;
const END = WIPE_START + WIPE;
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
  }));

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
  const wipe = makeClip('amcvn-wipe', box.x);
  // The second cycle starts at the middle of the plot; its labels sit to the right of it.
  const reveal = makeClip('amcvn-reveal', middle - 4);
  const revealed = [
    group('echo'),
    ...[...group('fold-axis').querySelectorAll('text.tick')].filter(
      (node) => Number(node.getAttribute('x')) > middle + 1,
    ),
  ];

  const shadowed = [
    ...svg.querySelectorAll('[data-amcvn="fit"] [filter], [data-amcvn="means"] [filter]'),
  ].map((node) => [node, node.getAttribute('filter')]);
  return { svg, group, points, wipe, reveal, revealed, shadowed, box, left, right };
}

function frame(figure, ms) {
  const { points, group, wipe, reveal, box, left, right } = figure;
  const folding = ms >= FOLD_START;
  group('time-axis').setAttribute('visibility', folding ? 'hidden' : 'visible');
  group('fold-axis').setAttribute('visibility', folding ? 'visible' : 'hidden');

  const fold = ease(clamp((ms - FOLD_START) / FOLD));
  points.forEach((point) => {
    point.node.setAttribute('cx', (point.night + (point.folded - point.night) * fold).toFixed(1));
  });
  // The right edge slides from the middle of the plot to its end.
  const extend = ease(clamp((ms - EXTEND_START) / EXTEND));
  const reach = reveal.x + (box.x + box.width - reveal.x) * extend;
  reveal.rect.setAttribute('width', String(Math.max(0, reach - reveal.x)));

  const w = ease(clamp((ms - WIPE_START) / WIPE));
  const edge = w >= 1 ? box.x + box.width : left + (right - left) * w;
  wipe.rect.setAttribute('width', String(Math.max(0, edge - box.x)));
}

function start(figure) {
  const { svg, group, wipe, reveal, revealed, shadowed } = figure;
  svg.querySelector('defs').append(wipe.node, reveal.node);
  ['fit', 'means'].forEach((name) => group(name).setAttribute('clip-path', 'url(#amcvn-wipe)'));
  revealed.forEach((node) => node.setAttribute('clip-path', 'url(#amcvn-reveal)'));
  shadowed.forEach(([node]) => node.removeAttribute('filter'));
  group('time-axis').setAttribute('opacity', '1');
  frame(figure, 0);
}

function finish(figure) {
  const { group, points, wipe, reveal, revealed, shadowed } = figure;
  points.forEach((point) => point.node.setAttribute('cx', point.folded.toFixed(1)));
  ['fit', 'means'].forEach((name) => group(name).removeAttribute('clip-path'));
  revealed.forEach((node) => node.removeAttribute('clip-path'));
  shadowed.forEach(([node, filter]) => node.setAttribute('filter', filter));
  wipe.node.remove();
  reveal.node.remove();
  group('time-axis').setAttribute('opacity', '0');
  group('time-axis').removeAttribute('visibility');
  group('fold-axis').removeAttribute('visibility');
}

export function mountAmcvnFold(root) {
  const svg = root?.querySelector('[data-amcvn="dots"]')?.ownerSVGElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!svg || !('IntersectionObserver' in window) || reduce?.matches) return { destroy() {} };

  const figure = prepare(svg);
  // Start from the night in time order, so the fold is the first thing seen.
  start(figure);

  let raf = 0;
  const play = () => {
    const begin = performance.now();
    const step = (now) => {
      const ms = now - begin;
      if (ms >= END || reduce?.matches) {
        finish(figure);
        raf = 0;
        return;
      }
      frame(figure, ms);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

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
      observer.disconnect();
      cancelAnimationFrame(raf);
      finish(figure);
    },
  };
}
