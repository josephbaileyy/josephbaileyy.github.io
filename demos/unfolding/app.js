import * as E from './engine.js';
import { A, B, MAX_STEPS, TOLERANCE, binned, data, steps, surplus } from './story.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = {
  ink: '#1b1b1a',
  paper: '#f9f8f3',
  muted: '#62605a',
  // One meaning per color, shared with the homepage figure.
  guess: '#8a867c', // starting guess (simulation)
  measured: '#98795a', // what the detector recorded
  unfolded: '#2b5d86', // unbinned result
  binned: '#9487cc', // binned result: a wide pale line, so it reads apart from the thin blue one
  warn: '#aa5643', // only for "more than 10% off"
  rule: '#dedbd3',
  grid: '#ece9e1',
  band: '#efece4',
};

// One name per thing, used by every graph's key.
const NAMES = {
  truth: 'What really happened',
  measured: 'What the detector recorded',
  guess: 'Starting guess',
  unfolded: 'Unfolded',
  off: `More than ${TOLERANCE * 100}% off`,
};

const pct = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100))}%`;
const fineW = E.TRUE_MAX / E.NT;
const density = (fine) => Array.from(fine, (v) => v / fineW);
const centers = E.binWidths.map((w, i) => E.TRUTH_EDGES[i] + w / 2);

function el(name, attrs, parent, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  parent.appendChild(node);
  return node;
}
const path = (pts) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');

// Phones get a narrower drawing so the labels stay readable.
const narrowQuery = window.matchMedia('(max-width: 640px)');
let narrow = narrowQuery.matches;

// Shared axes: true muon transverse momentum, 0 to 2 GeV/c.
function axes(
  svg,
  ymax,
  { yTicks = [], yFormat = String, band, height = 336, yLabel } = {},
) {
  svg.replaceChildren();
  const W = narrow ? 600 : 900;
  const H = narrow ? Math.round(height * 1.25) : height;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const box = narrow
    ? { x: 64, y: 34, w: 516, h: H - 34 - 62 }
    : { x: 50, y: 30, w: 830, h: H - 30 - 46 };
  const x = (v) => box.x + (v / E.TRUE_MAX) * box.w;
  const y = (v) => box.y + box.h - (v / ymax) * box.h;
  if (band)
    el(
      'rect',
      { x: box.x, width: box.w, y: y(band[1]), height: y(band[0]) - y(band[1]), fill: C.band },
      svg,
    );
  for (const t of yTicks) {
    el('line', { x1: box.x, x2: box.x + box.w, y1: y(t), y2: y(t), stroke: C.grid }, svg);
    el('text', { x: box.x - 8, y: y(t) + 5, 'text-anchor': 'end' }, svg, yFormat(t));
  }
  if (yLabel) el('text', { x: 0, y: box.y - (narrow ? 14 : 12) }, svg, yLabel);
  el(
    'line',
    { x1: box.x, x2: box.x + box.w, y1: box.y + box.h, y2: box.y + box.h, stroke: C.rule },
    svg,
  );
  const below = box.y + box.h + (narrow ? 26 : 18);
  for (const t of [0, 0.5, 1, 1.5, 2])
    el('text', { x: x(t), y: below, 'text-anchor': 'middle' }, svg, t);
  el(
    'text',
    { x: box.x + box.w, y: below + (narrow ? 30 : 20), 'text-anchor': 'end' },
    svg,
    'Muon transverse momentum (GeV/c)',
  );
  return { x, y, box };
}

// Open circles mark the guess, so it can't be mistaken for something measured.
const ring = (color) => ({ fill: C.paper, stroke: color, 'stroke-width': 2.4 });

// A small key in the empty upper right of each plot.
function key(svg, box, items, x0 = 560) {
  const labels = items.map(([kind, color, label], i) => {
    const yy = box.y + 22 + i * (narrow ? 30 : 26);
    const g = el('g', {}, svg);
    if (kind === 'dot') el('circle', { cx: 10, cy: yy - 5, r: 4.5, fill: color }, g);
    else if (kind === 'ring') el('circle', { cx: 10, cy: yy - 5, r: 4.5, ...ring(color) }, g);
    else
      el(
        'line',
        {
          x1: 0,
          x2: 22,
          y1: yy - 5,
          y2: yy - 5,
          stroke: color,
          'stroke-width': kind === 'wide' ? BINNED_WIDTH : 2.2,
          'stroke-dasharray': kind === 'dash' ? '5 4' : 'none',
        },
        g,
      );
    return [g, el('text', { x: 32, y: yy, class: 'key' }, g, label)];
  });
  // On phones, push the key against the right edge so it clears the peak.
  let left = x0;
  if (narrow) {
    const widest = Math.max(
      ...labels.map(([, t]) => (t.getComputedTextLength ? t.getComputedTextLength() : 0)),
    );
    left = box.x + box.w - 32 - widest;
  }
  for (const [g] of labels) g.setAttribute('transform', `translate(${left.toFixed(1)},0)`);
}

const truthDensity = density(E.NATURE_TRUTH_FINE);
const YMAX = 110000;
const yTicks = [0, 25000, 50000, 75000, 100000];
// The curves are densities (events per GeV/c). The axis counts events per 0.1 GeV/c, the width of
// most bins, so a gap between two points reads as the events that section 2 adds up.
const PER = 0.1;
const Y_AXIS = {
  yTicks,
  yFormat: (v) => Math.round(v * PER).toLocaleString('en-US'),
  yLabel: `Events per ${PER} GeV/c`,
};

function drawTruth(svg, x, y) {
  el(
    'path',
    {
      d: path(truthDensity.map((v, t) => [x(E.truthCenter(t)), y(v)])),
      fill: 'none',
      stroke: C.ink,
      'stroke-width': 2.2,
    },
    svg,
  );
}

const reco = E.recoCoarse(data);
const high = Math.round((B.total - 1) * 100); // how far B's total sits above the truth, in %

function drawUnfold(step) {
  const svg = $('unfold-plot');
  const { x, y, box } = axes(svg, YMAX, Y_AXIS);
  drawTruth(svg, x, y);
  reco.forEach((n, i) => {
    const mid = (E.RECO_EDGES[i] + E.RECO_EDGES[i + 1]) / 2;
    if (mid > E.TRUE_MAX) return;
    const width = E.RECO_EDGES[i + 1] - E.RECO_EDGES[i];
    el('circle', { cx: x(mid), cy: y(n / width), r: 4.2, fill: C.measured }, svg);
  });
  const { coarse, total, worst } = steps[step];
  const color = step ? C.unfolded : C.guess;
  coarse.forEach((v, i) => {
    const d = v / E.binWidths[i];
    const t = E.NATURE_TRUTH[i] / E.binWidths[i];
    const off = Math.abs(v / E.NATURE_TRUTH[i] - 1) > TOLERANCE;
    if (off)
      el(
        'line',
        {
          x1: x(centers[i]),
          x2: x(centers[i]),
          y1: y(d),
          y2: y(t),
          stroke: C.warn,
          'stroke-width': 3,
          'stroke-linecap': 'round',
          'stroke-opacity': 0.7,
        },
        svg,
      );
    const mark = step
      ? { r: 5, fill: off ? C.warn : color }
      : { r: 4.6, ...ring(off ? C.warn : color) };
    el('circle', { cx: x(centers[i]), cy: y(d), ...mark }, svg);
  });
  const isOff = Math.abs(worst) > TOLERANCE;
  key(svg, box, [
    ['line', C.ink, NAMES.truth],
    ['dot', C.measured, NAMES.measured],
    step ? ['dot', color, NAMES.unfolded] : ['ring', color, NAMES.guess],
    ...(isOff ? [[step ? 'dot' : 'ring', C.warn, NAMES.off]] : []),
  ]);
  $('steps-value').textContent = String(step);
  $('n-total').textContent = total.toFixed(3);
  $('n-worst').textContent = pct(worst);
  $('n-worst').className = isOff ? 'bad' : 'good';
  $('note').textContent =
    step === 0
      ? 'This is only the guess. Its total is nearly right, but its shape isn’t.'
      : isOff
        ? 'The shape is getting closer, but the total is getting worse.'
        : `Now the shape is right. The total is ${high}% high, mostly because the beam was stronger than assumed, and that raises every point together.`;
}

$('t-a').textContent = A.total.toFixed(3);
$('t-b').textContent = B.total.toFixed(3);

function drawTrap() {
  const svg = $('trap-plot');
  const lo = 0.8;
  const hi = 1.45;
  const { x, y, box } = axes(svg, hi - lo, {
    yTicks: [0, 0.2, 0.4, 0.6],
    yFormat: (v) => (v + lo).toFixed(1),
    band: [1 - TOLERANCE - lo, 1 + TOLERANCE - lo],
    height: 316,
    yLabel: 'Result ÷ truth',
  });
  const ry = (r) => y(Math.max(0, Math.min(hi - lo, r - lo)));
  el('line', { x1: x(0), x2: x(2), y1: ry(1), y2: ry(1), stroke: C.ink, 'stroke-width': 1 }, svg);
  // A's surplus and shortfall, shaded: these are what cancel in its total.
  const shapeA = Array.from(A.coarse, (v, i) => [x(centers[i]), ry(v / E.NATURE_TRUTH[i])]);
  const ends = [
    [x(centers.at(-1)), ry(1)],
    [x(centers[0]), ry(1)],
  ];
  el('path', { d: `${path([...shapeA, ...ends])}Z`, fill: C.guess, 'fill-opacity': 0.28 }, svg);
  el('text', { x: x(0.21), y: ry(1.25), class: 'key' }, svg, 'too many');
  el('text', { x: x(0.7), y: ry(0.96) + 5, class: 'key', 'text-anchor': 'middle' }, svg, 'too few');
  el(
    'text',
    { x: x(2) - 6, 'text-anchor': 'end', y: ry(1 - TOLERANCE) + (narrow ? 26 : 18) },
    svg,
    `Grey band: within ${TOLERANCE * 100}% of the truth`,
  );
  for (const [vals, color] of [
    [A.coarse, C.guess],
    [B.coarse, C.unfolded],
  ]) {
    const pts = Array.from(vals, (v, i) => [x(centers[i]), ry(v / E.NATURE_TRUTH[i])]);
    const line = el(
      'path',
      { d: path(pts), fill: 'none', stroke: color, 'stroke-width': 2.4 },
      svg,
    );
    if (!reduceMotion && line.getTotalLength) {
      const len = line.getTotalLength();
      line.style.strokeDasharray = `${len}`;
      line.style.strokeDashoffset = `${len}`;
      line.getBoundingClientRect();
      line.style.transition = 'stroke-dashoffset 1s ease-out';
      line.style.strokeDashoffset = '0';
    }
    for (const [cx, cy] of pts) el('circle', { cx, cy, r: 4.5, fill: color }, svg);
  }
  key(
    svg,
    box,
    [
      ['line', C.guess, `A: step ${A.step}, the starting guess`],
      ['line', C.unfolded, `B: step ${B.step}, unfolded`],
    ],
    470,
  );
}

function reveal(pick) {
  for (const card of document.querySelectorAll('.card')) {
    card.setAttribute('aria-pressed', String(card.dataset.pick === pick));
    card.disabled = true;
  }
  document.querySelector('.cards').classList.add('done');
  // The number the cards held back: what the good total was hiding.
  for (const [id, { worst }] of [
    ['w-a', A],
    ['w-b', B],
  ]) {
    $(id).textContent = `worst point off by ${pct(worst)}`;
    $(id).className = Math.abs(worst) > TOLERANCE ? 'bad' : 'good';
    $(id).hidden = false;
  }
  const { extra, missing } = surplus(A.coarse);
  const events = (n) => (Math.round(n / 100) * 100).toLocaleString('en-US');
  $('verdict').textContent =
    `${pick === 'b' ? 'Right, it’s B.' : 'It’s B.'} A has about ${events(extra)} events too many and ${events(missing)} too few. They cancel, so its total looks right. B is about ${high}% high nearly everywhere, so its shape is right.`;
  $('reveal').hidden = false;
  drawTrap();
}

// Section 3: a binned unfolding (IBU) fixed at the 14 bins above, against the
// unbinned result re-binned to whatever the visitor picks.
const BINNED_WIDTH = 7;
function staircase(svg, x, y, edges, values, color, extra = {}) {
  const pts = [];
  values.forEach((v, i) => {
    const d = v / (edges[i + 1] - edges[i]);
    pts.push([x(edges[i]), y(d)], [x(edges[i + 1]), y(d)]);
  });
  el('path', { d: path(pts), fill: 'none', stroke: color, 'stroke-width': 2.4, ...extra }, svg);
}

function drawBins(n) {
  const svg = $('bins-plot');
  const { x, y, box } = axes(svg, YMAX, Y_AXIS);
  staircase(svg, x, y, E.TRUTH_EDGES, binned, C.binned, { 'stroke-width': BINNED_WIDTH });
  drawTruth(svg, x, y);
  if (n === 14) staircase(svg, x, y, E.TRUTH_EDGES, B.coarse, C.unfolded);
  else {
    const per = E.NT / n;
    const edges = Array.from({ length: n + 1 }, (_, i) => (i * E.TRUE_MAX) / n);
    const vals = Array.from({ length: n }, (_, i) => {
      let s = 0;
      for (let t = i * per; t < (i + 1) * per; t++) s += B.fine[t];
      return s;
    });
    staircase(svg, x, y, edges, vals, C.unfolded);
  }
  key(svg, box, [
    ['line', C.ink, NAMES.truth],
    ['wide', C.binned, 'Binned: fixed at 14 bins'],
    ['line', C.unfolded, `Unbinned: ${n} bins`],
  ]);
  for (const b of document.querySelectorAll('.bins button'))
    b.setAttribute('aria-pressed', String(Number(b.dataset.bins) === n));
  $('bins-note').textContent =
    n === 14
      ? 'With the same bins, the two agree.'
      : 'The binned result is stuck at 14 bins. The unbinned one follows the truth.';
}

$('steps').max = String(MAX_STEPS);
drawUnfold(0);
drawBins(14);
for (const b of document.querySelectorAll('.bins button'))
  b.addEventListener('click', () => drawBins(Number(b.dataset.bins)));
$('steps').addEventListener('input', (event) => drawUnfold(Number(event.target.value)));
for (const card of document.querySelectorAll('.card'))
  card.addEventListener('click', () => reveal(card.dataset.pick));

// Redraw when the window crosses the phone breakpoint.
narrowQuery.addEventListener('change', (event) => {
  narrow = event.matches;
  drawUnfold(Number($('steps').value));
  const pressed = document.querySelector('.bins button[aria-pressed="true"]');
  drawBins(Number(pressed ? pressed.dataset.bins : 14));
  if (!$('reveal').hidden) drawTrap();
});
