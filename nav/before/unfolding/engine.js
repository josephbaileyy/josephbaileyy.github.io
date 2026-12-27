// Synthetic neutrino unfolding engine for the /unfolding/ page.
//
// Everything here is a toy: the "nature" spectrum and the four interaction
// models are smooth shapes chosen to look like a muon transverse-momentum
// spectrum, and the detector is a Gaussian blur with a momentum-dependent
// efficiency. No MINERvA data are used.
//
// The simulation is computed with infinite statistics on a fine grid: a matrix
// of P(reco fine bin | truth fine bin), plus a row for events the detector
// misses. Data are Poisson draws on the reco fine grid.
//
// IBU runs on coarse bins. OmniFold runs on the fine grid with a small smooth
// classifier (weighted logistic regression on Gaussian basis functions) in
// place of a neural network. Because every event in a fine cell has the same
// features, the cell sums are sufficient statistics for the classifier fit.

export const TRUE_MAX = 2.0;
export const RECO_MAX = 2.4;
export const NT = 100; // truth fine bins, 0.02 GeV/c
export const NR = 120; // reco fine bins, 0.02 GeV/c
export const TRUTH_EDGES = [
  0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.4, 1.7, 2.0,
];
export const RECO_EDGES = Array.from({ length: 25 }, (_, i) => i * 0.1);
export const EXPECTED_TRUE_EVENTS = 60000;

const gammaShape = (p, k, theta) => Math.pow(p, k - 1) * Math.exp(-p / theta);
const normalized = (f) => {
  let total = 0;
  for (let i = 0; i < 400; i++) total += f(((i + 0.5) / 400) * TRUE_MAX);
  total *= TRUE_MAX / 400;
  return (p) => f(p) / total;
};

// Three components: a quasi-elastic-like peak, a two-nucleon (2p2h) bump and a
// pion-production tail. Weights and widths differ between models.
function mixture({ qe, mec, res, qeTheta = 0.13, resTheta = 0.28, suppress = 0 }) {
  const QE = normalized((p) => gammaShape(p, 3, qeTheta));
  const MEC = normalized((p) => gammaShape(p, 4, 0.12));
  const RES = normalized((p) => gammaShape(p, 3, resTheta));
  return normalized(
    (p) => (qe * QE(p) + mec * MEC(p) + res * RES(p)) * (1 - suppress * Math.exp(-p / 0.12)),
  );
}

export const NATURE = mixture({ qe: 0.55, mec: 0.17, res: 0.28, qeTheta: 0.135, suppress: 0.3 });

export const MODELS = [
  {
    id: 'nominal',
    label: 'Generator A',
    note: 'Too little 2p2h, no low-pT suppression',
    density: mixture({ qe: 0.62, mec: 0.08, res: 0.3 }),
  },
  {
    id: 'tuned',
    label: 'Generator A, tuned',
    note: '2p2h tuned to other data',
    density: mixture({ qe: 0.55, mec: 0.17, res: 0.28, qeTheta: 0.135, suppress: 0.12 }),
  },
  {
    id: 'alt',
    label: 'Generator B',
    note: 'Wider peak, heavier tail',
    density: mixture({
      qe: 0.5,
      mec: 0.1,
      res: 0.4,
      qeTheta: 0.155,
      resTheta: 0.33,
      suppress: 0.45,
    }),
  },
  {
    id: 'flat',
    label: 'Flat',
    note: 'No physics assumed',
    density: normalized(() => 1),
  },
];

export const resolution = (p) => 0.05 + 0.09 * p;
export const efficiency = (p) => 0.93 - (0.3 * Math.min(p, 1.6)) / 1.6;

const erf = (x) => {
  // Abramowitz and Stegun 7.1.26
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a);
  return s * y;
};
const normalCdf = (x) => 0.5 * (1 + erf(x / Math.SQRT2));

export const truthCenter = (t) => ((t + 0.5) / NT) * TRUE_MAX;
export const recoCenter = (r) => ((r + 0.5) / NR) * RECO_MAX;

