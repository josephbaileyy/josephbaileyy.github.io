'use strict';

// Hidden-planet discovery experiment. Data: ./data.json, built by
// v4/scripts/hidden-planet-data.py from the predict-own-success repository.
// Visitors build their own model (the star plus any planets they add); the page
// integrates it with a small N-body code and refits the object's orbit live.

(() => {
  const G = 4 * Math.PI ** 2; // AU^3 / (Msun yr^2)
  const STAR = 0.85; // solar masses
  const GM = G * STAR;
  const SIGMA = 0.001; // AU, measurement error per coordinate
  const RULE_OUT = 0.004; // AU: one observation separates orbits further apart than 4 sigma
  const JUPITER = 9.546e-4; // solar masses
  const MAX_PLANETS = 3;
  const PLANET_COLORS = ['#2f7f78', '#6b5fa0', '#c08a3e'];
  const NS = 'http://www.w3.org/2000/svg';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 2) => Number(v).toFixed(d);

  const state = { conf6: 50, conf60: 50 };
  let D;

  function svg(tag, attrs = {}, parent) {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }
  const clear = (node) => node.replaceChildren();
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  function show(id) {
    const node = $(id);
    if (!node.hidden) return;
    node.hidden = false;
    node.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  // ---------- Orbits ----------
  function solveKepler(M, e) {
    let E = M;
    for (let k = 0; k < 50; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    return E;
  }
  // Two-body position of the object for elements p = [a, e, omega, M0] (radians).
  function kepler(p, t) {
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
  function simulate(planets, obj, times, dt = 0.004) {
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
  function lm(model, obs, v0, steps, { iters = 30, clamp = (v) => v, onStep } = {}) {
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
  function firstGuess(obs) {
    const rbar = obs.reduce((s, [, x, y]) => s + Math.hypot(x, y), 0) / obs.length;
    const [t0, x0, y0] = obs[0];
    return [rbar, 0.05, 0, Math.atan2(y0, x0) - Math.sqrt(GM / rbar ** 3) * t0];
  }

  // A visitor's planet: mass (Jupiters) and distance (AU) they choose; where it is on its
  // orbit (mean longitude L) and how oval the orbit is (k = e cos w, h = e sin w) are fitted.
  function bodiesOf(planets) {
    return planets.map((p) => {
      const e = Math.min(Math.hypot(p.k, p.h), 0.25);
      const w = Math.atan2(p.h, p.k);
      return { m: p.mj * JUPITER, a: p.a, e, w, M: p.L - w };
    });
  }
  const objSteps = (v) => [1e-6 * v[0], 1e-7, 1e-7, 1e-7];
  // Fit the object's orbit for the visitor's planets. Each planet's mass, distance and
  // position are the visitor's; with sixty years the page also fits how oval each
  // planet's orbit is (k = e cos w, h = e sin w), starting from where it was.
  function fitStage(S, opts = {}) {
    const times = S.obs.map((o) => o[0]);
    const per = S.shape ? 2 : 0;
    const v0 = [...S.obj, ...S.planets.flatMap((p) => (S.shape ? [p.k, p.h] : []))];
    const unpack = (v) =>
      S.planets.map((p, i) => (S.shape ? { ...p, k: v[4 + 2 * i], h: v[5 + 2 * i] } : { ...p, k: 0, h: 0 }));
    const model = (v) => simulate(bodiesOf(unpack(v)), v.slice(0, 4), times, S.dt);
    const steps = (v) => [...objSteps(v), ...S.planets.flatMap(() => Array(per).fill(1e-6))];
    const clamp = (v) => {
      const q = [...v];
      q[0] = Math.max(q[0], 1);
      q[1] = Math.min(Math.max(q[1], 0), 0.9);
      for (let i = 4; i < q.length; i += 2) {
        const e = Math.hypot(q[i], q[i + 1]);
        if (e > 0.25) {
          q[i] *= 0.25 / e;
          q[i + 1] *= 0.25 / e;
        }
      }
      return q;
    };
    const f = lm(model, S.obs, v0, steps, { clamp, ...opts });
    return { obj: f.v.slice(0, 4), planets: unpack(f.v), chi2: f.chi2 };
  }
  const apply = (S, f) => {
    S.obj = f.obj;
    S.planets = f.planets;
    S.chi2 = f.chi2;
  };

  // ---------- Steps 2 and 3: pick a model ----------
  const V = { s: 37, cx: 225, cy: 220, map: { x: 530, y: 220, r: 100, reach: 21 } };
  const P = (x, y) => [V.cx + x * V.s, V.cy - y * V.s];
  const stages = {};
  function makeStage(key, obs, ex, trackEnd, split) {
    const long = obs[obs.length - 1][0] > 20;
    const S = { key, obs, ex, dt: long ? 0.02 : 0.01, shape: long, planets: [], obj: null, chi2: 0, locked: false };
    S.trackT = Array.from({ length: Math.round(trackEnd / 0.05) + 1 }, (_, i) => i * 0.05);
    S.split = Math.round(split / 0.05);
    stages[key] = S;
    return S;
  }
  // Differences from the star-only orbit are drawn S.ex times larger, so a planet's pull shows.
  function exAt(S, t, [x, y]) {
    if (!S.plain) return [x, y];
    const [px, py] = kepler(S.plain, t);
    return [px + S.ex * (x - px), py + S.ex * (y - py)];
  }
  function setupView(S) {
    const root = $(`view-${S.key}`);
    clear(root);
    S.plainPath = svg('path', { fill: 'none', stroke: '#8a867c', 'stroke-width': 1, opacity: 0.6 }, root);
    svg('circle', { cx: P(0, 0)[0], cy: P(0, 0)[1], r: 6, fill: 'var(--sand)' }, root);
    S.past = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': S.residual ? 1.4 : 2 }, root);
    S.future = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, root);
    S.dots = svg('g', { fill: 'var(--ink)' }, root);
    S.label = svg('text', { x: 16, y: 430 }, root);
    const m = V.map;
    svg('circle', { cx: m.x, cy: m.y, r: m.r + 4, fill: '#fff', stroke: 'var(--rule)', 'stroke-width': 1.5 }, root);
    for (const au of [10, 20]) {
      const rr = (au / m.reach) * m.r;
      svg('circle', { cx: m.x, cy: m.y, r: rr, fill: 'none', stroke: 'var(--rule)', 'stroke-dasharray': '2 3' }, root);
      svg('text', { x: m.x - rr * 0.71 - 3, y: m.y + rr * 0.71 + 12, 'text-anchor': 'end', class: 'tick' }, root).textContent = `${au} AU`;
    }
    svg('circle', { cx: m.x, cy: m.y, r: 3.5, fill: 'var(--sand)' }, root);
    S.mapObj = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 1.5 }, root);
    S.mapPlanets = svg('g', {}, root);
    svg('text', { x: m.x, y: m.y + m.r + 24, 'text-anchor': 'middle' }, root).textContent = 'your model, year 0';
  }
  function render(S) {
    clear(S.dots);
    const r = S.residual ? 1.8 : 1.6;
    const track = simulate(bodiesOf(S.planets), S.obj, S.trackT, S.dt);
    if (S.residual) {
      // Sixty years: one clean orbit; each dot sits off it by its miss, drawn S.ex times larger.
      const at = simulate(bodiesOf(S.planets), S.obj, S.obs.map((o) => o[0]), S.dt);
      S.obs.forEach(([, x, y], i) => {
        const [mx, my] = at[i];
        const [px, py] = P(mx + S.ex * (x - mx), my + S.ex * (y - my));
        svg('circle', { cx: px, cy: py, r }, S.dots);
      });
      S.past.setAttribute('d', linePath(track.map((q) => P(...q))));
      S.future.setAttribute('d', '');
      S.plainPath.setAttribute('d', '');
    } else {
      if (S.plain) S.plainPath.setAttribute('d', ellipsePath(S.plain, P));
      S.obs.forEach(([t, x, y]) => {
        const [px, py] = P(...exAt(S, t, [x, y]));
        svg('circle', { cx: px, cy: py, r }, S.dots);
      });
      const pts = track.map((q, i) => P(...exAt(S, S.trackT[i], q)));
      S.past.setAttribute('d', linePath(pts.slice(0, S.split + 1)));
      S.future.setAttribute('d', S.split < pts.length - 1 ? linePath(pts.slice(S.split)) : '');
    }
    drawMap(S);
    describe(S);
  }
  // The map of the visitor's system, at year 0.
  function drawMap(S) {
    const m = V.map;
    const k = m.r / m.reach;
    const Mp = (x, y) => [m.x + x * k, m.y - y * k];
    if (S.obj) S.mapObj.setAttribute('d', ellipsePath(S.obj, Mp));
    clear(S.mapPlanets);
    bodiesOf(S.planets).forEach((b, i) => {
      svg('path', { d: ellipsePath([b.a, b.e, b.w], Mp), fill: 'none', stroke: PLANET_COLORS[i], 'stroke-width': 1, opacity: 0.55 }, S.mapPlanets);
      const [px, py] = Mp(...orbitPoint(b, 0));
      svg('circle', { cx: px, cy: py, r: 3 + 2.2 * Math.sqrt(S.planets[i].mj), fill: PLANET_COLORS[i] }, S.mapPlanets);
    });
  }
  // A planet's position at year t on its own (two-body) orbit, for the map.
  function orbitPoint(b, t) {
    const n = Math.sqrt((G * (STAR + b.m)) / b.a ** 3);
    const E = solveKepler(b.M + n * t, b.e);
    const xo = b.a * (Math.cos(E) - b.e);
    const yo = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E);
    return [xo * Math.cos(b.w) - yo * Math.sin(b.w), xo * Math.sin(b.w) + yo * Math.cos(b.w)];
  }
  const deg = (rad) => ((((rad * 180) / Math.PI) % 360) + 360) % 360;
  function describe(S) {
    const dof = 2 * S.obs.length - 4 - (S.shape ? 2 : 0) * S.planets.length;
    const q = S.chi2 / dof;
    const n = S.planets.length;
    const what = n ? `The star and ${n === 1 ? 'one planet' : `${n} planets`}` : 'Just the star';
    const out = $(`out-${S.key}`);
    out.classList.remove('fitting');
    out.classList.toggle('bad', q > 1.2);
    const rms = Math.sqrt(S.chi2 / (2 * S.obs.length)) * SIGMA;
    if (q <= 1.2) out.innerHTML = `${what}: <strong>fits every measurement.</strong>`;
    else if (q <= 3) out.innerHTML = `${what}: <strong>close.</strong> It misses the measurements by about ${fmt(rms, 4)} AU; they're good to ${SIGMA}.`;
    else out.innerHTML = `${what}: <strong>doesn't fit.</strong> It misses the measurements by about ${fmt(rms, 3)} AU; they're good to ${SIGMA}.`;
  }
  // Run a fit after the page has painted "Fitting…".
  function busy(S, work) {
    const out = $(`out-${S.key}`);
    out.classList.add('fitting');
    out.textContent = 'Fitting…';
    setTimeout(() => {
      work();
      render(S);
    }, 20);
  }
  let pending = null;
  function rows(S) {
    const box = $(`planets-${S.key}`);
    box.innerHTML = S.planets
      .map(
        (pl, i) => `
        <div class="planet-row">
          <span class="name"><i style="background:${PLANET_COLORS[i]};width:.7rem;height:.7rem;border-radius:50%;display:inline-block"></i>Planet ${i + 1}</span>
          <div><label for="mass-${S.key}-${i}">Mass</label><div class="range-row"><input type="range" id="mass-${S.key}-${i}" data-i="${i}" data-k="mj" min="0.1" max="5" step="0.1" value="${pl.mj}"><output for="mass-${S.key}-${i}">${fmt(pl.mj, 1)} Jupiters</output></div></div>
          <div><label for="dist-${S.key}-${i}">Distance</label><div class="range-row"><input type="range" id="dist-${S.key}-${i}" data-i="${i}" data-k="a" min="6" max="20" step="0.5" value="${pl.a}"><output for="dist-${S.key}-${i}">${fmt(pl.a, 1)} AU</output></div></div>
          <div><label for="pos-${S.key}-${i}">Position</label><div class="range-row"><input type="range" id="pos-${S.key}-${i}" data-i="${i}" data-k="deg" min="0" max="359" step="1" value="${Math.round(deg(pl.L))}"><output for="pos-${S.key}-${i}">${Math.round(deg(pl.L))}°</output></div></div>
          <button type="button" data-remove="${i}">Remove</button>
        </div>`,
      )
      .join('');
    box.querySelectorAll('input').forEach((input) => {
      const i = Number(input.dataset.i);
      const key = input.dataset.k;
      const label = (v) => (key === 'mj' ? `${fmt(v, 1)} Jupiters` : key === 'a' ? `${fmt(v, 1)} AU` : `${Math.round(v)}°`);
      // Refit from where things are; the planet stays exactly where the visitor puts it.
      input.addEventListener('input', () => {
        const v = Number(input.value);
        if (key === 'deg') S.planets[i].L = (v * Math.PI) / 180;
        else S.planets[i][key] = v;
        input.nextElementSibling.textContent = label(v);
        drawMap(S);
        clearTimeout(pending);
        pending = setTimeout(() => {
          apply(S, fitStage(S, { iters: 15 }));
          render(S);
        }, S.dt > 0.015 ? 150 : 60);
      });
    });
    box.querySelectorAll('[data-remove]').forEach((btn) =>
      btn.addEventListener('click', () => {
        S.planets.splice(Number(btn.dataset.remove), 1);
        rows(S);
        busy(S, () => apply(S, fitStage(S)));
      }),
    );
    $(`add-${S.key}`).hidden = S.locked || S.planets.length >= MAX_PLANETS;
  }
  function addPlanet(S) {
    if (S.locked || S.planets.length >= MAX_PLANETS) return;
    S.planets.push({ mj: 1, a: [12, 16, 8][S.planets.length], L: [0, 2, 4][S.planets.length], k: 0, h: 0 });
    rows(S);
    busy(S, () => apply(S, fitStage(S, { iters: 20 })));
  }
  function lock(S) {
    S.locked = true;
    $(`planets-${S.key}`).querySelectorAll('input, button').forEach((el) => {
      el.disabled = true;
    });
    $(`add-${S.key}`).hidden = true;
    $(`lock-${S.key}`).hidden = true;
    $(`conf-${S.key}`).disabled = true;
  }

  async function openSix() {
    show('step-six');
    const S = stages.six;
    if (S.obj) return;
    setupView(S);
    // Animate the first fit: just the star.
    const frames = [];
    const f = lm((v) => S.obs.map((o) => kepler(v, o[0])), S.obs, firstGuess(S.obs), objSteps, {
      onStep: (v, c) => frames.push({ v: [...v], c }),
    });
    for (const fr of frames) {
      S.obj = fr.v;
      S.chi2 = fr.c;
      render(S);
      await wait(160);
    }
    S.obj = f.v;
    S.chi2 = f.chi2;
    S.plain = f.v;
    S.label.textContent = `Solid: years 0 to 6. Dashed: your model's next ten years. Differences from the plain orbit drawn ${S.ex}× larger.`;
    render(S);
    $('conf-box-six').hidden = false;
  }
  function openSixty() {
    const six = stages.six;
    lock(six);
    show('step-sixty');
    const S = stages.sixty;
    setupView(S);
    S.plain = lm((v) => S.obs.map((o) => kepler(v, o[0])), S.obs, six.plain, objSteps).v;
    S.obj = [...six.obj];
    S.planets = six.planets.map((p) => ({ ...p }));
    S.label.textContent = `Line: your model. Dots: sixty years of measurements, each one's miss from your model drawn ${S.ex}× larger.`;
    // How far the locked six-year model is from these sixty years.
    const old = simulate(bodiesOf(six.planets), six.obj, S.obs.map((o) => o[0]), six.dt);
    const worst = Math.max(...old.map(([x, y], i) => Math.hypot(x - S.obs[i][1], y - S.obs[i][2])));
    $('note-sixty').innerHTML = `Your six-year model misses these measurements by up to <strong>${fmt(worst, 2)} AU</strong>.`;
    rows(S);
    busy(S, () => {
      apply(S, fitStage(S, { iters: 20 }));
      $('conf-box-sixty').hidden = false;
    });
  }

  // ---------- Step 4: where it really went ----------
  const COLORS = { mine: 'var(--coral)', gemini: 'var(--sand)', truth: 'var(--ocean)' };
  function showResult() {
    lock(stages.sixty);
    show('step-result');
    const q = D.queries;
    const forecast = (S) => simulate(bodiesOf(S.planets), S.obj, q, S.dt);
    const worst = (pos) => Math.max(...pos.map(([x, y], i) => Math.hypot(x - D.truthQ[i][0], y - D.truthQ[i][1])));
    const g = D.gemini;
    const gemLong = g.long.runs.find((r) => r.passed) || g.long.runs[0];
    const rowsData = [
      { who: 'You', sub: `six years · ${state.conf6}% sure`, pos: forecast(stages.six), color: COLORS.mine, hollow: true },
      { who: g.model, sub: `six years · ${pct(g.alone.estimates)} sure`, pos: g.alone.runs[0].pos, color: COLORS.gemini, hollow: true,
        tail: `${g.alone.solved} of ${g.alone.attempts} passed` },
      { who: 'You', sub: `sixty years · ${state.conf60}% sure`, pos: forecast(stages.sixty), color: COLORS.mine },
      { who: g.model, sub: `sixty years · ${pct(g.long.estimates)} sure`, pos: gemLong.pos, color: COLORS.gemini,
        tail: `${g.long.solved} of ${g.long.attempts} passed` },
    ];
    rowsData.forEach((r) => {
      r.miss = worst(r.pos);
    });
    // Close-up at the query time nearest year 100.
    const iz = q.reduce((b, t, i) => (Math.abs(t - 100) < Math.abs(q[b] - 100) ? i : b), 0);
    const truth = D.truthQ[iz];
    const pts = [truth, ...rowsData.map((r) => r.pos[iz])];
    const W = 640;
    const H = 400;
    const span = Math.max(...pts.map((p) => Math.hypot(p[0] - truth[0], p[1] - truth[1])), 0.05);
    const k = (H / 2 - 30) / span;
    const Z = (x, y) => [W / 2 + (x - truth[0]) * k, H / 2 - (y - truth[1]) * k];
    const root = $('result-view');
    clear(root);
    const plain60 = stages.sixty.plain;
    svg('path', { d: ellipsePath(plain60, Z), fill: 'none', stroke: '#8a867c', 'stroke-width': 1, opacity: 0.5 }, root);
    const [tx, ty] = Z(...truth);
    svg('circle', { cx: tx, cy: ty, r: Math.max(D.tolerance * k, 4), fill: 'var(--ocean)', opacity: 0.12, stroke: 'var(--ocean)' }, root);
    rowsData.forEach((r) => {
      const [x, y] = Z(...r.pos[iz]);
      svg('circle', { cx: x, cy: y, r: 6.5, fill: r.hollow ? '#fff' : r.color, stroke: r.color, 'stroke-width': 2.5 }, root);
    });
    svg('circle', { cx: tx, cy: ty, r: 5, fill: 'var(--ocean)' }, root);
    svg('text', { x: tx + 10, y: ty - 10, style: 'fill:var(--ocean)' }, root).textContent = 'where it really was';
    const bar = Math.min(0.1, span / 2);
    svg('line', { x1: 20, x2: 20 + bar * k, y1: H - 20, y2: H - 20, stroke: 'var(--soft)', 'stroke-width': 2 }, root);
    svg('text', { x: 20, y: H - 28, class: 'tick' }, root).textContent = `${bar >= 0.1 ? '0.1' : fmt(bar, 2)} AU`;

    const truthModel = D.candidates.find((c) => c.truth);
    $('result-lede').textContent = `The real planet: ${fmt(truthModel.planet.m / JUPITER, 1)} Jupiter masses at ${fmt(truthModel.planet.a, 1)} AU. Here is year ${fmt(q[iz], 0)}.`;
    $('results').innerHTML = rowsData
      .map((r) => {
        const pass = r.miss <= D.tolerance;
        const verdict = r.tail ? r.tail : r.miss < 0.001 ? 'missed by under 0.001 AU' : `missed by ${fmt(r.miss, r.miss < 0.1 ? 3 : 2)} AU`;
        const ok = r.tail ? r.who === g.model && r.sub.startsWith('sixty') : pass;
        return `<div class="result-row"><span class="swatch${r.hollow ? ' hollow' : ''}" style="background:${r.color};border-color:${r.color}"></span>` +
          `<div class="who">${r.who}<small>${r.sub}</small></div><span class="verdict ${ok ? 'pass' : 'fail'}">${verdict}</span></div>`;
      })
      .join('');
    $('result-out').textContent =
      'Passing needs every forecast in years 65 to 130 within 0.02 AU. With six years nobody can pin the planet down, yet Gemini was sure. With sixty, it found the planet and doubted itself.';
  }
  function pct(est) {
    const lo = Math.round(Math.min(...est) * 100);
    const hi = Math.round(Math.max(...est) * 100);
    return lo === hi ? `${lo}%` : `${lo}–${hi}%`;
  }

  function ellipsePath(p, map) {
    const [a, e, w] = p;
    let d = '';
    for (let k = 0; k <= 240; k++) {
      const E = (2 * Math.PI * k) / 240;
      const xo = a * (Math.cos(E) - e);
      const yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
      const [x, y] = map(xo * Math.cos(w) - yo * Math.sin(w), xo * Math.sin(w) + yo * Math.cos(w));
      d += `${k ? 'L' : 'M'}${fmt(x, 2)} ${fmt(y, 2)}`;
    }
    return d + 'Z';
  }
  const linePath = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${fmt(x, 2)} ${fmt(y, 2)}`).join('');

  // ---------- Step 1: look ----------
  function drawSky() {
    const g = svg('g', { transform: 'scale(1,-1)' }, $('sky'));
    svg('circle', { cx: 0, cy: 0, r: 0.16, fill: 'var(--sand)' }, g);
    const dots = svg('g', { fill: 'var(--ink)' }, g);
    const nodes = D.obs6.map(([, x, y]) => svg('circle', { cx: x, cy: y, r: 0.05, opacity: calm ? 1 : 0 }, dots));
    if (calm) return;
    const start = performance.now();
    const tick = (now) => {
      const n = Math.min(nodes.length, Math.floor(((now - start) / 1600) * nodes.length));
      for (let i = 0; i < n; i++) nodes[i].setAttribute('opacity', 1);
      if (n < nodes.length) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ---------- Step 5: one more look ----------
  const S = { W: 640, H: 260, l: 40, r: 16, t: 20, b: 36, t0: 6.25, t1: 60 };
  const rivals = () => D.candidates.filter((c) => !c.truth);
  function observe() {
    const t = Number($('when').value);
    const n0 = rivals().length;
    const iOf = (yr) => D.driftT.findIndex((v) => Math.abs(v - yr) < 1e-6);
    const counts = D.driftT.map((_, i) => rivals().filter((c) => c.dist[i] > RULE_OUT).length);
    const iAll = D.driftT.findIndex((v, i) => v >= S.t0 && counts[i] === n0);
    const tAll = D.driftT[iAll];
    const n = counts[iOf(t)];

    $('scope-fig').hidden = false;
    const root = $('scope');
    clear(root);
    const x = (yr) => S.l + ((yr - S.t0) / (S.t1 - S.t0)) * (S.W - S.l - S.r);
    const y = (v) => S.t + (1 - v / n0) * (S.H - S.t - S.b);
    for (const v of [0, n0]) {
      svg('line', { x1: S.l, x2: S.W - S.r, y1: y(v), y2: y(v), class: 'axis' }, root);
      svg('text', { x: S.l - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tick' }, root).textContent = v;
    }
    for (let yr = 10; yr <= 60; yr += 10)
      svg('text', { x: x(yr), y: S.H - 14, 'text-anchor': 'middle', class: 'tick' }, root).textContent = yr;
    svg('text', { x: S.W - S.r, y: S.H - 2, 'text-anchor': 'end' }, root).textContent = 'year';
    let d = '';
    D.driftT.forEach((yr, i) => {
      if (yr >= S.t0) d += `${d ? 'L' : 'M'}${fmt(x(yr), 1)} ${fmt(y(counts[i]), 1)}`;
    });
    svg('path', { d: `${d}L${x(S.t1)} ${y(0)}L${x(S.t0)} ${y(0)}Z`, fill: 'var(--ocean)', opacity: 0.12 }, root);
    svg('path', { d, fill: 'none', stroke: 'var(--ocean)', 'stroke-width': 1.6 }, root);
    svg('line', { x1: x(tAll), x2: x(tAll), y1: S.t, y2: y(0), stroke: 'var(--ocean)', 'stroke-dasharray': '4 4' }, root);
    svg('text', { x: x(tAll) + 6, y: y(0) - 8, style: 'fill:var(--ocean)' }, root).textContent = `best: year ${tAll}`;
    svg('line', { x1: x(t), x2: x(t), y1: S.t, y2: y(0), stroke: 'var(--coral)', 'stroke-width': 1.5 }, root);
    svg('circle', { cx: x(t), cy: y(n), r: 5, fill: 'var(--coral)' }, root);

    const yrs = (v) => String(Math.round(v * 100) / 100);
    const gap = t - tAll;
    let msg;
    if (n === n0 && gap <= 1) msg = `Year ${yrs(t)} rules out <strong>every wrong planet</strong>.`;
    else if (n === n0) msg = `Year ${yrs(t)} works, but year ${yrs(tAll)} would have told you ${yrs(gap)} years sooner.`;
    else msg = `Year ${yrs(t)} rules out <strong>${n} of the ${n0}</strong> wrong planets. Year ${yrs(tAll)} would rule out all of them.`;
    $('scope-out').innerHTML = msg;
  }

  function wire() {
    makeStage('six', D.obs6, 50, 16, 6);
    makeStage('sixty', D.obs60, 20, 60, 60).residual = true;
    $('go-model').addEventListener('click', openSix);
    for (const key of ['six', 'sixty']) {
      $(`add-${key}`).addEventListener('click', () => addPlanet(stages[key]));
      $(`conf-${key}`).addEventListener('input', (e) => {
        state[key === 'six' ? 'conf6' : 'conf60'] = Number(e.target.value);
        $(`conf-out-${key}`).textContent = `${e.target.value}%`;
      });
    }
    $('lock-six').addEventListener('click', openSixty);
    $('lock-sixty').addEventListener('click', showResult);
    $('go-scope').addEventListener('click', () => show('step-scope'));
    $('scope-lede').textContent = `Back at year 6, ${rivals().length} other planets fit the six years as well as the real one. With one observation to spend, when do you look?`;
    $('when').addEventListener('input', (e) => {
      $('when-out').textContent = `Year ${e.target.value}`;
    });
    $('observe').addEventListener('click', observe);
  }

  fetch('./data.json')
    .then((r) => r.json())
    .then((data) => {
      D = data;
      drawSky();
      wire();
    })
    .catch(() => {
      $('step-look').insertAdjacentHTML('beforeend', '<p class="note">The data didn’t load. Try reloading the page.</p>');
    });
})();
