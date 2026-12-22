// Replays the fold on the AM CVn card the first time it comes into view.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle. Here the dots start
// where they were taken, spread across the night's 111 minutes, then slide onto
// their place in the cycle. Once folded, the repeat cycle, the binned means and the
// double-wave fit come in, and the figure ends exactly as the still one.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

const HOLD = 700; // ms showing the night in time order
const FOLD = 1300; // ms for each dot's slide
const STAGGER = 600; // ms between the first and last image starting to slide
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const clamp = (u) => Math.max(0, Math.min(1, u));

// Each fade: [group, start ms, length ms, opacity from, opacity to].
const fades = [
  ['time-axis', HOLD + 500, 500, 1, 0],
  ['fold-axis', HOLD + 800, 500, 0, 1],
  ['echo', HOLD + STAGGER + FOLD - 200, 450, 0, 1],
  ['fit', HOLD + STAGGER + FOLD, 700, 0, 1],
  ['means', HOLD + STAGGER + FOLD + 500, 450, 0, 1],
];
const END = HOLD + STAGGER + FOLD + 1100;

function prepare(svg) {
  const group = (name) => svg.querySelector(`[data-amcvn="${name}"]`);
  const dots = group('dots');
  const span = Number(dots.dataset.span);
  // The plot runs from the first tick to the last: read both from the fold axis.
  const ticks = [...group('fold-axis').querySelectorAll('text.tick')].map((node) =>
    Number(node.getAttribute('x')),
  );
  const [left, right] = [Math.min(...ticks), Math.max(...ticks)];
  const points = [...dots.querySelectorAll('circle[data-t]')].map((node) => {
    const t = Number(node.dataset.t);
    return {
      node,
      folded: Number(node.getAttribute('cx')),
      night: left + (t / span) * (right - left),
      delay: (t / span) * STAGGER,
    };
  });
  const line = group('fit').querySelector('polyline');
  return { group, points, line };
}

function frame(figure, ms) {
  const { points, group, line } = figure;
  points.forEach((point) => {
    const u = ease(clamp((ms - HOLD - point.delay) / FOLD));
    point.node.setAttribute('cx', (point.night + (point.folded - point.night) * u).toFixed(1));
  });
  fades.forEach(([name, start, length, from, to]) => {
    const u = clamp((ms - start) / length);
    group(name).style.opacity = String(from + (to - from) * u);
  });
  const draw = clamp((ms - fades[3][1]) / 900);
  line.style.strokeDashoffset = String(1 - ease(draw));
}

function finish(figure) {
  figure.points.forEach((point) => point.node.setAttribute('cx', point.folded.toFixed(1)));
  fades.forEach(([name]) => figure.group(name).style.removeProperty('opacity'));
  figure.line.removeAttribute('pathLength');
  figure.line.style.removeProperty('stroke-dasharray');
  figure.line.style.removeProperty('stroke-dashoffset');
}

export function mountAmcvnFold(root) {
  const svg = root?.querySelector('[data-amcvn="dots"]')?.ownerSVGElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!svg || !('IntersectionObserver' in window) || reduce?.matches) return { destroy() {} };

  const figure = prepare(svg);
  // Start from the night in time order, so the fold is the first thing seen.
  figure.line.setAttribute('pathLength', '1');
  figure.line.style.strokeDasharray = '1';
  frame(figure, 0);

  let raf = 0;
  const play = () => {
    const start = performance.now();
    const step = (now) => {
      const ms = now - start;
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
