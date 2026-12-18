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

  const state = { conf: 50, fit: null, tap: null, revealed: false };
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
    $('go-models').addEventListener('click', () => { show('step-models'); drawModels(); });
    $('go-predict').addEventListener('click', () => { show('step-predict'); drawZoom(); });
  }

  // ---------- Models: no planet, and a few hidden planets that fit as well ----------
  const JUPITER = 9.546e-4; // solar masses
  const COLORS = ['#2b5d86', '#2f7f78', '#c08a3e', '#6b5fa0', '#5c8a45'];
  const NONE_COLOR = '#8a867c';
  let models;
  function buildModels() {
    // The true planet plus four rivals spread across how they diverge by year 40.
    const i40 = D.driftT.findIndex((v) => Math.abs(v - 40) < 1e-6);
    const rivals = D.candidates.filter((c) => !c.truth).sort((p, q) => p.drift[i40] - q.drift[i40]);
    const last = rivals.length - 1;
    const picked = [0, Math.round(last / 3), Math.round((2 * last) / 3), last].map((i) => rivals[i]);
    const planets = [D.candidates.find((c) => c.truth), ...picked].sort((p, q) => p.planet.a - q.planet.a);
    models = [
      { none: true, label: 'No planet', color: NONE_COLOR, drift: D.driftT.map(() => 0), pos100: D.kepler.pos100 },
      ...planets.map((c, k) => ({ ...c, label: `Planet at ${fmt(c.planet.a, 1)} AU`, color: COLORS[k] })),
    ];
  }
  const jup = (m) => fmt(m.planet.m / JUPITER, 1);

  // Where a model puts the object at year t (t on the 0.25-yr grid), and at revealed observation i.
  const posAt = (m, t) => (m.none ? kepler(state.fit, t) : m.path[Math.round(t / 0.25)]);
  const posNext = (m, i) => (m.none ? kepler(state.fit, D.next[i][0]) : m.atNext[i]);
  const spreadOf = (pts) => Math.max(...pts.flatMap((p) => pts.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))));

  // The whole orbit on the left, a magnified close-up on the right.
  function orbitView(root) {
    clear(root);
    const s = 37; // px per AU
    const P = (x, y) => [225 + x * s, 220 - y * s];
    const lens = { x: 520, y: 220, r: 100 };
    const clipId = `clip-${root.id}`;
    const defs = svg('defs', {}, root);
    svg('circle', { cx: lens.x, cy: lens.y, r: lens.r }, svg('clipPath', { id: clipId }, defs));
    svg('path', { d: ellipsePath(state.fit, 1, P), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1, opacity: 0.25 }, root);
    svg('circle', { cx: P(0, 0)[0], cy: P(0, 0)[1], r: 6, fill: 'var(--sand)' }, root);
    const data = svg('g', { fill: 'var(--ink)' }, root);
    D.obs6.forEach(([, x, y]) => { const [px, py] = P(x, y); svg('circle', { cx: px, cy: py, r: 1.5 }, data); });
    const marks = svg('g', {}, root);
    const link = svg('line', { stroke: 'var(--soft)', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, root);
    svg('circle', { cx: lens.x, cy: lens.y, r: lens.r, fill: '#fff', stroke: 'var(--rule)', 'stroke-width': 1.5 }, root);
    const inside = svg('g', { 'clip-path': `url(#${clipId})` }, root);
    const caption = svg('text', { x: lens.x, y: lens.y + lens.r + 20, 'text-anchor': 'middle' }, root);
    return { P, lens, data, marks, link, inside, caption, s };
  }
  // Draw the close-up around centre c (AU), with radius `reach` AU.
  function drawLens(v, c, reach, dots) {
    const k = v.lens.r / reach;
    const L = (x, y) => [v.lens.x + (x - c[0]) * k, v.lens.y - (y - c[1]) * k];
    clear(v.inside);
    svg('path', { d: ellipsePath(state.fit, 1, L), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1, opacity: 0.25 }, v.inside);
    dots.forEach((d) => {
      const [x, y] = L(...d.at);
      if (d.ring) svg('circle', { cx: x, cy: y, r: d.ring * k, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1, opacity: 0.5 }, v.inside);
      svg('circle', { cx: x, cy: y, r: d.r || 6, fill: d.fill, stroke: d.stroke || 'none', 'stroke-width': d.stroke ? 2.5 : 0, opacity: d.opacity ?? 1 }, v.inside);
    });
    const [px, py] = v.P(...c);
    const ang = Math.atan2(v.lens.y - py, v.lens.x - px);
    v.link.setAttribute('x1', px); v.link.setAttribute('y1', py);
    v.link.setAttribute('x2', v.lens.x - v.lens.r * Math.cos(ang)); v.link.setAttribute('y2', v.lens.y - v.lens.r * Math.sin(ang));
    v.caption.textContent = `zoomed ${Math.round(k / v.s)}×`;
  }
  const modelDot = (m, at, big) => (m.none
    ? { at, fill: '#fff', stroke: m.color, r: big ? 8 : 6 }
    : { at, fill: m.color, r: big ? 8 : 6, stroke: big ? 'var(--ink)' : null });

  function drawModels() {
    if (state.mv) return;
    state.mv = orbitView($('models'));
    state.sel = 0;
    $('chips').innerHTML = models
      .map((m, i) => `<button type="button" data-i="${i}" aria-pressed="false"><i style="background:${m.color}"></i>${m.label}</button>`)
      .join('');
    $('chips').querySelectorAll('button').forEach((btn) => btn.addEventListener('click', () => { state.sel = Number(btn.dataset.i); renderModels(); }));
    $('year').addEventListener('input', renderModels);
    renderModels();
  }
  function renderModels() {
    const v = state.mv;
    const t = Number($('year').value);
    const m = models[state.sel];
    $('year-out').textContent = `Year ${t}`;
    $('chips').querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.i) === state.sel)));
    const pts = models.map((x) => posAt(x, t));
    clear(v.marks);
    models.forEach((x, k) => {
      const [px, py] = v.P(...pts[k]);
      svg('circle', { cx: px, cy: py, r: k === state.sel ? 5 : 3.5, fill: x.none ? '#fff' : x.color, stroke: x.none ? x.color : 'none', 'stroke-width': 2 }, v.marks);
    });
    const dots = [
      ...(t <= 6.5 ? D.obs6.map(([, x, y]) => ({ at: [x, y], fill: 'var(--ink)', r: 2.5 })) : []),
      ...models.map((x, k) => modelDot(x, pts[k], k === state.sel)),
    ];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    drawLens(v, mid, 0.15, dots);
    const spread = spreadOf(pts);
    const who = m.none ? 'The simple orbit you fitted.' : `${jup(m)} Jupiter masses at ${fmt(m.planet.a, 1)} AU.`;
    $('model-out').innerHTML = t <= 6
      ? `${who} Every model passes through the six years of measurements.`
      : spread < 0.003
        ? `${who} The models still agree.`
        : `${who} By year ${t}, the models are <strong>${fmt(spread, 2)} AU</strong> apart.`;
  }

  // ---------- Predict ----------
  const Z = { W: 640, H: 400 };
  function zoomFrame() {
    const pts = models.map((m) => m.pos100);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const span = Math.max((Math.max(...xs) - Math.min(...xs)) / Z.W, (Math.max(...ys) - Math.min(...ys)) / Z.H, 0.4 / Z.H);
    const s = 1 / (span * 1.5);
    return { s, map: (x, y) => [Z.W / 2 + (x - cx) * s, Z.H / 2 - (y - cy) * s],
      inv: (px, py) => [(px - Z.W / 2) / s + cx, cy - (py - Z.H / 2) / s] };
  }
  function drawZoom() {
    const root = $('zoom');
    if (root.childNodes.length) return;
    const f = (state.zf = zoomFrame());
    svg('path', { d: ellipsePath(state.fit, 1, f.map), fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.2, opacity: 0.4 }, root);
    const bar = 0.1 * f.s;
    svg('line', { x1: 20, x2: 20 + bar, y1: Z.H - 20, y2: Z.H - 20, stroke: 'var(--soft)', 'stroke-width': 2 }, root);
    svg('text', { x: 20, y: Z.H - 28, class: 'tick' }, root).textContent = '0.1 AU';
    state.zModels = svg('g', {}, root);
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
    if (state.zModels.childNodes.length) return;
    models.forEach((m) => {
      const [x, y] = f.map(...m.pos100);
      m.zNode = m.none
        ? svg('circle', { cx: x, cy: y, r: 6, fill: '#fff', stroke: m.color, 'stroke-width': 2.5 }, state.zModels)
        : svg('circle', { cx: x, cy: y, r: 6, fill: m.color }, state.zModels);
    });
    $('zoom-key').innerHTML = '<span class="key you"></span>you ' +
      models.map((m) => `<i style="background:${m.color}"></i>${m.label}`).join(' ');
    $('zoom-key').hidden = false;
    const spread = Math.max(...models.flatMap((p) => models.map((q) => Math.hypot(p.pos100[0] - q.pos100[0], p.pos100[1] - q.pos100[1]))));
    $('predict-out').innerHTML = `Each colored dot is where one of the models from step 2 puts it in year 100. They disagree by up to <strong>${fmt(spread, 1)} AU</strong>.`;
    $('go-reveal').hidden = false;
  }

  // ---------- Ten more years ----------
  async function reveal() {
    $('go-reveal').hidden = true;
    state.revealed = true;
    show('step-reveal');
    const v = orbitView($('drift'));
    $('reveal-key').innerHTML = '<span class="key data"></span>measured ' +
      models.map((m) => `<i style="background:${m.color}"></i>${m.label}`).join(' ');
    const REACH = 0.012;
    const frame = (i, faded = () => false) => {
      const [t, x, y] = D.next[i];
      drawLens(v, [x, y], REACH, [
        ...models.map((m) => ({ ...modelDot(m, posNext(m, i), false), opacity: faded(m) ? 0.2 : 1 })),
        { at: [x, y], fill: 'var(--ink)', r: 4, ring: SIGMA },
      ]);
      v.caption.textContent += `, year ${fmt(t, 1)}`;
    };
    await wait(400);
    for (let i = 0; i < D.next.length; i++) {
      const [px, py] = v.P(D.next[i][1], D.next[i][2]);
      svg('circle', { cx: px, cy: py, r: 2.5 }, v.data);
      frame(i);
      await wait(110);
    }
    // The planet-free orbit against the new data, from the live fit.
    const noneChi = chi2(residuals(state.fit, D.next)) / (2 * D.next.length);
    const out = (m) => (m.none ? noneChi > 2 : !m.truth && m.chi2dofNext > 2);
    // Settle on the measurement where the models disagree most.
    let best = 0;
    D.next.forEach((_, i) => { if (spreadOf(models.map((m) => posNext(m, i))) > spreadOf(models.map((m) => posNext(m, best)))) best = i; });
    frame(best, out);
    const truth = models.find((m) => m.truth);
    models.forEach((m) => { if (m.zNode) m.zNode.setAttribute('opacity', out(m) ? 0.2 : 1); });
    $('reveal-out').innerHTML = `Only the <strong>planet at ${fmt(truth.planet.a, 1)} AU</strong> stays on the measurements. It's real: ${jup(truth)} Jupiter masses.`;
    if (state.tap) {
      const miss = Math.hypot(state.tap[0] - truth.pos100[0], state.tap[1] - truth.pos100[1]);
      const [tx, ty] = state.zf.map(...truth.pos100);
      svg('text', { x: tx - 12, y: ty + 4, 'text-anchor': 'end', style: `fill:${truth.color}` }, state.zModels).textContent = 'where it really is';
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
  const wrongPlanets = () => models.filter((m) => !m.none && !m.truth);
  function ruledAt(i) {
    return wrongPlanets().filter((m) => m.dist[i] > RULE_OUT).length;
  }
  function observe() {
    const t = Number($('when').value);
    const rivals = wrongPlanets().length;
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
    const gap = t - tAll;
    if (n === rivals && gap <= 1) msg = `Year ${yrs(t)} rules out <strong>every wrong planet</strong>.`;
    else if (n === rivals) msg = `Year ${yrs(t)} works, but year ${yrs(tAll)} would have told you ${yrs(gap)} years sooner.`;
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
      buildModels();
      drawSky();
      wireLook();
      wireFit();
      wireRest();
    })
    .catch(() => {
      $('step-look').insertAdjacentHTML('beforeend', '<p class="note">The data didn’t load. Try reloading the page.</p>');
    });
})();
