// Shows how the AM CVn light curve was folded, the first time the card comes into view.
//
// The still figure (content/amcvn-figure.js, drawn by scripts/amcvn-folded-svg.py)
// shows the night's 138 images folded onto the 1050 s cycle, drawn twice. Here:
//   1. the images sit in time order across the night's 111 minutes;
//   2. the night stretches until 35 minutes (two cycles) fill the plot, so the
//      first two cycles are already in place and the rest runs off to the right;
//   3. the rest of the night comes back in 35-minute strips, one at a time, each
//      sliding left and landing on top of the first, so the wave builds up;
//   4. each image then copies itself into the other cycle, as in the still figure;
//   5. the fit line and the means are drawn in from left to right.
// Nothing fades. The drop shadows on the fit and means are left off while the
// figure moves, since redrawing them every frame makes phones stutter, and come
// back at the end, when the figure is exactly the still one.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

const HOLD = 700; // ms showing the night in time order
const STRETCH = 900; // ms for the night to stretch to two cycles
const PAUSE = 250; // ms before the strips start coming back
const STEP = 650; // ms for each strip's slide
const GAP = 120; // ms between strips
const TWIN = 650; // ms for each image to copy itself into the other cycle
const WIPE = 1000; // ms for the fit and means to be drawn across
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const clamp = (u) => Math.max(0, Math.min(1, u));
const SVG_NS = 'http://www.w3.org/2000/svg';

function prepare(svg) {
  const group = (name) => svg.querySelector(`[data-amcvn="${name}"]`);
  const dots = group('dots');
  const span = Number(dots.dataset.span);
  const period = Number(dots.dataset.period);
  // The plot runs from the first tick to the last: read both from the fold axis.
  const ticks = [...group('fold-axis').querySelectorAll('text.tick')].map((node) =>
    Number(node.getAttribute('x')),
  );
  const [left, right] = [Math.min(...ticks), Math.max(...ticks)];
  const width = right - left; // two cycles
  const echoes = [...group('echo').querySelectorAll('circle')];

  // Each image is drawn twice, once per cycle, in the same order in both groups.
  const points = [...dots.querySelectorAll('circle[data-t]')].map((node, i) => {
    const t = Number(node.dataset.t);
    const folded = [Number(node.getAttribute('cx')), Number(echoes[i].getAttribute('cx'))];
    const phase = (folded[0] - left) / (width / 2);
    const cycle = Math.round(t / period - phase);
    return {
      nodes: [node, echoes[i]],
      folded,
      own: cycle % 2, // which half of the plot this image's own cycle lands in
      strip: Math.floor(cycle / 2),
      night: left + (t / span) * width,
      stretched: left + ((cycle + phase) * width) / 2,
    };
  });
  const strips = Math.max(...points.map((point) => point.strip));

  const timeline = { stretch: HOLD, strips: HOLD + STRETCH + PAUSE };
  timeline.twin = timeline.strips + strips * (STEP + GAP) + 100;
  timeline.wipe = timeline.twin + TWIN - 100;
  timeline.end = timeline.wipe + WIPE;

  const box = svg.viewBox.baseVal;
  const clip = (id, x, w) => {
    const node = document.createElementNS(SVG_NS, 'clipPath');
    node.id = id;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(box.y));
    rect.setAttribute('height', String(box.height));
    rect.setAttribute('width', String(w));
    node.append(rect);
    return { node, rect };
  };
  // Dots outside the two cycles stay hidden off to the right until their strip arrives.
  const plot = clip('amcvn-plot', left - 4, width + 8);
  const wipe = clip('amcvn-wipe', box.x, 0);

  const shadowed = [
    ...svg.querySelectorAll('[data-amcvn="fit"] [filter], [data-amcvn="means"] [filter]'),
  ].map((node) => [node, node.getAttribute('filter')]);
  return { svg, group, points, strips, timeline, plot, wipe, shadowed, box, left, width };
}

function frame(figure, ms) {
  const { points, strips, group, timeline, wipe, box, left, width } = figure;
  const stretched = ms >= timeline.stretch;
  group('time-axis').setAttribute('visibility', stretched ? 'hidden' : 'visible');
  group('fold-axis').setAttribute('visibility', stretched ? 'visible' : 'hidden');

  const s = ease(clamp((ms - timeline.stretch) / STRETCH));
  // Strip k has come back k steps; the strips still out move along together.
  const moved = [0];
  for (let j = 1; j <= strips; j += 1) {
    moved[j] = moved[j - 1] + ease(clamp((ms - timeline.strips - (j - 1) * (STEP + GAP)) / STEP));
  }
  const twin = ease(clamp((ms - timeline.twin) / TWIN));

  points.forEach((point) => {
    const x = point.night + (point.stretched - point.night) * s - moved[point.strip] * width;
    const [own, other] = [point.nodes[point.own], point.nodes[1 - point.own]];
    own.setAttribute('cx', x.toFixed(1));
    // The copy for the other cycle leaves from the image once it has landed.
    other.setAttribute('visibility', twin > 0 ? 'visible' : 'hidden');
    other.setAttribute('cx', (x + (point.folded[1 - point.own] - x) * twin).toFixed(1));
  });

  const w = ease(clamp((ms - timeline.wipe) / WIPE));
  const edge = w >= 1 ? box.x + box.width : left + width * w;
  wipe.rect.setAttribute('width', String(Math.max(0, edge - box.x)));
}

function start(figure) {
  const { svg, group, plot, wipe, shadowed } = figure;
  svg.querySelector('defs').append(plot.node, wipe.node);
  ['dots', 'echo'].forEach((name) => group(name).setAttribute('clip-path', 'url(#amcvn-plot)'));
  ['fit', 'means'].forEach((name) => group(name).setAttribute('clip-path', 'url(#amcvn-wipe)'));
  shadowed.forEach(([node]) => node.removeAttribute('filter'));
  group('time-axis').setAttribute('opacity', '1');
  frame(figure, 0);
}

function finish(figure) {
  const { group, points, plot, wipe, shadowed } = figure;
  points.forEach((point) =>
    point.nodes.forEach((node, k) => {
      node.setAttribute('cx', point.folded[k].toFixed(1));
      node.removeAttribute('visibility');
    }),
  );
  ['dots', 'echo', 'fit', 'means'].forEach((name) => group(name).removeAttribute('clip-path'));
  shadowed.forEach(([node, filter]) => node.setAttribute('filter', filter));
  plot.node.remove();
  wipe.node.remove();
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
      if (ms >= figure.timeline.end || reduce?.matches) {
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
