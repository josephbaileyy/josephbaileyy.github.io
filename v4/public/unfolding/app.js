import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const SVGNS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = {
  method: 'ibu',
  model: 'nominal',
  iterations: 1,
  showTruth: true,
  modelUnc: false,
  seed: 7,
};

let data = E.poissonDraw(E.NATURE_RECO_FINE, E.rng(state.seed));
const priors = new Map(E.MODELS.map((m) => [m.id, E.modelTruthFine(m)]));
const unfolders = new Map();
const unfolder = (method, model) => {
  const key = `${method}:${model}`;
  if (!unfolders.has(key)) unfolders.set(key, E.makeUnfolder(method, priors.get(model)));
  return unfolders.get(key);
};
const modelById = (id) => E.MODELS.find((m) => m.id === id);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const pct = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 100))}%`;

// ---------- small SVG kit ----------
function el(name, attrs = {}, parent) {
  const node = document.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.appendChild(node);
  return node;
}
function frame(svg, box, xmax, ymax, { xTicks, yTicks, yFormat = shortNumber, xLabel } = {}) {
  const x = (v) => box.x + (v / xmax) * box.w;
  const y = (v) => box.y + box.h - (v / ymax) * box.h;
  for (const t of yTicks ?? []) {
    el('line', { class: 'grid', x1: box.x, x2: box.x + box.w, y1: y(t), y2: y(t) }, svg);
    const label = el('text', { x: box.x - 6, y: y(t) + 4, 'text-anchor': 'end' }, svg);
    label.textContent = yFormat(t);
  }
  el(
    'line',
    { class: 'axis', x1: box.x, x2: box.x + box.w, y1: box.y + box.h, y2: box.y + box.h },
    svg,
  );
  for (const t of xTicks ?? []) {
    const label = el('text', { x: x(t), y: box.y + box.h + 15, 'text-anchor': 'middle' }, svg);
    label.textContent = t.toString();
  }
  if (xLabel) {
    const label = el(
      'text',
      { x: box.x + box.w, y: box.y + box.h + 30, 'text-anchor': 'end' },
      svg,
    );
    label.textContent = xLabel;
  }
  return { x, y };
}
const shortNumber = (v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${Math.round(v)}`);
function niceTicks(max, count = 4) {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks = [];
  for (let t = 0; t <= max + 1e-9; t += step) ticks.push(t);
  return {
    ticks,
    top: ticks[ticks.length - 1] < max ? ticks[ticks.length - 1] + step : ticks[ticks.length - 1],
  };
}
const linePath = (pts) =>
  pts.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
function stepPath(edges, values, x, y) {
  let d = `M${x(edges[0])},${y(0)}`;
  values.forEach((v, i) => {
    d += `L${x(edges[i]).toFixed(1)},${y(v).toFixed(1)}L${x(edges[i + 1]).toFixed(1)},${y(v).toFixed(1)}`;
  });
  return `${d}L${x(edges[edges.length - 1])},${y(0)}`;
}
const fineDensity = (fine, width) => Array.from(fine, (v) => v / width);
const truthFineWidth = E.TRUE_MAX / E.NT;
const recoCoarseWidth = 0.1;

// ---------- lab ----------
let current = null;
let errors = null;
let errorTimer = 0;

function compute() {
  const prior = priors.get(state.model);
  const unfold = unfolder(state.method, state.model);
  const result = unfold(data, state.iterations);
  const dataTotal = sum(data);
  const priorFolded = E.foldFine(prior);
  const priorScale = dataTotal / sum(priorFolded);
  let fine = result.fine;
  if (!fine) {
    // IBU: spread each coarse bin over fine bins with the prior's shape inside it.
    const pc = E.truthCoarse(prior);
    fine = prior.map((v, t) => (v * result.coarse[E.T_TO_COARSE[t]]) / pc[E.T_TO_COARSE[t]]);
  }
  current = {
    coarse: result.coarse,
    fine: result.fine,
    simReco: E.recoCoarse(E.foldFine(fine)),
    priorReco: E.recoCoarse(priorFolded).map((v) => v * priorScale),
    priorTruthFine: prior.map((v) => v * priorScale),
    dataReco: E.recoCoarse(data),
    summary: E.summarize(result.coarse),
  };
}