// response[t] is a Float64Array of length NR + 1: P(reco bin r | t), last = missed.
export const RESPONSE = (() => {
  const rows = [];
  const sub = 5;
  for (let t = 0; t < NT; t++) {
    const row = new Float64Array(NR + 1);
    for (let s = 0; s < sub; s++) {
      const p = ((t + (s + 0.5) / sub) / NT) * TRUE_MAX;
      const sigma = resolution(p);
      const eff = efficiency(p);
      let prev = normalCdf((0 - p) / sigma);
      let inside = 0;
      for (let r = 0; r < NR; r++) {
        const next = normalCdf((((r + 1) / NR) * RECO_MAX - p) / sigma);
        const prob = (next - prev) * eff;
        row[r] += prob / sub;
        inside += prob;
        prev = next;
      }
      row[NR] += (1 - inside) / sub;
    }
    rows.push(row);
  }
  return rows;
})();

export function truthFine(density, total = EXPECTED_TRUE_EVENTS) {
  const out = new Float64Array(NT);
  const sub = 5;
  for (let t = 0; t < NT; t++) {
    let v = 0;
    for (let s = 0; s < sub; s++) v += density(((t + (s + 0.5) / sub) / NT) * TRUE_MAX);
    out[t] = (v / sub) * (TRUE_MAX / NT) * total;
  }
  return out;
}

export function foldFine(truth) {
  const reco = new Float64Array(NR);
  for (let t = 0; t < NT; t++) {
    const row = RESPONSE[t];
    for (let r = 0; r < NR; r++) reco[r] += truth[t] * row[r];
  }
  return reco;
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function poisson(mean, random) {
  if (mean <= 0) return 0;
  if (mean > 40) {
    const u = Math.max(random(), 1e-12);
    const v = random();
    return Math.max(
      0,
      Math.round(mean + Math.sqrt(mean) * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)),
    );
  }
  const limit = Math.exp(-mean);
  let k = 0;
  let prod = random();
  while (prod > limit) {
    k += 1;
    prod *= random();
  }
  return k;
}

export const poissonDraw = (expected, random) => expected.map((m) => poisson(m, random));

// Index maps from fine bins to coarse bins.
const coarseIndex = (edges, n, max) =>
  Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) / n) * max;
    let k = edges.length - 2;
    for (let j = 0; j < edges.length - 1; j++)
      if (x < edges[j + 1]) {
        k = j;
        break;
      }
    return k;
  });
export const T_TO_COARSE = coarseIndex(TRUTH_EDGES, NT, TRUE_MAX);
export const R_TO_COARSE = coarseIndex(RECO_EDGES, NR, RECO_MAX);
export const NTC = TRUTH_EDGES.length - 1;
export const NRC = RECO_EDGES.length - 1;

export function toCoarse(fine, map, n) {
  const out = new Float64Array(n);
  for (let i = 0; i < fine.length; i++) out[map[i]] += fine[i];
  return out;
}

export const truthCoarse = (fine) => toCoarse(fine, T_TO_COARSE, NTC);
export const recoCoarse = (fine) => toCoarse(fine, R_TO_COARSE, NRC);

// ---------- IBU (D'Agostini) on coarse bins ----------
function coarseResponse(priorFine) {
  // R[i][j] = P(reco coarse j | truth coarse i), with prior-weighted fine bins inside.
  const R = Array.from({ length: NTC }, () => new Float64Array(NRC));
  const norm = new Float64Array(NTC);
  for (let t = 0; t < NT; t++) {
    const i = T_TO_COARSE[t];
    norm[i] += priorFine[t];
    const row = RESPONSE[t];
    for (let r = 0; r < NR; r++) R[i][R_TO_COARSE[r]] += priorFine[t] * row[r];
  }
  for (let i = 0; i < NTC; i++) if (norm[i] > 0) for (let j = 0; j < NRC; j++) R[i][j] /= norm[i];
  return R;
}

