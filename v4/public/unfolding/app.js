import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = {
  ink: '#1b1b1a',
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

// One fixed dataset and one fixed story: OmniFold starting from Generator A.
const data = E.poissonDraw(E.NATURE_RECO_FINE, E.rng(7));
const guessPrior = E.modelTruthFine(E.MODELS[0]);
const unfold = E.makeOmniFold(guessPrior);
const MAX_STEPS = 8;
const results = Array.from({ length: MAX_STEPS + 1 }, (_, k) => unfold(data, k));
const guessScale = E.summarize(results[0].coarse).total;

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
function axes(svg, ymax, { yTicks = [], yFormat = (v) => (v ? `${v / 1000}k` : '0'), band, height = 336, yLabel } = {}) {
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

// A small key in the empty upper right of each plot.
function key(svg, box, items, x0 = 560) {
  const labels = items.map(([kind, color, label], i) => {
    const yy = box.y + 22 + i * (narrow ? 30 : 26);
    const g = el('g', {}, svg);
    if (kind === 'dot') el('circle', { cx: 10, cy: yy - 5, r: 4.5, fill: color }, g);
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
    const widest = Math.max(...labels.map(([, t]) => (t.getComputedTextLength ? t.getComputedTextLength() : 0)));
    left = box.x + box.w - 32 - widest;
  }
  for (const [g] of labels) g.setAttribute('transform', `translate(${left.toFixed(1)},0)`);
}

const truthDensity = density(E.NATURE_TRUTH_FINE);
const YMAX = 110000;
const yTicks = [0, 25000, 50000, 75000, 100000];

function drawBlur() {
  const svg = $('blur-plot');
  const { x, y, box } = axes(svg, YMAX, { yTicks, yLabel: 'Events' });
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
  const reco = E.recoCoarse(data);
  reco.forEach((n, i) => {
    const mid = (E.RECO_EDGES[i] + E.RECO_EDGES[i + 1]) / 2;
    if (mid > E.TRUE_MAX) return;
    el('circle', { cx: x(mid), cy: y(n / 0.1), r: 4.2, fill: C.measured }, svg);
  });
  key(svg, box, [
    ['line', C.ink, 'What really happened'],
    ['dot', C.measured, 'What the detector recorded'],
  ]);
}

function drawUnfold(step) {
  const svg = $('unfold-plot');
  const { x, y, box } = axes(svg, YMAX, { yTicks, yLabel: 'Events' });
  // The guess, scaled the same way as step 0 (its total sits at guessScale).
  const guess = density(guessPrior);
  const ratio =
    (truthDensity.reduce((a, b) => a + b, 0) * guessScale) / guess.reduce((a, b) => a + b, 0);
  const g = guess.map((v) => v * ratio);
  el(
    'path',
    {
      d: path(g.map((v, t) => [x(E.truthCenter(t)), y(v)])),
      fill: 'none',
      stroke: C.guess,
      'stroke-width': 2,
      'stroke-dasharray': '5 4',
    },
    svg,
  );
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
  const u = results[step].coarse;
  u.forEach((v, i) => {
    const d = v / E.binWidths[i];
    const t = E.NATURE_TRUTH[i] / E.binWidths[i];
    const off = Math.abs(v / E.NATURE_TRUTH[i] - 1) > 0.1;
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
    el('circle', { cx: x(centers[i]), cy: y(d), r: 5, fill: off ? C.warn : C.unfolded }, svg);
  });
  key(svg, box, [
    ['line', C.ink, 'Truth'],
    ['dash', C.guess, 'Starting guess (simulation)'],
    ['dot', C.unfolded, 'Unfolded'],
    ['dot', C.warn, 'More than 10% off'],
  ]);
  const s = E.summarize(u);
  $('steps-value').textContent = String(step);
  $('n-total').textContent = s.total.toFixed(3);
  $('n-worst').textContent = pct(s.worst);
  $('n-worst').className = Math.abs(s.worst) > 0.1 ? 'bad' : 'good';
  $('note').textContent =
    step === 0
      ? 'Step 0 is only the guess, and its total is already within 1%.'
      : Math.abs(s.worst) > 0.1
        ? 'The shape is getting closer. The total has barely moved.'
        : 'Now the shape matches too. The total never told you which step you were on.';
}

// Result A is step 0 above. Result B is fully unfolded, with its normalization 3% high.
const trapA = results[0].coarse;
const bFull = unfold(data, 6).coarse;
const bScale = 1.03 / E.summarize(bFull).total;
const trapB = bFull.map((v) => v * bScale);
$('t-a').textContent = E.summarize(trapA).total.toFixed(3);
$('t-b').textContent = E.summarize(trapB).total.toFixed(3);

function drawTrap() {
  const svg = $('trap-plot');
  const lo = 0.8;
  const hi = 1.45;
  const { x, y, box } = axes(svg, hi - lo, {
    yTicks: [0, 0.2, 0.4, 0.6],
    yFormat: (v) => (v + lo).toFixed(1),
    band: [0.9 - lo, 1.1 - lo],
    height: 316,
    yLabel: 'Result ÷ truth',
  });
  const ry = (r) => y(Math.max(0, Math.min(hi - lo, r - lo)));
  el('line', { x1: x(0), x2: x(2), y1: ry(1), y2: ry(1), stroke: C.ink, 'stroke-width': 1 }, svg);
  el('text', { x: x(0) + 6, y: ry(0.9) + (narrow ? 26 : 18) }, svg, 'Grey band: within 10% of the truth');
  for (const [vals, color] of [
    [trapA, C.guess],
    [trapB, C.unfolded],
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
      ['line', C.guess, 'A: the starting guess, not unfolded'],
      ['line', C.unfolded, 'B: fully unfolded, but 3% high overall'],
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
  $('verdict').textContent =
    `${pick === 'b' ? 'Right, it’s B.' : 'It’s B.'} A is step 0 from above. Its total is nearly perfect, and its lowest point is off by ${pct(E.summarize(trapA).worst)}.`;
  $('reveal').hidden = false;
  drawTrap();
}

// Section 4: a binned unfolding (IBU) fixed at the 14 bins above, against the
// unbinned result re-binned to whatever the visitor picks.
const binned = E.makeIBU(guessPrior)(data, 4).coarse;
const unbinnedFine = results[MAX_STEPS].fine;

const BINNED_WIDTH = 7;
function steps(svg, x, y, edges, values, color, extra = {}) {
  const pts = [];
  values.forEach((v, i) => {
    const d = v / (edges[i + 1] - edges[i]);
    pts.push([x(edges[i]), y(d)], [x(edges[i + 1]), y(d)]);
  });
  el('path', { d: path(pts), fill: 'none', stroke: color, 'stroke-width': 2.4, ...extra }, svg);
}

function drawBins(n) {
  const svg = $('bins-plot');
  const { x, y, box } = axes(svg, YMAX, { yTicks, yLabel: 'Events' });
  steps(svg, x, y, E.TRUTH_EDGES, binned, C.binned, { 'stroke-width': BINNED_WIDTH });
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
  if (n === 14) steps(svg, x, y, E.TRUTH_EDGES, results[MAX_STEPS].coarse, C.unfolded);
  else {
    const per = E.NT / n;
    const edges = Array.from({ length: n + 1 }, (_, i) => (i * E.TRUE_MAX) / n);
    const vals = Array.from({ length: n }, (_, i) => {
      let s = 0;
      for (let t = i * per; t < (i + 1) * per; t++) s += unbinnedFine[t];
      return s;
    });
    steps(svg, x, y, edges, vals, C.unfolded);
  }
  key(svg, box, [
    ['line', C.ink, 'Truth'],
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

drawBlur();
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
  drawBlur();
  drawUnfold(Number($('steps').value));
  const pressed = document.querySelector('.bins button[aria-pressed="true"]');
  drawBins(Number(pressed ? pressed.dataset.bins : 14));
  if (!$('reveal').hidden) drawTrap();
});