function drawReco() {
  const svg = $('reco-plot');
  svg.replaceChildren();
  const box = { x: 44, y: 10, w: 460, h: 270 };
  const d = Array.from(current.dataReco, (v) => v / recoCoarseWidth);
  const s = Array.from(current.simReco, (v) => v / recoCoarseWidth);
  const p = Array.from(current.priorReco, (v) => v / recoCoarseWidth);
  const { ticks, top } = niceTicks(Math.max(...d, ...s, ...p) * 1.08);
  const { x, y } = frame(svg, box, E.RECO_MAX, top, {
    xTicks: [0, 0.5, 1, 1.5, 2],
    yTicks: ticks,
    xLabel: 'GeV/c',
  });
  el(
    'path',
    {
      d: stepPath(E.RECO_EDGES, s, x, y),
      fill: 'var(--sim)',
      'fill-opacity': 0.18,
      stroke: 'var(--sim)',
      'stroke-width': 1.6,
    },
    svg,
  );
  el(
    'path',
    {
      d: stepPath(E.RECO_EDGES, p, x, y),
      fill: 'none',
      stroke: '#9c988e',
      'stroke-width': 1.4,
      'stroke-dasharray': '4 3',
    },
    svg,
  );
  d.forEach((v, i) => {
    const cx = x((E.RECO_EDGES[i] + E.RECO_EDGES[i + 1]) / 2);
    const err = Math.sqrt(current.dataReco[i]) / recoCoarseWidth;
    el(
      'line',
      {
        x1: cx,
        x2: cx,
        y1: y(v + err),
        y2: y(Math.max(0, v - err)),
        stroke: 'var(--ink)',
        'stroke-width': 1.2,
      },
      svg,
    );
    el('circle', { cx, cy: y(v), r: 2.8, fill: 'var(--ink)' }, svg);
  });
}

function drawTruth() {
  const svg = $('truth-plot');
  svg.replaceChildren();
  const box = { x: 44, y: 10, w: 460, h: 200 };
  const ratioBox = { x: 44, y: 232, w: 460, h: 62 };
  const color = state.method === 'omnifold' ? 'var(--omnifold)' : 'var(--unfolded)';
  const centers = E.binWidths.map((w, i) => E.TRUTH_EDGES[i] + w / 2);
  const u = Array.from(current.coarse, (v, i) => v / E.binWidths[i]);
  const truth = fineDensity(E.NATURE_TRUTH_FINE, truthFineWidth);
  const prior = fineDensity(current.priorTruthFine, truthFineWidth);
  const peak = Math.max(...u, ...truth, ...prior.slice(2));
  const { ticks, top } = niceTicks(peak * 1.08);
  const { x, y } = frame(svg, box, E.TRUE_MAX, top, { xTicks: [], yTicks: ticks });
  const fineX = (t) => x(E.truthCenter(t));
  el(
    'path',
    {
      d: linePath(prior.map((v, t) => [fineX(t), y(Math.min(v, top))])),
      fill: 'none',
      stroke: '#9c988e',
      'stroke-width': 1.4,
      'stroke-dasharray': '4 3',
    },
    svg,
  );
  if (state.showTruth)
    el(
      'path',
      {
        d: linePath(truth.map((v, t) => [fineX(t), y(v)])),
        fill: 'none',
        stroke: 'var(--truth)',
        'stroke-width': 1.6,
      },
      svg,
    );
  if (current.fine) {
    const fd = fineDensity(current.fine, truthFineWidth);
    el(
      'path',
      {
        d: linePath(fd.map((v, t) => [fineX(t), y(Math.min(v, top))])),
        fill: 'none',
        stroke: color,
        'stroke-width': 2,
        'stroke-opacity': 0.45,
      },
      svg,
    );
  }
  u.forEach((v, i) => {
    const cx = x(centers[i]);
    const half = (x(E.TRUTH_EDGES[i + 1]) - x(E.TRUTH_EDGES[i])) / 2;
    const err = errors ? errors[i] / E.binWidths[i] : 0;
    el(
      'line',
      {
        x1: cx - half,
        x2: cx + half,
        y1: y(Math.min(v, top)),
        y2: y(Math.min(v, top)),
        stroke: color,
        'stroke-width': 1,
        'stroke-opacity': 0.5,
      },
      svg,
    );
    if (err)
      el(
        'line',
        {
          x1: cx,
          x2: cx,
          y1: y(Math.min(v + err, top)),
          y2: y(Math.max(0, v - err)),
          stroke: color,
          'stroke-width': 1.3,
        },
        svg,
      );
    el('circle', { cx, cy: y(Math.min(v, top)), r: 3.2, fill: color }, svg);
  });

  // Ratio to truth.
  const lo = 0.7;
  const hi = 1.3;
  const ry = (v) =>
    ratioBox.y + ratioBox.h - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * ratioBox.h;
  el(
    'rect',
    { class: 'band', x: ratioBox.x, width: ratioBox.w, y: ry(1.1), height: ry(0.9) - ry(1.1) },
    svg,
  );
  el(
    'line',
    { class: 'axis', x1: ratioBox.x, x2: ratioBox.x + ratioBox.w, y1: ry(1), y2: ry(1) },
    svg,
  );
  for (const [v, label] of [
    [1.3, '1.3'],
    [1, '1.0'],
    [0.7, '0.7'],
  ]) {
    const t = el('text', { x: ratioBox.x - 6, y: ry(v) + 4, 'text-anchor': 'end' }, svg);
    t.textContent = label;
  }
  const rl = el('text', { x: ratioBox.x + 6, y: ratioBox.y + 10 }, svg);
  rl.textContent = state.showTruth ? 'Unfolded ÷ truth' : 'Unfolded ÷ truth (hidden)';
  if (state.showTruth) {
    current.coarse.forEach((v, i) => {
      const r = v / E.NATURE_TRUTH[i];
      const cx = x(centers[i]);
      const err = errors ? errors[i] / E.NATURE_TRUTH[i] : 0;
      if (err)
        el(
          'line',
          { x1: cx, x2: cx, y1: ry(r + err), y2: ry(r - err), stroke: color, 'stroke-width': 1.2 },
          svg,
        );
      const off = r > hi || r < lo;
      el(
        'circle',
        {
          cx,
          cy: ry(r),
          r: 2.8,
          fill: Math.abs(r - 1) > 0.1 ? 'var(--warn)' : color,
          'fill-opacity': off ? 0.5 : 1,
        },
        svg,
      );
    });
  }
  el(
    'line',
    {
      class: 'axis',
      x1: ratioBox.x,
      x2: ratioBox.x + ratioBox.w,
      y1: ratioBox.y + ratioBox.h,
      y2: ratioBox.y + ratioBox.h,
    },
    svg,
  );
  for (const t of [0, 0.5, 1, 1.5, 2]) {
    const label = el(
      'text',
      { x: x(t), y: ratioBox.y + ratioBox.h + 15, 'text-anchor': 'middle' },
      svg,
    );
    label.textContent = t.toString();
  }
  const xl = el(
    'text',
    { x: ratioBox.x + ratioBox.w, y: ratioBox.y + ratioBox.h + 30, 'text-anchor': 'end' },
    svg,
  );
  xl.textContent = 'GeV/c';
}

