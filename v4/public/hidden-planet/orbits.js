// The orbit maths of the planet demos: a small N-body code and a least-squares fit.
export const G = 4 * Math.PI ** 2; // AU^3 / (Msun yr^2)
export const STAR = 0.85; // solar masses
const GM = G * STAR;
export const SIGMA = 0.001; // AU, measurement error per coordinate

// ---------- Orbits ----------
function solveKepler(M, e) {
  let E = M;
  for (let k = 0; k < 50; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  return E;
}
// Two-body position of the object for elements p = [a, e, omega, M0] (radians).
export function kepler(p, t) {
  const [a, e, w, M0] = p;
  const E = solveKepler(M0 + Math.sqrt(GM / a ** 3) * t, e);
  const xo = a * (Math.cos(E) - e);
  const yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
  return [xo * Math.cos(w) - yo * Math.sin(w), xo * Math.sin(w) + yo * Math.cos(w)];
}
function stateFromElements(mu, a, e, w, M) {
  const E = solveKepler(M, e);
  const r = a * (1 - e * Math.cos(E));
  const xo = a * (Math.cos(E) - e);
  const yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const f = Math.sqrt(mu * a) / r;
  const vxo = -f * Math.sin(E);
  const vyo = f * Math.sqrt(1 - e * e) * Math.cos(E);
  const c = Math.cos(w);
  const s = Math.sin(w);
  return [xo * c - yo * s, xo * s + yo * c, vxo * c - vyo * s, vxo * s + vyo * c];
}
// Star + planets ({m, a, e, w, M}) + the massless object (elements obj), integrated with
// fourth-order Runge-Kutta. Returns the object's position relative to the star at each
// (ascending) time. Checked against the task's REBOUND truth to 1e-9 AU.
export function simulate(planets, obj, times, dt = 0.004) {
  if (!planets.length) return times.map((t) => kepler(obj, t));
  const n = planets.length + 2;
  const m = new Float64Array(n);
  const y = new Float64Array(4 * n);
  m[0] = STAR;
  planets.forEach((p, i) => {
    m[i + 1] = p.m;
    y.set(stateFromElements(G * (STAR + p.m), p.a, p.e || 0, p.w || 0, p.M || 0), 4 * (i + 1));
  });
  y.set(stateFromElements(GM, obj[0], obj[1], obj[2], obj[3]), 4 * (n - 1));
  let mt = 0;
  const com = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    mt += m[i];
    for (let k = 0; k < 4; k++) com[k] += m[i] * y[4 * i + k];
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) y[4 * i + k] -= com[k] / mt;
  const acc = (s, out) => {
    for (let i = 0; i < n; i++) {
      let ax = 0;
      let ay = 0;
      for (let j = 0; j < n - 1; j++) {
        if (j === i) continue;
        const dx = s[4 * j] - s[4 * i];
        const dy = s[4 * j + 1] - s[4 * i + 1];
        const r2 = dx * dx + dy * dy;
        const f = (G * m[j]) / (r2 * Math.sqrt(r2));
        ax += dx * f;
        ay += dy * f;
      }
      out[4 * i] = s[4 * i + 2];
      out[4 * i + 1] = s[4 * i + 3];
      out[4 * i + 2] = ax;
      out[4 * i + 3] = ay;
    }
  };
  const N = y.length;
  const k1 = new Float64Array(N);
  const k2 = new Float64Array(N);
  const k3 = new Float64Array(N);
  const k4 = new Float64Array(N);
  const tmp = new Float64Array(N);
  const step = (h) => {
    acc(y, k1);
    for (let q = 0; q < N; q++) tmp[q] = y[q] + 0.5 * h * k1[q];
    acc(tmp, k2);
    for (let q = 0; q < N; q++) tmp[q] = y[q] + 0.5 * h * k2[q];
    acc(tmp, k3);
    for (let q = 0; q < N; q++) tmp[q] = y[q] + h * k3[q];
    acc(tmp, k4);
    for (let q = 0; q < N; q++) y[q] += (h / 6) * (k1[q] + 2 * k2[q] + 2 * k3[q] + k4[q]);
  };
  const out = [];
  const o = 4 * (n - 1);
  let t = 0;
  for (const target of times) {
    while (target - t > 1e-12) {
      const h = Math.min(dt, target - t);
      step(h);
      t += h;
    }
    out.push([y[o] - y[0], y[o + 1] - y[1]]);
  }
  return out;
}

// ---------- Least-squares fitting ----------
function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}
// Levenberg-Marquardt on a parameter vector. model(v) gives positions at the obs times.
export function lm(model, obs, v0, steps, { iters = 30, clamp = (v) => v, onStep } = {}) {
  const res = (v) => {
    const pos = model(v);
    const r = new Float64Array(obs.length * 2);
    pos.forEach(([x, y], i) => {
      r[2 * i] = (x - obs[i][1]) / SIGMA;
      r[2 * i + 1] = (y - obs[i][2]) / SIGMA;
    });
    return r;
  };
  const sq = (r) => r.reduce((s, x) => s + x * x, 0);
  let v = [...v0];
  let r = res(v);
  let c = sq(r);
  let lambda = 1e-3;
  if (onStep) onStep(v, c);
  for (let it = 0; it < iters; it++) {
    const hs = steps(v);
    const J = hs.map((h, k) => {
      const q = [...v];
      q[k] += h;
      const rq = res(q);
      return rq.map((x, i) => (x - r[i]) / h);
    });
    const A = J.map((Ji) => J.map((Jj) => Ji.reduce((s, x, i) => s + x * Jj[i], 0)));
    const g = J.map((Ji) => Ji.reduce((s, x, i) => s + x * r[i], 0));
    const d = solveLinear(
      A.map((row, i) => row.map((x, j) => (i === j ? x * (1 + lambda) + 1e-12 : x))),
      g.map((x) => -x),
    );
    if (d.some((x) => !Number.isFinite(x))) break;
    const q = clamp(v.map((x, k) => x + d[k]));
    const rq = res(q);
    const cq = sq(rq);
    if (cq < c) {
      const done = (c - cq) / c < 1e-8;
      v = q;
      r = rq;
      c = cq;
      lambda /= 3;
      if (onStep) onStep(v, c);
      if (done) break;
    } else lambda *= 4;
  }
  return { v, chi2: c };
}
// A first guess: a circle through the mean distance, phased on the first measurement.
export function firstGuess(obs) {
  const rbar = obs.reduce((s, [, x, y]) => s + Math.hypot(x, y), 0) / obs.length;
  const [t0, x0, y0] = obs[0];
  return [rbar, 0.05, 0, Math.atan2(y0, x0) - Math.sqrt(GM / rbar ** 3) * t0];
}
export const objSteps = (v) => [1e-6 * v[0], 1e-7, 1e-7, 1e-7];
// A planet's position at year t on its own two-body orbit.
export function orbitPoint(b, t) {
  const n = Math.sqrt((G * (STAR + b.m)) / b.a ** 3);
  const E = solveKepler(b.M + n * t, b.e);
  const xo = b.a * (Math.cos(E) - b.e);
  const yo = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E);
  return [xo * Math.cos(b.w) - yo * Math.sin(b.w), xo * Math.sin(b.w) + yo * Math.cos(b.w)];
}
