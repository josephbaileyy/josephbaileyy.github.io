// Replays the fold on the AM CVn card the first time it comes into view.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle, twice. Here each image
// starts where it was taken, spread across the night's 111 minutes, then slides
// into its place in both cycles. After that the fit line and the means are drawn
// in from left to right. Nothing fades: things move, or are uncovered by the wipe.
//
// The drop shadows on the fit and the means are left off while the figure moves,
// since redrawing them every frame is what makes phones stutter, and come back at
// the end, when the figure is exactly the still one.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

const HOLD = 600; // ms showing the night in time order
const FOLD = 1500; // ms for each image's slide
const STAGGER = 400; // ms between the first and last image starting to slide
const WIPE_START = HOLD + STAGGER + FOLD - 150;
const WIPE = 1100; // ms for the fit and means to be drawn across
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
  const points = [...dots.querySelectorAll('circle[data-t]')].map((node, i) => {
    const t = Number(node.dataset.t);
    return {
      nodes: [node, echoes[i]],
      folded: [Number(node.getAttribute('cx')), Number(echoes[i].getAttribute('cx'))],
      night: left + (t / span) * (right - left),
      delay: (t / span) * STAGGER,
    };
  });

  const wiped = [group('fit'), group('means')];
  const shadowed = [
    ...svg.querySelectorAll('[data-amcvn="fit"] [filter], [data-amcvn="means"] [filter]'),
  ].map((node) => [node, node.getAttribute('filter')]);
  const clip = document.createElementNS(SVG_NS, 'clipPath');
  clip.id = 'amcvn-wipe';
  const rect = document.createElementNS(SVG_NS, 'rect');
  const box = svg.viewBox.baseVal;
  rect.setAttribute('x', String(box.x));
  rect.setAttribute('y', String(box.y));
  rect.setAttribute('height', String(box.height));
  rect.setAttribute('width', '0');
  clip.append(rect);

  return { svg, group, points, wiped, shadowed, clip, rect, box, left, right };
}

function frame(figure, ms) {
  const { points, group, rect, box, left, right } = figure;
  // The axis switches from the night to the cycle as the images set off.
  const folding = ms >= HOLD;
  group('time-axis').setAttribute('visibility', folding ? 'hidden' : 'visible');
  group('fold-axis').setAttribute('visibility', folding ? 'visible' : 'hidden');
  points.forEach((point) => {
    const u = ease(clamp((ms - HOLD - point.delay) / FOLD));
    point.nodes.forEach((node, k) => {
      node.setAttribute('cx', (point.night + (point.folded[k] - point.night) * u).toFixed(1));
    });
  });
  // The wipe uncovers the fit and means across the plot, then the margin beyond.
  const w = ease(clamp((ms - WIPE_START) / WIPE));
  const edge = w >= 1 ? box.x + box.width : left + (right - left) * w;
  rect.setAttribute('width', String(Math.max(0, edge - box.x)));
}

function start(figure) {
  const { svg, group, wiped, shadowed, clip } = figure;
  svg.querySelector('defs').append(clip);
  wiped.forEach((node) => node.setAttribute('clip-path', 'url(#amcvn-wipe)'));
  shadowed.forEach(([node]) => node.removeAttribute('filter'));
  group('time-axis').setAttribute('opacity', '1');
  frame(figure, 0);
}

function finish(figure) {
  const { group, points, wiped, shadowed, clip } = figure;
  points.forEach((point) =>
    point.nodes.forEach((node, k) => node.setAttribute('cx', point.folded[k].toFixed(1))),
  );
  wiped.forEach((node) => node.removeAttribute('clip-path'));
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