function drawReadout() {
  const { total, worst, off } = current.summary;
  const hidden = !state.showTruth;
  $('r-total').textContent = hidden ? '?' : total.toFixed(3);
  $('r-total').className = hidden ? '' : Math.abs(total - 1) <= 0.01 ? 'good' : 'bad';
  $('r-worst').textContent = hidden ? '?' : pct(worst);
  $('r-worst').className = hidden ? '' : Math.abs(worst) <= 0.1 ? 'good' : 'bad';
  $('r-off').textContent = hidden ? '?' : `${off} of ${E.NTC}`;
  $('r-off').className = hidden ? '' : off === 0 ? 'good' : 'bad';
}

function scheduleErrors() {
  clearTimeout(errorTimer);
  errorTimer = setTimeout(() => {
    const unfold = unfolder(state.method, state.model);
    errors = E.bootstrapErrors(unfold, data, state.iterations, 24, E.rng(1234)).sd;
    drawTruth();
  }, 160);
}

function renderLab() {
  compute();
  errors = null;
  drawReco();
  drawTruth();
  drawReadout();
  scheduleErrors();
  const model = modelById(state.model);
  $('model-note').textContent = `${model.label}: ${model.note}.`;
  document.body.classList.toggle('method-omnifold', state.method === 'omnifold');
  document.querySelector('[data-truth-key]').hidden = !state.showTruth;
  scheduleCoverage();
}

// ---------- coverage ----------
const TOYS = 200;
let coverageJob = 0;
let coverageTimer = 0;

function scheduleCoverage() {
  clearTimeout(coverageTimer);
  coverageJob += 1;
  $('c-progress').textContent = '';
  const iterationsText = `${state.iterations} iteration${state.iterations === 1 ? '' : 's'}`;
  $('c-setting').textContent =
    `${state.method === 'omnifold' ? 'OmniFold' : 'IBU'} · ${modelById(state.model).label} · ${iterationsText}`;
  coverageTimer = setTimeout(runCoverage, 250);
}