export function makeIBU(priorFine) {
  const R = coarseResponse(priorFine);
  const eff = R.map((row) => row.reduce((a, b) => a + b, 0));
  const prior0 = truthCoarse(priorFine);
  return function unfold(dataFine, iterations) {
    const d = recoCoarse(dataFine);
    // Start from the prior scaled so its folded total matches the data.
    let folded = 0;
    for (let i = 0; i < NTC; i++) folded += prior0[i] * eff[i];
    let dataTotal = 0;
    for (let j = 0; j < NRC; j++) dataTotal += d[j];
    let u = prior0.map((v) => (v * dataTotal) / folded);
    for (let it = 0; it < iterations; it++) {
      const next = new Float64Array(NTC);
      for (let j = 0; j < NRC; j++) {
        let denom = 0;
        for (let i = 0; i < NTC; i++) denom += R[i][j] * u[i];
        if (denom <= 0) continue;
        for (let i = 0; i < NTC; i++) next[i] += (R[i][j] * u[i] * d[j]) / denom;
      }
      for (let i = 0; i < NTC; i++) next[i] = eff[i] > 0 ? next[i] / eff[i] : 0;
      u = next;
    }
    return { coarse: u, fine: null };
  };
}

// ---------- OmniFold with a smooth logistic classifier ----------
function basis(n, max, centers) {
  const width = max / (centers - 1);
  return Array.from({ length: n }, (_, i) => {
    const x = ((i + 0.5) / n) * max;
    const row = new Float64Array(centers + 1);
    row[0] = 1;
    for (let c = 0; c < centers; c++) {
      const z = (x - (c * max) / (centers - 1)) / width;
      row[c + 1] = Math.exp(-0.5 * z * z);
    }
    return row;
  });
}
const RECO_BASIS = basis(NR, RECO_MAX, 18);
const TRUTH_BASIS = basis(NT, TRUE_MAX, 16);

function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-12;
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / piv;
      if (!f) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / (M[r][r] || 1e-12);
  }
  return x;
}

// Weighted logistic regression: class 1 with per-cell weights a, class 0 with b
// (b rescaled to the same total). Returns the density ratio a/b on each cell.
function classifierRatio(Phi, a, b, warm, steps = 6, lambda = 1e-3) {
  const n = a.length;
  const k = Phi[0].length;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < n; i++) {
    sa += a[i];
    sb += b[i];
  }
  const scale = sa / sb;
  const beta = warm ? warm.slice() : new Array(k).fill(0);
  for (let step = 0; step < steps; step++) {
    const H = Array.from({ length: k }, () => new Array(k).fill(0));
    const g = new Array(k).fill(0);
    for (let i = 0; i < n; i++) {
      const wa = a[i] / sa;
      const wb = (b[i] * scale) / sa;
      const w = wa + wb;
      if (w <= 0) continue;
      const phi = Phi[i];
      let z = 0;
      for (let c = 0; c < k; c++) z += beta[c] * phi[c];
      const f = 1 / (1 + Math.exp(-z));
      const resid = wa - w * f;
      const curv = w * f * (1 - f);
      for (let c = 0; c < k; c++) {
        g[c] += resid * phi[c];
        const pc = curv * phi[c];
        for (let d = c; d < k; d++) H[c][d] += pc * phi[d];
      }
    }
    for (let c = 0; c < k; c++) {
      g[c] -= lambda * beta[c];
      H[c][c] += lambda;
      for (let d = 0; d < c; d++) H[c][d] = H[d][c];
    }
    const delta = solve(H, g);
    for (let c = 0; c < k; c++) beta[c] += delta[c];
  }
  const ratio = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let z = 0;
    for (let c = 0; c < k; c++) z += beta[c] * Phi[i][c];
    ratio[i] = Math.exp(Math.max(-6, Math.min(6, z)));
  }
  return { ratio, beta };
}

