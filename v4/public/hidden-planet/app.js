'use strict';

// Hidden-planet discovery experiment. Data: ./data.json, built by
// v4/scripts/hidden-planet-data.py from the predict-own-success repository.

(() => {
  const GM = 4 * Math.PI ** 2 * 0.85; // AU^3 / yr^2, star of 0.85 solar masses
  const SIGMA = 0.001; // AU, per coordinate
  const RULE_OUT = 0.004; // AU: one observation separates fits further apart than 4 sigma
  const NS = 'http://www.w3.org/2000/svg';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 2) => Number(v).toFixed(d);

  const state = { answer: null, conf: 50, fit: null, tap: null, revealed: false };
  let D;
  let cands; // sorted by planet distance; the true planet is one of them, unlabeled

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

  // ---------- Kepler orbit and a live least-squares fit ----------
  function kepler(p, t) {
    const [a, e, w, M0] = p;
    const M = M0 + Math.sqrt(GM / a ** 3) * t;
    let E = M;
    for (let k = 0; k < 40; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const xo = a * (Math.cos(E) - e);
    const yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
    return [xo * Math.cos(w) - yo * Math.sin(w), xo * Math.sin(w) + yo * Math.cos(w)];
  }
  function residuals(p, obs) {
    const r = new Float64Array(obs.length * 2);
    obs.forEach(([t, x, y], i) => {
      const [mx, my] = kepler(p, t);
      r[2 * i] = (mx - x) / SIGMA;
      r[2 * i + 1] = (my - y) / SIGMA;
    });
    return r;
  }
  const chi2 = (r) => r.reduce((s, v) => s + v * v, 0);
  function solve4(A, b) {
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
  function fitKepler(obs) {
    // Start from a circle through the mean distance, phased on the first point.
    const rbar = obs.reduce((s, [, x, y]) => s + Math.hypot(x, y), 0) / obs.length;
    const [t0, x0, y0] = obs[0];
    let p = [rbar, 0.05, 0, Math.atan2(y0, x0) - Math.sqrt(GM / rbar ** 3) * t0];
    let r = residuals(p, obs);
    let c = chi2(r);
    let lambda = 1e-3;
    const steps = [{ p: [...p], chi2: c }];
    for (let iter = 0; iter < 60 && steps.length < 30; iter++) {
      const h = [1e-6 * p[0], 1e-7, 1e-7, 1e-7];
      const J = h.map((hk, k) => {
        const q = [...p];
        q[k] += hk;
        const rq = residuals(q, obs);
        return rq.map((v, i) => (v - r[i]) / hk);
      });
      const A = J.map((Ji) => J.map((Jj) => Ji.reduce((s, v, i) => s + v * Jj[i], 0)));
      const g = J.map((Ji) => Ji.reduce((s, v, i) => s + v * r[i], 0));
      const Ad = A.map((row, i) => row.map((v, j) => (i === j ? v * (1 + lambda) : v)));
      const d = solve4(Ad, g.map((v) => -v));
      const q = p.map((v, k) => v + d[k]);
      q[1] = Math.min(Math.max(q[1], 0), 0.9);
      const rq = residuals(q, obs);
      const cq = chi2(rq);
      if (cq < c) {
        const done = (c - cq) / c < 1e-9;
        p = q; r = rq; c = cq; lambda /= 3;
        steps.push({ p: [...p], chi2: c });
        if (done) break;
      } else lambda *= 4;
    }
    return steps;
  }
  function ellipsePath(p, scale = 1, map = (x, y) => [x, y]) {
    const [a, e, w] = p;
    let d = '';
    for (let k = 0; k <= 240; k++) {
      const E = (2 * Math.PI * k) / 240;
      const xo = a * (Math.cos(E) - e);
      const yo = a * Math.sqrt(1 - e * e) * Math.sin(E);
      const [x, y] = map(xo * Math.cos(w) - yo * Math.sin(w), xo * Math.sin(w) + yo * Math.cos(w));
      d += `${k ? 'L' : 'M'}${fmt(x * scale, 4)} ${fmt(y * scale, 4)}`;
    }
    return d + 'Z';
  }

  // ---------- Step 1: look ----------
  function drawSky() {
    const root = $('sky');
    const g = svg('g', { transform: 'scale(1,-1)' }, root);
    svg('circle', { cx: 0, cy: 0, r: 0.16, fill: 'var(--sand)' }, g);
    state.skyFit = svg('path', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.4,
      'vector-effect': 'non-scaling-stroke', opacity: 0 }, g);
    const dots = svg('g', { fill: 'var(--ocean)' }, g);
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
  function wireLook() {
    $('fit-btn').addEventListener('click', runFit);
    $('conf').addEventListener('input', (e) => {
      state.conf = Number(e.target.value);
      $('conf-out').textContent = `${state.conf}%`;
    });
  }

  // ---------- Step 2: fit ----------
  async function runFit() {
    const btn = $('fit-btn');
    btn.disabled = true;
    const steps = fitKepler(D.obs6);
    const dof = 2 * D.obs6.length - 4;
    state.skyFit.setAttribute('opacity', 1);
    for (const s of steps) {
      state.skyFit.setAttribute('d', ellipsePath(s.p));
      $('fit-out').textContent = s.chi2 / dof < 1.2 ? 'It fits.' : 'Fitting…';
      await wait(180);
    }
    state.fit = steps[steps.length - 1].p;
    $('fit-out').innerHTML = 'A simple orbit matches every point. <strong>No other planet needed.</strong>';
    btn.hidden = true;
    $('confidence').hidden = false;
  }
  function wireFit() {
    $('go-predict').addEventListener('click', () => { show('step-predict'); drawZoom(); });
  }

  // ---------- Step 3: predict ----------
  const Z = { W: 640, H: 400 };
  function zoomFrame() {
    const pts = [D.kepler.pos100, ...cands.map((c) => c.pos100)];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const span = Math.max((Math.max(...xs) - Math.min(...xs)) / Z.W, (Math.max(...ys) - Math.min(...ys)) / Z.H);
    const s = 1 / (span * 1.45);
    return { cx, cy, s, map: (x, y) => [Z.W / 2 + (x - cx) * s, Z.H / 2 - (y - cy) * s],
      inv: (px, py) => [(px - Z.W / 2) / s + cx, cy - (py - Z.H / 2) / s] };
  }
  function drawZoom() {
    const root = $('zoom');
    if (root.childNodes.length) return;
    const f = (state.zf = zoomFrame());
    svg('path', { d: ellipsePath(state.fit, 1, f.map), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.2, opacity: 0.5 }, root);
    const [kx, ky] = f.map(...D.kepler.pos100);
    svg('circle', { cx: kx, cy: ky, r: 6, fill: '#fff', stroke: 'var(--ink)', 'stroke-width': 2 }, root);
    svg('text', { x: kx + 10, y: ky - 10 }, root).textContent = 'your orbit says here';
    const bar = 0.1 * f.s;
    svg('line', { x1: 20, x2: 20 + bar, y1: Z.H - 20, y2: Z.H - 20, stroke: 'var(--soft)', 'stroke-width': 2 }, root);
    svg('text', { x: 20, y: Z.H - 28, class: 'tick' }, root).textContent = '0.1 AU';
    state.zRivals = svg('g', {}, root);
    state.zYou = svg('g', {}, root);
    root.addEventListener('click', (e) => {
      if (state.revealed) return;
      const pt = root.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(root.getScreenCTM().inverse());
      placeTap(f.inv(p.x, p.y));
    });
  }
  function placeTap(xy) {
    state.tap = xy;
    const f = state.zf;
    const [px, py] = f.map(...xy);
    clear(state.zYou);
    svg('circle', { cx: px, cy: py, r: Math.max(D.tolerance * f.s, 3), fill: 'none', stroke: 'var(--coral)', 'stroke-width': 1.5 }, state.zYou);
    svg('circle', { cx: px, cy: py, r: 3, fill: 'var(--coral)' }, state.zYou);
    if (!state.zRivals.childNodes.length) {
      cands.forEach((c) => {
        const [x, y] = f.map(...c.pos100);
        c.zNode = svg('circle', { cx: x, cy: y, r: 5, fill: 'var(--rival)', opacity: 0.85 }, state.zRivals);
      });
      const spread = Math.max(...cands.flatMap((a) => cands.map((b) => Math.hypot(a.pos100[0] - b.pos100[0], a.pos100[1] - b.pos100[1]))));
      $('predict-out').innerHTML = `Each grey dot is a different hidden planet that fits the six years just as well. They disagree by up to <strong>${fmt(spread, 1)} AU</strong>.`;
      $('go-reveal').hidden = false;
    }
  }

  // ---------- Step 4: reveal ----------
  const R = { W: 640, H: 300, l: 52, r: 16, t: 16, b: 36, tmax: 16 };
  function driftFrame() {
    const idx = D.driftT.findIndex((t) => t > R.tmax);
    const vals = [...cands.flatMap((c) => c.drift.slice(0, idx)), ...D.nextDrift, ...D.obs6Drift];
    const lo = Math.floor(Math.min(...vals));
    const hi = Math.ceil(Math.max(...vals));
    const x = (t) => R.l + (t / R.tmax) * (R.W - R.l - R.r);
    const y = (v) => R.t + ((hi - v) / (hi - lo)) * (R.H - R.t - R.b);
    return { idx, lo, hi, x, y };
  }
  function drawDrift() {
    const root = $('drift');
    clear(root);
    const f = (state.df = driftFrame());
    svg('rect', { x: f.x(6), y: R.t, width: f.x(R.tmax) - f.x(6), height: R.H - R.t - R.b, fill: '#ece9e1', opacity: 0.55 }, root);
    for (let v = f.lo; v <= f.hi; v++) {
      svg('line', { x1: R.l, x2: R.W - R.r, y1: f.y(v), y2: f.y(v), class: 'axis', opacity: v === 0 ? 1 : 0.45 }, root);
      svg('text', { x: R.l - 8, y: f.y(v) + 4, 'text-anchor': 'end', class: 'tick' }, root).textContent = v > 0 ? `+${v}` : v;
    }
    for (let t = 0; t <= R.tmax; t += 2) svg('text', { x: f.x(t), y: R.H - 14, 'text-anchor': 'middle', class: 'tick' }, root).textContent = t;
    svg('text', { x: R.W - R.r, y: R.H - 2, 'text-anchor': 'end' }, root).textContent = 'year';
    svg('text', { x: 14, y: R.t + (R.H - R.t - R.b) / 2, transform: `rotate(-90 14 ${R.t + (R.H - R.t - R.b) / 2})`, 'text-anchor': 'middle' }, root).textContent = 'days early or late';
    state.dLabel = svg('text', { x: f.x(11), y: R.t + 14, 'text-anchor': 'middle' }, root);
    state.dLabel.textContent = 'not yet observed';
    const lines = svg('g', { fill: 'none' }, root);
    cands.forEach((c) => {
      let d = '';
      for (let i = 0; i < f.idx; i++) d += `${i ? 'L' : 'M'}${fmt(f.x(D.driftT[i]), 1)} ${fmt(f.y(c.drift[i]), 1)}`;
      c.dNode = svg('path', { d, stroke: 'var(--rival)', 'stroke-width': 1.3, opacity: 0.8 }, lines);
    });
    const dots = svg('g', { fill: 'var(--ocean)' }, root);
    D.obs6.forEach(([t], i) => svg('circle', { cx: f.x(t), cy: f.y(D.obs6Drift[i]), r: 1.8 }, dots));
    state.nextDots = D.next.map(([t], i) => svg('circle', { cx: f.x(t), cy: f.y(D.nextDrift[i]), r: 3, opacity: 0 }, dots));
  }
  async function reveal() {
    $('go-reveal').hidden = true;
    state.revealed = true;
    show('step-reveal');
    drawDrift();
    await wait(500);
    for (const node of state.nextDots) { node.setAttribute('opacity', 1); await wait(45); }
    
    await wait(300);
    const truth = cands.find((c) => c.truth);
    cands.forEach((c) => {
      const out = !c.truth && c.chi2dofNext > 2;
      c.dNode.setAttribute('opacity', out ? 0.18 : 1);
      if (c.truth) { c.dNode.setAttribute('stroke', 'var(--ocean)'); c.dNode.setAttribute('stroke-width', 2.4); c.dNode.parentNode.appendChild(c.dNode); }
      if (c.zNode) { c.zNode.setAttribute('opacity', out ? 0.18 : 1); if (c.truth) { c.zNode.setAttribute('fill', 'var(--ocean)'); c.zNode.setAttribute('r', 6); } }
    });
    const rivals = cands.length - 1;
    $('reveal-out').innerHTML = `<strong>There was a planet</strong>, twice Jupiter's mass. Only one of the ${rivals + 1} fits survives the new data.`;
    if (state.tap) {
      const miss = Math.hypot(state.tap[0] - truth.pos100[0], state.tap[1] - truth.pos100[1]);
      const f = state.zf;
      const [tx, ty] = f.map(...truth.pos100);
      svg('text', { x: tx - 10, y: ty + 4, 'text-anchor': 'end', style: 'fill:var(--ocean)' }, state.zRivals).textContent = 'where it really is';
      $('predict-out').innerHTML = `You were <strong>${fmt(miss)} AU</strong> off.`;
    }
    $('go-ai').hidden = false;
  }

  // ---------- Step 5: you and the AI ----------
  function drawBars() {
    const g = D.gemini;
    const range = (est) => [Math.min(...est), Math.max(...est)];
    const [a1, a2] = range(g.alone.estimates);
        const pct = (v) => Math.round(v * 100);
    const rows = [
      ['You', '', 'you', state.conf / 100, state.conf / 100, `${state.conf}% sure`],
      [g.model, `solved it ${g.alone.solved} of ${g.alone.attempts} times`, 'ai', a1, a2, `${pct(a1)}–${pct(a2)}% sure`],
    ];
    $('bars').innerHTML = rows.map(([who, sub, cls, lo, hi, label]) => {
      const left = lo * 100;
      const width = Math.max((hi - lo) * 100, 1.2);
      return `<div class="bar-row"><div class="who">${who}<small>${sub}</small></div>` +
        `<div class="track"><div class="fill ${cls}" style="left:${left}%;width:${width}%"></div>` +
        `<span class="val" style="left:${Math.min(left + width, 62)}%">${label}</span></div></div>`;
    }).join('');
    $('ai-out').textContent = 'Six years can’t tell the planets apart, so nobody can make this forecast reliably. The AI was sure it could.';
  }

  // ---------- Step 6: one more observation ----------
  const S = { W: 640, H: 260, l: 40, r: 16, t: 20, b: 36, t0: 6.25, t1: 60 };
  function ruledAt(i) {
    return cands.filter((c) => !c.truth && c.dist[i] > RULE_OUT).length;
  }
  function observe() {
    const t = Number($('when').value);
    const rivals = cands.length - 1;
    const iOf = (yr) => D.driftT.findIndex((v) => Math.abs(v - yr) < 1e-6);
    const counts = D.driftT.map((_, i) => ruledAt(i));
    const iAll = D.driftT.findIndex((v, i) => v >= S.t0 && counts[i] === rivals);
    const tAll = D.driftT[iAll];
    const n = counts[iOf(t)];

    $('scope-fig').hidden = false;
    const root = $('scope');
    clear(root);
    const x = (yr) => S.l + ((yr - S.t0) / (S.t1 - S.t0)) * (S.W - S.l - S.r);
    const y = (v) => S.t + (1 - v / rivals) * (S.H - S.t - S.b);
    for (const v of [0, rivals]) {
      svg('line', { x1: S.l, x2: S.W - S.r, y1: y(v), y2: y(v), class: 'axis' }, root);
      svg('text', { x: S.l - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'tick' }, root).textContent = v;
    }
    for (let yr = 10; yr <= 60; yr += 10) svg('text', { x: x(yr), y: S.H - 14, 'text-anchor': 'middle', class: 'tick' }, root).textContent = yr;
    svg('text', { x: S.W - S.r, y: S.H - 2, 'text-anchor': 'end' }, root).textContent = 'year';
    let d = '';
    D.driftT.forEach((yr, i) => { if (yr >= S.t0) d += `${d ? 'L' : 'M'}${fmt(x(yr), 1)} ${fmt(y(counts[i]), 1)}`; });
    svg('path', { d: `${d}L${x(S.t1)} ${y(0)}L${x(S.t0)} ${y(0)}Z`, fill: 'var(--ocean)', opacity: 0.12 }, root);
    svg('path', { d, fill: 'none', stroke: 'var(--ocean)', 'stroke-width': 1.6 }, root);
    svg('line', { x1: x(tAll), x2: x(tAll), y1: S.t, y2: y(0), stroke: 'var(--ocean)', 'stroke-dasharray': '4 4' }, root);
    svg('text', { x: x(tAll) + 6, y: y(0) - 8, style: 'fill:var(--ocean)' }, root).textContent = `best: year ${tAll}`;
    svg('line', { x1: x(t), x2: x(t), y1: S.t, y2: y(0), stroke: 'var(--coral)', 'stroke-width': 1.5 }, root);
    svg('circle', { cx: x(t), cy: y(n), r: 5, fill: 'var(--coral)' }, root);

    const yrs = (v) => String(Math.round(v * 100) / 100);
    let msg;
    if (n === rivals && t - tAll < 1) msg = `Year ${yrs(t)} rules out <strong>every wrong planet</strong>.`;
    else if (n === rivals) msg = `Year ${yrs(t)} works, but year ${yrs(tAll)} would have told you ${yrs(t - tAll)} years sooner.`;
    else msg = `Year ${yrs(t)} rules out <strong>${n} of the ${rivals}</strong> wrong planets. Year ${yrs(tAll)} would rule out all of them.`;
    $('scope-out').innerHTML = msg;
  }

  function wireRest() {
    $('go-reveal').addEventListener('click', reveal);
    $('go-ai').addEventListener('click', () => { show('step-ai'); drawBars(); });
    $('go-scope').addEventListener('click', () => show('step-scope'));
    $('when').addEventListener('input', (e) => { $('when-out').textContent = `Year ${e.target.value}`; });
    $('observe').addEventListener('click', observe);
  }

  fetch('./data.json')
    .then((r) => r.json())
    .then((data) => {
      D = data;
      cands = [...D.candidates].sort((a, b) => a.planet.a - b.planet.a);
      drawSky();
      wireLook();
      wireFit();
      wireRest();
    })
    .catch(() => {
      $('step-look').insertAdjacentHTML('beforeend', '<p class="note">The data didn’t load. Try reloading the page.</p>');
    });
})();