function modelSpread() {
  // Envelope of results when the same data are unfolded with the other physics models.
  const base = unfolder(state.method, state.model)(data, state.iterations).coarse;
  const sys = new Float64Array(E.NTC);
  for (const m of E.MODELS) {
    if (m.id === state.model || m.id === 'flat') continue;
    const alt = unfolder(state.method, m.id)(data, state.iterations).coarse;
    for (let i = 0; i < E.NTC; i++) sys[i] = Math.max(sys[i], Math.abs(alt[i] - base[i]));
  }
  return sys;
}

function runCoverage() {
  const job = coverageJob;
  const unfold = unfolder(state.method, state.model);
  const random = E.rng(99);
  const runs = [];
  const sys = state.modelUnc ? modelSpread() : new Float64Array(E.NTC);
  const step = () => {
    if (job !== coverageJob) return;
    const start = performance.now();
    while (runs.length < TOYS && performance.now() - start < 14) {
      runs.push(unfold(E.poissonDraw(E.NATURE_RECO_FINE, random), state.iterations).coarse);
    }
    if (runs.length >= 12) drawCoverage(runs, sys);
    $('c-progress').textContent =
      runs.length < TOYS ? `${runs.length} of ${TOYS} experiments` : `${TOYS} experiments`;
    if (runs.length < TOYS) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function drawCoverage(runs, sys) {
  const { sd } = E.spread(runs);
  const cov = new Float64Array(E.NTC);
  for (const u of runs)
    for (let i = 0; i < E.NTC; i++) {
      const width = Math.hypot(sd[i], sys[i]);
      if (Math.abs(u[i] - E.NATURE_TRUTH[i]) <= width) cov[i] += 1 / runs.length;
    }
  const overall = sum(cov) / E.NTC;
  const big = $('c-overall');
  big.textContent = `${Math.round(overall * 100)}%`;
  big.parentElement.className = `big ${overall >= 0.6 ? 'good' : 'bad'}`;

  const svg = $('coverage-plot');
  svg.replaceChildren();
  const box = { x: 44, y: 12, w: 980, h: 170 };
  const { x, y } = frame(svg, box, E.TRUE_MAX, 1, {
    xTicks: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
    yTicks: [0, 0.25, 0.5, 0.75, 1],
    yFormat: (v) => `${Math.round(v * 100)}%`,
    xLabel: 'True muon pT, GeV/c',
  });
  cov.forEach((c, i) => {
    const x0 = x(E.TRUTH_EDGES[i]) + 3;
    const x1 = x(E.TRUTH_EDGES[i + 1]) - 3;
    const ok = c >= 0.6;
    el(
      'rect',
      {
        x: x0,
        width: Math.max(1, x1 - x0),
        y: y(c),
        height: y(0) - y(c),
        rx: 3,
        fill: ok ? 'var(--sim)' : 'var(--warn)',
        'fill-opacity': ok ? 0.55 : 0.75,
      },
      svg,
    );
  });
  el(
    'line',
    {
      x1: box.x,
      x2: box.x + box.w,
      y1: y(0.683),
      y2: y(0.683),
      stroke: 'var(--ink)',
      'stroke-dasharray': '5 4',
      'stroke-width': 1.2,
    },
    svg,
  );
  const t = el('text', { x: box.x + box.w, y: y(0.683) - 6, 'text-anchor': 'end' }, svg);
  t.textContent = '68% target';
}

// ---------- the one-percent trap ----------
let trap = null;
function computeTrap() {
  const a = unfolder('ibu', 'nominal')(data, 0).coarse;
  const b0 = unfolder('omnifold', 'tuned')(data, 6).coarse;
  const scale = 1.03 / E.summarize(b0).total;
  const b = b0.map((v) => v * scale);
  trap = { a, b, sa: E.summarize(a), sb: E.summarize(b) };
  $('t-a').textContent = trap.sa.total.toFixed(3);
  $('t-b').textContent = trap.sb.total.toFixed(3);
}

function revealTrap(pick) {
  const section = document.querySelector('.trap');
  section.classList.add('revealed');
  for (const card of document.querySelectorAll('.card')) {
    card.setAttribute('aria-pressed', String(card.dataset.pick === pick));
    card.disabled = true;
  }
  const worstA = pct(trap.sa.worst);
  $('verdict').textContent =
    pick === 'b'
      ? `Right, it’s B. A nails the total and still misses the low-momentum bins by up to ${worstA}.`
      : `It’s B. A nails the total and still misses the low-momentum bins by up to ${worstA}.`;
  $('reveal').hidden = false;
  drawTrap();
  if (!reduceMotion) $('reveal').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function drawTrap() {
  const svg = $('trap-plot');
  svg.replaceChildren();
  const box = { x: 44, y: 12, w: 980, h: 200 };
  const lo = 0.6;
  const hi = 1.4;
  const xmap = (v) => box.x + (v / E.TRUE_MAX) * box.w;
  const ymap = (v) => box.y + box.h - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * box.h;
  el(
    'rect',
    { class: 'band', x: box.x, width: box.w, y: ymap(1.1), height: ymap(0.9) - ymap(1.1) },
    svg,
  );
  for (const v of [0.6, 0.8, 1, 1.2, 1.4]) {
    el(
      'line',
      { class: v === 1 ? 'axis' : 'grid', x1: box.x, x2: box.x + box.w, y1: ymap(v), y2: ymap(v) },
      svg,
    );
    const t = el('text', { x: box.x - 6, y: ymap(v) + 4, 'text-anchor': 'end' }, svg);
    t.textContent = v.toFixed(1);
  }
  const band = el('text', { x: box.x + box.w - 6, y: ymap(1.1) - 6, 'text-anchor': 'end' }, svg);
  band.textContent = 'within 10% of the truth';
  for (const t of [0, 0.5, 1, 1.5, 2]) {
    const label = el('text', { x: xmap(t), y: box.y + box.h + 16, 'text-anchor': 'middle' }, svg);
    label.textContent = t.toString();
  }
  const xl = el('text', { x: box.x + box.w, y: box.y + box.h + 32, 'text-anchor': 'end' }, svg);
  xl.textContent = 'True muon pT, GeV/c';
  const series = [
    [trap.a, 'var(--warn)'],
    [trap.b, 'var(--unfolded)'],
  ];
  for (const [values, color] of series) {
    const pts = Array.from(values, (v, i) => [
      xmap(E.TRUTH_EDGES[i] + E.binWidths[i] / 2),
      ymap(v / E.NATURE_TRUTH[i]),
    ]);
    const path = el(
      'path',
      { d: linePath(pts), fill: 'none', stroke: color, 'stroke-width': 2 },
      svg,
    );
    if (!reduceMotion) {
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
      path.getBoundingClientRect();
      path.style.transition = 'stroke-dashoffset 1.1s ease-out';
      path.style.strokeDashoffset = '0';
    }
    for (const [cx, cy] of pts) el('circle', { cx, cy, r: 3.4, fill: color }, svg);
  }
}

// ---------- wiring ----------
function buildModelButtons() {
  const group = document.querySelector('[data-group="model"]');
  for (const m of E.MODELS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.dataset.value = m.id;
    b.textContent = m.label;
    b.setAttribute('aria-checked', String(m.id === state.model));
    group.appendChild(b);
  }
}

function wireSegments() {
  for (const group of document.querySelectorAll('.segments')) {
    const key = group.dataset.group;
    const buttons = [...group.querySelectorAll('button')];
    const select = (button) => {
      for (const b of buttons) {
        b.setAttribute('aria-checked', String(b === button));
        b.tabIndex = b === button ? 0 : -1;
      }
      state[key] = button.dataset.value;
      renderLab();
    };
    buttons.forEach((b) => {
      b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
      b.addEventListener('click', () => select(b));
      b.addEventListener('keydown', (event) => {
        const i = buttons.indexOf(b);
        const next =
          event.key === 'ArrowRight' || event.key === 'ArrowDown'
            ? 1
            : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
              ? -1
              : 0;
        if (!next) return;
        event.preventDefault();
        const target = buttons[(i + next + buttons.length) % buttons.length];
        target.focus();
        select(target);
      });
    });
  }
}

buildModelButtons();
wireSegments();
$('iterations').addEventListener('input', (event) => {
  state.iterations = Number(event.target.value);
  $('iterations-value').textContent = String(state.iterations);
  renderLab();
});
$('show-truth').addEventListener('change', (event) => {
  state.showTruth = event.target.checked;
  drawTruth();
  drawReadout();
  document.querySelector('[data-truth-key]').hidden = !state.showTruth;
});
$('model-unc').addEventListener('change', (event) => {
  state.modelUnc = event.target.checked;
  scheduleCoverage();
});
$('new-data').addEventListener('click', () => {
  state.seed = (state.seed * 7919 + 17) % 100003;
  data = E.poissonDraw(E.NATURE_RECO_FINE, E.rng(state.seed));
  renderLab();
  computeTrap();
  if (!$('reveal').hidden) drawTrap();
});
for (const card of document.querySelectorAll('.card'))
  card.addEventListener('click', () => revealTrap(card.dataset.pick));

renderLab();
computeTrap();