// matchDataFirst scales the prior to the data's total before the first step.
// Without it, step 0 is the prior exactly as given.
export function makeOmniFold(priorFine, { matchDataFirst = true } = {}) {
  return function unfold(dataFine, iterations) {
    let dataTotal = 0;
    for (let r = 0; r < NR; r++) dataTotal += dataFine[r];
    const folded = foldFine(priorFine);
    let foldedTotal = 0;
    for (let r = 0; r < NR; r++) foldedTotal += folded[r];
    // nu: per-truth-cell weight relative to the prior.
    let nu = new Float64Array(NT).fill(matchDataFirst ? dataTotal / foldedTotal : 1);
    let warm1 = null;
    let warm2 = null;
    let recoWeights = new Float64Array(NR).fill(1);
    for (let it = 0; it < iterations; it++) {
      // Step 1: reweight simulation at reco level to look like data.
      const simReco = new Float64Array(NR);
      for (let t = 0; t < NT; t++) {
        const m = priorFine[t] * nu[t];
        const row = RESPONSE[t];
        for (let r = 0; r < NR; r++) simReco[r] += m * row[r];
      }
      const s1 = classifierRatio(RECO_BASIS, dataFine, simReco, warm1);
      warm1 = s1.beta;
      // Ratio normalization: weighted sim total should equal data total.
      let num = 0;
      for (let r = 0; r < NR; r++) num += simReco[r] * s1.ratio[r];
      const norm = dataTotal / num;
      recoWeights = s1.ratio.map((v) => v * norm);
      // Step 2: pull the reco weights back to truth and smooth them with a classifier.
      const pulled = new Float64Array(NT);
      const push = new Float64Array(NT);
      for (let t = 0; t < NT; t++) {
        const m = priorFine[t] * nu[t];
        const row = RESPONSE[t];
        let s = row[NR]; // missed events keep their weight
        for (let r = 0; r < NR; r++) s += row[r] * recoWeights[r];
        pulled[t] = m * s;
        push[t] = m;
      }
      const s2 = classifierRatio(TRUTH_BASIS, pulled, push, warm2);
      warm2 = s2.beta;
      let pt = 0;
      let pu = 0;
      for (let t = 0; t < NT; t++) {
        pt += pulled[t];
        pu += push[t] * s2.ratio[t];
      }
      const n2 = pt / pu;
      nu = nu.map((v, t) => v * s2.ratio[t] * n2);
    }
    const fine = priorFine.map((v, t) => v * nu[t]);
    return { coarse: truthCoarse(fine), fine };
  };
}

export function makeUnfolder(method, priorFine) {
  return method === 'omnifold' ? makeOmniFold(priorFine) : makeIBU(priorFine);
}

export const binWidths = TRUTH_EDGES.slice(1).map((e, i) => e - TRUTH_EDGES[i]);
export const NATURE_TRUTH_FINE = truthFine(NATURE);
export const NATURE_TRUTH = truthCoarse(NATURE_TRUTH_FINE);
export const NATURE_RECO_FINE = foldFine(NATURE_TRUTH_FINE);
export const modelTruthFine = (model) => truthFine(model.density);

export function summarize(unfolded, truth = NATURE_TRUTH) {
  let su = 0;
  let st = 0;
  let worst = 0;
  let off = 0;
  for (let i = 0; i < truth.length; i++) {
    su += unfolded[i];
    st += truth[i];
    const dev = unfolded[i] / truth[i] - 1;
    if (Math.abs(dev) > Math.abs(worst)) worst = dev;
    if (Math.abs(dev) > 0.1) off += 1;
  }
  return { total: su / st, worst, off };
}

export function bootstrapErrors(unfold, dataFine, iterations, replicas, random) {
  const runs = [];
  for (let k = 0; k < replicas; k++)
    runs.push(unfold(poissonDraw(dataFine, random), iterations).coarse);
  return spread(runs);
}

export function spread(runs) {
  const n = runs[0].length;
  const mean = new Float64Array(n);
  const sd = new Float64Array(n);
  for (const run of runs) for (let i = 0; i < n; i++) mean[i] += run[i] / runs.length;
  for (const run of runs)
    for (let i = 0; i < n; i++) sd[i] += (run[i] - mean[i]) ** 2 / (runs.length - 1);
  return { mean, sd: sd.map(Math.sqrt) };
}
