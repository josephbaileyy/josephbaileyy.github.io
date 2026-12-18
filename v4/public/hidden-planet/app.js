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

  const state = { conf: 50, fit: null, planets: [], revealed: false };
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

  // ---------- Least-squares fit of the object's orbit, for a given set of planets ----------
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
  function residuals(planets, p, obs) {
    const pos = simulate(planets, p, obs.map((o) => o[0]));
    const r = new Float64Array(obs.length * 2);
    pos.forEach(([x, y], i) => {
      r[2 * i] = (x - obs[i][1]) / SIGMA;
      r[2 * i + 1] = (y - obs[i][2]) / SIGMA;
    });
    return r;
  }
  const chi2 = (r) => r.reduce((s, v) => s + v * v, 0);
  // Levenberg-Marquardt. onStep, if given, sees each accepted step (for the opening animation).
  function fitObject(planets, obs, p0, onStep) {
    let p = [...p0];
    let r = residuals(planets, p, obs);
    let c = chi2(r);
    let lambda = 1e-3;
    if (onStep) onStep(p, c);
    for (let iter = 0; iter < 40; iter++) {
      const h = [1e-6 * p[0], 1e-7, 1e-7, 1e-7];
      const J = h.map((hk, k) => {
        const q = [...p];
        q[k] += hk;
        const rq = residuals(planets, q, obs);
        return rq.map((v, i) => (v - r[i]) / hk);
      });
      const A = J.map((Ji) => J.map((Jj) => Ji.reduce((s, v, i) => s + v * Jj[i], 0)));
      const g = J.map((Ji) => Ji.reduce((s, v, i) => s + v * r[i], 0));
      const d = solveLinear(
        A.map((row, i) => row.map((v, j) => (i === j ? v * (1 + lambda) : v))),
        g.map((v) => -v),
      );
      const q = p.map((v, k) => v + d[k]);
      q[0] = Math.max(q[0], 1);
      q[1] = Math.min(Math.max(q[1], 0), 0.9);
      const rq = residuals(planets, q, obs);
      const cq = chi2(rq);
      if (cq < c) {
        const done = (c - cq) / c < 1e-8;
        p = q;
        r = rq;
        c = cq;
        lambda /= 3;
        if (onStep) onStep(p, c);
        if (done) break;
      } else lambda *= 4;
    }
    return { p, chi2: c };
  }
  // A first guess: a circle through the mean distance, phased on the first measurement.
  function firstGuess(obs) {
    const rbar = obs.reduce((s, [, x, y]) => s + Math.hypot(x, y), 0) / obs.length;
    const [t0, x0, y0] = obs[0];
    return [rbar, 0.05, 0, Math.atan2(y0, x0) - Math.sqrt(GM / rbar ** 3) * t0];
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

  // ---------- Step 2: pick a model ----------
  const V = { s: 37, cx: 225, cy: 220, map: { x: 530, y: 220, r: 100, reach: 21 } };
  const P = (x, y) => [V.cx + x * V.s, V.cy - y * V.s];
  const planetBodies = () => state.planets.map((p) => ({ m: p.mj * JUPITER, a: p.a, M: p.M }));
  // Differences from the plain (star-only) orbit are drawn EX times larger, so a planet's
  // pull is visible. Positions themselves are computed exactly.
  const EX = 50;
  function ex(t, [x, y]) {
    if (!state.plain) return [x, y];
    const [px, py] = kepler(state.plain, t);
    return [px + EX * (x - px), py + EX * (y - py)];
  }
  const TRACK_T = Array.from({ length: 321 }, (_, i) => i * 0.05); // years 0 to 16
  function drawTracks(past, future, pts, map = P) {
    const scr = pts.map((q, i) => map(...ex(TRACK_T[i], q)));
    past.setAttribute('d', linePath(scr.slice(0, 121)));
    future.setAttribute('d', linePath(scr.slice(120)));
  }

  function setupModelView() {
    const root = $('model-view');
    clear(root);
    state.plainPath = svg('path', { fill: 'none', stroke: '#8a867c', 'stroke-width': 1, opacity: 0.6 }, root);
    svg('circle', { cx: P(0, 0)[0], cy: P(0, 0)[1], r: 6, fill: 'var(--sand)' }, root);
    state.dots = svg('g', { fill: 'var(--ink)' }, root);
    state.trackPast = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 2 }, root);
    state.trackFuture = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, root);
    state.exLabel = svg('text', { x: 16, y: 430 }, root);
    // The planet map: the whole system out to 21 AU.
    const m = V.map;
    svg('circle', { cx: m.x, cy: m.y, r: m.r + 4, fill: '#fff', stroke: 'var(--rule)', 'stroke-width': 1.5 }, root);
    for (const au of [10, 20]) {
      const rr = (au / m.reach) * m.r;
      svg('circle', { cx: m.x, cy: m.y, r: rr, fill: 'none', stroke: 'var(--rule)', 'stroke-dasharray': '2 3' }, root);
      svg('text', { x: m.x - rr * 0.71 - 3, y: m.y + rr * 0.71 + 12, 'text-anchor': 'end', class: 'tick' }, root).textContent = `${au} AU`;
    }
    svg('circle', { cx: m.x, cy: m.y, r: 3.5, fill: 'var(--sand)' }, root);
    state.mapObj = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 1.5 }, root);
    state.mapPlanets = svg('g', {}, root);
    svg('text', { x: m.x, y: m.y + m.r + 24, 'text-anchor': 'middle' }, root).textContent = 'your model';
    drawDots();
  }
  function drawDots() {
    clear(state.dots);
    D.obs6.forEach(([t, x, y]) => {
      const [px, py] = P(...ex(t, [x, y]));
      svg('circle', { cx: px, cy: py, r: 1.6 }, state.dots);
    });
  }
  function drawModel() {
    const p = state.fit.p;
    drawTracks(state.trackPast, state.trackFuture, simulate(planetBodies(), p, TRACK_T));
    const m = V.map;
    const k = m.r / m.reach;
    const Mp = (x, y) => [m.x + x * k, m.y - y * k];
    state.mapObj.setAttribute('d', ellipsePath(p, Mp));
    clear(state.mapPlanets);
    state.planets.forEach((pl, i) => {
      svg('circle', { cx: m.x, cy: m.y, r: pl.a * k, fill: 'none', stroke: PLANET_COLORS[i], 'stroke-width': 1, opacity: 0.5 }, state.mapPlanets);
      const ang = pl.M + Math.sqrt((G * (STAR + pl.mj * JUPITER)) / pl.a ** 3) * 6; // where it is in year 6
      const [x, y] = Mp(pl.a * Math.cos(ang), pl.a * Math.sin(ang));
      svg('circle', { cx: x, cy: y, r: 3 + 2.2 * Math.sqrt(pl.mj), fill: PLANET_COLORS[i] }, state.mapPlanets);
    });
  }
  function describeFit() {
    const q = state.fit.chi2 / (2 * D.obs6.length - 4);
    const count = state.planets.length;
    const what = count ? `The star and ${count === 1 ? 'one planet' : `${count} planets`}` : 'Just the star';
    const out = $('model-out');
    out.classList.toggle('bad', q > 1.2);
    if (q <= 1.2) out.innerHTML = `${what}: <strong>fits every measurement.</strong>`;
    else if (q <= 3) out.innerHTML = `${what}: <strong>close, but misses some measurements.</strong>`;
    else out.innerHTML = `${what}: <strong>doesn't fit.</strong> No orbit passes through the measurements.`;
  }

  async function openModel() {
    show('step-model');
    if (state.trackPast) return;
    setupModelView();
    // Animate the first fit: just the star.
    const steps = [];
    const res = fitObject([], D.obs6, firstGuess(D.obs6), (p, c) => steps.push({ p: [...p], chi2: c }));
    for (const s of steps) {
      state.fit = s;
      drawModel();
      await wait(160);
    }
    state.fit = res;
    state.plain = res.p;
    state.plainPath.setAttribute('d', ellipsePath(state.plain, P));
    state.exLabel.textContent = `Solid: years 0 to 6. Dashed: your model's next ten years. Differences from the plain orbit drawn ${EX}× larger.`;
    drawDots();
    drawModel();
    describeFit();
    $('confidence').hidden = false;
  }

  // Refit after a change. For a planet that just changed, search where it sits on its
  // orbit (every 30 degrees, then every 5 near the best) and keep the best fit; other
  // planets keep their places.
  function refit(changed) {
    const base = state.fit.p;
    if (changed == null) {
      state.fit = fitObject(planetBodies(), D.obs6, base);
    } else {
      const pl = state.planets[changed];
      let best = null;
      const tryAt = (M) => {
        pl.M = M;
        const f = fitObject(planetBodies(), D.obs6, base);
        if (!best || f.chi2 < best.f.chi2) best = { f, M };
      };
      for (let k = 0; k < 12; k++) tryAt((k * Math.PI) / 6);
      const c = best.M;
      for (const dk of [-3, -2, -1, 1, 2, 3]) tryAt(c + (dk * Math.PI) / 36);
      pl.M = best.M;
      state.fit = best.f;
    }
    drawModel();
    describeFit();
  }
  let pending = null;
  function scheduleRefit(changed) {
    clearTimeout(pending);
    pending = setTimeout(() => refit(changed), 150);
  }

  function renderPlanetRows() {
    $('planets').innerHTML = state.planets
      .map(
        (pl, i) => `
        <div class="planet-row">
          <span class="name"><i style="background:${PLANET_COLORS[i]};width:.7rem;height:.7rem;border-radius:50%;display:inline-block"></i>Planet ${i + 1}</span>
          <div><label for="mass-${i}">Mass</label><div class="range-row"><input type="range" id="mass-${i}" data-i="${i}" data-k="mj" min="0.1" max="5" step="0.1" value="${pl.mj}"><output for="mass-${i}">${fmt(pl.mj, 1)} Jupiters</output></div></div>
          <div><label for="dist-${i}">Distance</label><div class="range-row"><input type="range" id="dist-${i}" data-i="${i}" data-k="a" min="6" max="20" step="0.5" value="${pl.a}"><output for="dist-${i}">${fmt(pl.a, 1)} AU</output></div></div>
          <button type="button" data-remove="${i}">Remove</button>
        </div>`,
      )
      .join('');
    $('planets').querySelectorAll('input').forEach((input) =>
      input.addEventListener('input', () => {
        const i = Number(input.dataset.i);
        state.planets[i][input.dataset.k] = Number(input.value);
        input.nextElementSibling.textContent =
          input.dataset.k === 'mj' ? `${fmt(input.value, 1)} Jupiters` : `${fmt(input.value, 1)} AU`;
        scheduleRefit(i);
      }),
    );
    $('planets').querySelectorAll('[data-remove]').forEach((btn) =>
      btn.addEventListener('click', () => {
        state.planets.splice(Number(btn.dataset.remove), 1);
        renderPlanetRows();
        refit(null);
      }),
    );
    $('add-planet').hidden = state.planets.length >= MAX_PLANETS;
  }
  function addPlanet() {
    if (!state.fit || state.planets.length >= MAX_PLANETS) return;
    state.planets.push({ mj: 1, a: [12, 16, 8][state.planets.length], M: 0 });
    renderPlanetRows();
    refit(state.planets.length - 1);
  }

  // ---------- Step 3: ten more years ----------
  async function reveal() {
    $('go-reveal').hidden = true;
    state.revealed = true;
    $('planets').querySelectorAll('input, button').forEach((el) => {
      el.disabled = true;
    });
    $('add-planet').hidden = true;
    show('step-reveal');
    const truth = D.candidates.find((c) => c.truth);
    const mine = simulate(planetBodies(), state.fit.p, D.next.map((o) => o[0]));

    const Pr = (x, y) => [320 + x * V.s, 220 - y * V.s]; // centred
    const root = $('reveal-view');
    clear(root);
    svg('path', { d: ellipsePath(state.plain, Pr), fill: 'none', stroke: '#8a867c', 'stroke-width': 1, opacity: 0.6 }, root);
    svg('circle', { cx: Pr(0, 0)[0], cy: Pr(0, 0)[1], r: 6, fill: 'var(--sand)' }, root);
    const realPath = svg('path', { fill: 'none', stroke: 'var(--ocean)', 'stroke-width': 2.4, opacity: 0 }, root);
    const past = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 2 }, root);
    const future = svg('path', { fill: 'none', stroke: 'var(--coral)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, root);
    drawTracks(past, future, simulate(planetBodies(), state.fit.p, TRACK_T), Pr);
    const data = svg('g', { fill: 'var(--ink)' }, root);
    D.obs6.forEach(([t, x, y]) => {
      const [px, py] = Pr(...ex(t, [x, y]));
      svg('circle', { cx: px, cy: py, r: 1.5 }, data);
    });
    svg('text', { x: 16, y: 430 }, root).textContent = `Differences from the plain orbit drawn ${EX}× larger.`;
    $('reveal-key').innerHTML = [
      '<span class="key data"></span>measured',
      '<i style="background:var(--coral)"></i>your model',
      '<span class="key line" style="background:#8a867c"></span>just the star',
    ].join(' ');

    await wait(400);
    for (const [t, x, y] of D.next) {
      const [px, py] = Pr(...ex(t, [x, y]));
      svg('circle', { cx: px, cy: py, r: 3 }, data);
      await wait(90);
    }
    await wait(300);
    // The real system, from the task's own simulation, on the same exaggerated scale.
    const realPts = TRACK_T.map((t) => truth.path[Math.round(t / 0.25)]);
    const scr = TRACK_T.map((t, i) => Pr(...ex(t, realPts[i])));
    realPath.setAttribute('d', linePath(scr.filter((_, i) => i % 5 === 0)));
    realPath.setAttribute('opacity', 1);
    $('reveal-key').insertAdjacentHTML('beforeend', ' <i style="background:var(--ocean)"></i>the real system');

    const miss = mine.map(([u, v], i) => Math.hypot(u - D.next[i][1], v - D.next[i][2]));
    const most = Math.max(...miss);
    const chiNext = miss.reduce((s, d) => s + (d / SIGMA) ** 2, 0) / (2 * D.next.length);
    const realText = `The real system has one planet: ${fmt(truth.planet.m / JUPITER, 1)} Jupiter masses at ${fmt(truth.planet.a, 1)} AU.`;
    const out = $('reveal-out');
    out.classList.toggle('bad', chiNext > 2);
    if (chiNext <= 2) out.innerHTML = `<strong>Your model stays on the new measurements.</strong> ${realText}`;
    else if (most <= 0.006) out.innerHTML = `<strong>Close.</strong> Your model stays within ${fmt(most, 3)} AU of the new measurements, but they're good to ${SIGMA} AU. ${realText}`;
    else out.innerHTML = `<strong>Your model drifts off</strong>, by up to ${fmt(most, 3)} AU, while each measurement is good to ${SIGMA} AU. ${realText}`;
    $('go-ai').hidden = false;
  }

  // ---------- Step 4: you and the AI ----------
  function drawBars() {
    const g = D.gemini;
    const lo = Math.min(...g.alone.estimates);
    const hi = Math.max(...g.alone.estimates);
    const lo60 = Math.min(...g.long.estimates);
    const hi60 = Math.max(...g.long.estimates);
    const pct = (v) => Math.round(v * 100);
    const rows = [
      ['You', 'six years', 'you', state.conf / 100, state.conf / 100, `${state.conf}% sure`],
      [g.model, `six years · solved it ${g.alone.solved} of ${g.alone.attempts} times`, 'ai', lo, hi, `${pct(lo)}–${pct(hi)}% sure`],
      [g.model, `sixty years · solved it ${g.long.solved} of ${g.long.attempts} times`, 'ai', lo60, hi60, `${pct(lo60)}–${pct(hi60)}% sure`],
    ];
    $('bars').innerHTML = rows
      .map(([who, sub, cls, a, b, label]) => {
        const left = a * 100;
        const width = Math.max((b - a) * 100, 1.2);
        return (
          `<div class="bar-row"><div class="who">${who}<small>${sub}</small></div>` +
          `<div class="track"><div class="fill ${cls}" style="left:${left}%;width:${width}%"></div>` +
          `<span class="val" style="left:${Math.min(left + width, 62)}%">${label}</span></div></div>`
        );
      })
      .join('');
    $('ai-out').textContent =
      'Six years can’t pin the planet down, yet the AI was sure it could forecast the orbit. With sixty years only one planet fits, and the AI solved it four times in five while rating its chances near zero.';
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
    $('go-model').addEventListener('click', openModel);
    $('add-planet').addEventListener('click', addPlanet);
    $('conf').addEventListener('input', (e) => {
      state.conf = Number(e.target.value);
      $('conf-out').textContent = `${state.conf}%`;
    });
    $('go-reveal').addEventListener('click', reveal);
    $('go-ai').addEventListener('click', () => {
      show('step-ai');
      drawBars();
    });
    $('go-scope').addEventListener('click', () => show('step-scope'));
    $('scope-lede').textContent = `${rivals().length} other planets fit the six years as well as the real one. Back at year 6, with one observation to spend, when do you look?`;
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
