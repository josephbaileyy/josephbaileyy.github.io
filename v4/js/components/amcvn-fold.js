// Shows how the AM CVn light curve was folded, the first time the card comes into view.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle, drawn twice. Here:
//   1. the images sit in time order across the night's 111 minutes;
//   2. every image slides smoothly into its place in one cycle (the left half);
//   3. that cycle extends smoothly into the second, as each image's copy moves
//      across by exactly one cycle;
//   4. the fit line and the means are drawn in from left to right.
// Nothing fades. The drop shadows on the fit and means are left off while the
// figure moves, since redrawing them every frame makes phones stutter, and come
// back at the end, when the figure is exactly the still one.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

const HOLD = 700; // ms showing the night in time order
const FOLD = 1700; // ms for the images to slide into one cycle
const PAUSE = 250; // ms with one cycle shown
const EXTEND = 1000; // ms for the cycle to extend into the second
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
  const echoes = [...group('echo').querySelectorAll('circle')];

  // Each image is drawn twice, once per cycle, in the same order in both groups.
  const points = [...dots.querySelectorAll('circle[data-t]')].map((node, i) => ({
    node,
    echo: echoes[i],
    night: left + (Number(node.dataset.t) / span) * (right - left),
    folded: Number(node.getAttribute('cx')),
    extended: Number(echoes[i].getAttribute('cx')),
  }));

  const box = svg.viewBox.baseVal;
  const clip = document.createElementNS(SVG_NS, 'clipPath');
  clip.id = 'amcvn-wipe';
  const rect = document.createElementNS(SVG_NS, 'rect');
  rect.setAttribute('x', String(box.x));
  rect.setAttribute('y', String(box.y));
  rect.setAttribute('height', String(box.height));
  rect.setAttribute('width', '0');
  clip.append(rect);

  const shadowed = [
    ...svg.querySelectorAll('[data-amcvn="fit"] [filter], [data-amcvn="means"] [filter]'),
  ].map((node) => [node, node.getAttribute('filter')]);
  return { svg, group, points, clip, rect, shadowed, box, left, right };
}

function frame(figure, ms) {
  const { points, group, rect, box, left, right } = figure;
  const folding = ms >= FOLD_START;
  group('time-axis').setAttribute('visibility', folding ? 'hidden' : 'visible');
  group('fold-axis').setAttribute('visibility', folding ? 'visible' : 'hidden');

  const fold = ease(clamp((ms - FOLD_START) / FOLD));
  const extend = ease(clamp((ms - EXTEND_START) / EXTEND));
  points.forEach((point) => {
    const x = point.night + (point.folded - point.night) * fold;
    point.node.setAttribute('cx', x.toFixed(1));
    // The copy for the second cycle sits under its image until the cycle extends.
    point.echo.setAttribute('visibility', extend > 0 ? 'visible' : 'hidden');
    point.echo.setAttribute('cx', (x + (point.extended - x) * extend).toFixed(1));
  });

  const w = ease(clamp((ms - WIPE_START) / WIPE));
  const edge = w >= 1 ? box.x + box.width : left + (right - left) * w;
  rect.setAttribute('width', String(Math.max(0, edge - box.x)));
}

function start(figure) {
  const { svg, group, clip, shadowed } = figure;
  svg.querySelector('defs').append(clip);
  ['fit', 'means'].forEach((name) => group(name).setAttribute('clip-path', 'url(#amcvn-wipe)'));
  shadowed.forEach(([node]) => node.removeAttribute('filter'));
  group('time-axis').setAttribute('opacity', '1');
  frame(figure, 0);
}

function finish(figure) {
  const { group, points, clip, shadowed } = figure;
  points.forEach((point) => {
    point.node.setAttribute('cx', point.folded.toFixed(1));
    point.echo.setAttribute('cx', point.extended.toFixed(1));
    point.echo.removeAttribute('visibility');
  });
  ['fit', 'means'].forEach((name) => group(name).removeAttribute('clip-path'));
  shadowed.forEach(([node, filter]) => node.setAttribute('filter', filter));
  clip.remove();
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
