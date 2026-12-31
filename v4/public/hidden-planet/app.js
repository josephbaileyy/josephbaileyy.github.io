import {
  G, SIGMA, STAR, firstGuess, kepler, lm, objSteps, orbitPoint, simulate,
} from './orbits.js';

// Hidden-planet discovery experiment. Data: ./data.json, built by
// v4/scripts/hidden-planet-data.py from the predict-own-success repository.
// Visitors build their own model (the star plus any planets they add); the page
// integrates it with a small N-body code and refits the object's orbit live.

(() => {
  const CLOSE = 0.01; // AU, a typical miss that counts as close
  const JUPITER = 9.546e-4; // solar masses
  const MAX_PLANETS = 3;
  // Planets are part of your model, so they share its teal.
  const PLANET_COLORS = ['#007d75', '#00564f', '#2e9e94'];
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

  // A visitor's planet: mass (Jupiters) and distance (AU) they choose; where it is on its
  // orbit (mean longitude L) and how oval the orbit is (k = e cos w, h = e sin w) are fitted.
  function bodiesOf(planets) {
    return planets.map((p) => {
      const e = Math.min(Math.hypot(p.k, p.h), 0.25);
      const w = Math.atan2(p.h, p.k);
      return { m: p.mj * JUPITER, a: p.a, e, w, M: p.L - w };
    });
  }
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
    S.past = svg('path', { fill: 'none', stroke: 'var(--teal)', 'stroke-width': S.residual ? 1.4 : 2 }, root);
    S.future = svg('path', { fill: 'none', stroke: 'var(--teal)', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, root);
    S.dots = svg('g', { fill: 'var(--ink)' }, root);
    S.label = $(`caption-${S.key}`);
    const m = V.map;
    svg('circle', { cx: m.x, cy: m.y, r: m.r + 4, fill: '#fff', stroke: 'var(--rule)', 'stroke-width': 1.5 }, root);
    for (const au of [10, 20]) {
      const rr = (au / m.reach) * m.r;
      svg('circle', { cx: m.x, cy: m.y, r: rr, fill: 'none', stroke: 'var(--rule)', 'stroke-dasharray': '2 3' }, root);
      svg('text', { x: m.x - rr * 0.71 - 3, y: m.y + rr * 0.71 + 12, 'text-anchor': 'end', class: 'tick' }, root).textContent = `${au} AU`;
    }
    svg('circle', { cx: m.x, cy: m.y, r: 3.5, fill: 'var(--sand)' }, root);
    S.mapObj = svg('path', { fill: 'none', stroke: 'var(--teal)', 'stroke-width': 1.5 }, root);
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
  const deg = (rad) => ((((rad * 180) / Math.PI) % 360) + 360) % 360;
  function describe(S) {
    const dof = 2 * S.obs.length - 4 - (S.shape ? 2 : 0) * S.planets.length;
    const q = S.chi2 / dof;
    const n = S.planets.length;
    const what = n ? `The star and ${n === 1 ? 'one planet' : `${n} planets`}` : 'Just the star';
    // How far off a measurement typically is. It shrinks with every step the right way,
    // so a visitor can tell they are getting warmer long before the model fits.
    const miss = SIGMA * Math.sqrt(S.chi2 / S.obs.length);
    const typical = `<small>Typical miss: <b>${fmt(miss, 3)} AU</b>${q <= 1.2 ? ', no more than the measurements wobble.' : `. A model that fits gets down to ${fmt(SIGMA * Math.SQRT2, 3)}.`}</small>`;
    const out = $(`out-${S.key}`);
    out.classList.remove('fitting');
    out.classList.toggle('bad', q > 1.2);
    if (q <= 1.2) out.innerHTML = `${what}: <strong>fits every measurement.</strong>${typical}`;
    else if (miss <= CLOSE) out.innerHTML = `${what}: <strong>close, but not quite.</strong>${typical}`;
    else out.innerHTML = `${what}: <strong>doesn't fit.</strong>${typical}`;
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
          <span class="name"><i class="planet-swatch p${i}"></i>Planet ${i + 1}</span>
          <div><label for="mass-${S.key}-${i}">Mass (Jupiters)</label><div class="range-row"><input type="range" id="mass-${S.key}-${i}" data-i="${i}" data-k="mj" min="0.1" max="5" step="0.1" value="${pl.mj}"><output for="mass-${S.key}-${i}">${fmt(pl.mj, 1)}</output></div></div>
          <div><label for="dist-${S.key}-${i}">Distance (AU)</label><div class="range-row"><input type="range" id="dist-${S.key}-${i}" data-i="${i}" data-k="a" min="6" max="20" step="0.5" value="${pl.a}"><output for="dist-${S.key}-${i}">${fmt(pl.a, 1)}</output></div></div>
          <div><label for="pos-${S.key}-${i}">Position</label><div class="range-row"><input type="range" id="pos-${S.key}-${i}" data-i="${i}" data-k="deg" min="0" max="359" step="1" value="${Math.round(deg(pl.L))}"><output for="pos-${S.key}-${i}">${Math.round(deg(pl.L))}°</output></div></div>
          <button type="button" data-remove="${i}">Remove</button>
        </div>`,
      )
      .join('');
    box.querySelectorAll('input').forEach((input) => {
      const i = Number(input.dataset.i);
      const key = input.dataset.k;
      const label = (v) => (key === 'deg' ? `${Math.round(v)}°` : fmt(v, 1));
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

  // Back to the sixty-year model, with the visitor's planets still in place.
  function tryAgain() {
    const S = stages.sixty;
    S.locked = false;
    stopEnding();
    rows(S);
    $(`lock-${S.key}`).hidden = false;
    $(`conf-${S.key}`).disabled = false;
    $('step-result').hidden = true;
    $('step-sixty').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  async function openSix() {
    $('go-model').hidden = true;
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
      $('out-six').textContent = 'Fitting…';
      await wait(160);
    }
    S.obj = f.v;
    S.chi2 = f.chi2;
    S.plain = f.v;
    S.label.textContent = `Solid: years 0 to 6. Dashed: your model's next ten years. Differences from the plain orbit drawn ${S.ex}× larger. 1 AU is the distance from Earth to the Sun.`;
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
  // The object's real orbit at year 0: size (AU), ovalness, direction, place (radians).
  const OBJECT = [4.6, 0.18, (40 * Math.PI) / 180, (10 * Math.PI) / 180];
  let stopEnding = () => {};
  // ending.js draws; every position in it comes from here.
  function playEnding(rowsData, planet, iz) {
    const to = D.queries[iz];
    const from = to - 36;
    // Positions every 0.02 years, from early enough to leave a trail, joined by straight lines.
    const start = from - 10;
    const times = Array.from({ length: Math.ceil((to - start) / 0.02) + 2 }, (_, i) => start + i * 0.02);
    const track = (pos) => (t) => {
      const f = (t - start) / 0.02;
      const i = Math.min(Math.max(Math.floor(f), 0), pos.length - 2);
      return [0, 1].map((k) => pos[i][k] + (pos[i + 1][k] - pos[i][k]) * (f - i));
    };
    const body = { ...planet, w: (planet.omega * Math.PI) / 180, M: (planet.M * Math.PI) / 180 };
    const period = 2 * Math.PI * Math.sqrt(body.a ** 3 / (G * (STAR + body.m)));
    stopEnding();
    stopEnding = window.hiddenPlanetEnding($('result-view'), $('result-play'), {
      from,
      to,
      truth: track(simulate([body], OBJECT, times, 0.01)),
      planet: (t) => orbitPoint(body, t),
      planetOrbit: Array.from({ length: 121 }, (_, i) => orbitPoint(body, (i / 120) * period)),
      tracks: [stages.six, stages.sixty].map((S) => ({
        color: 'mine',
        hollow: S === stages.six,
        at: track(simulate(bodiesOf(S.planets), S.obj, times, S.dt)),
      })),
      marks: rowsData.map((r) => ({
        who: r.who === 'You' ? 'You' : 'Gemini',
        years: r.hollow ? 'six years' : 'sixty years',
        color: r.who === 'You' ? 'mine' : 'gemini',
        hollow: r.hollow,
        pos: r.pos[iz],
      })),
      tolerance: D.tolerance,
      calm,
    });
  }
  function showResult() {
    lock(stages.sixty);
    show('step-result');
    const q = D.queries;
    const forecast = (S) => simulate(bodiesOf(S.planets), S.obj, q, S.dt);
    const worst = (pos) => Math.max(...pos.map(([x, y], i) => Math.hypot(x - D.truthQ[i][0], y - D.truthQ[i][1])));
    const g = D.gemini;
    const gemLong = g.long.runs.find((r) => r.passed) || g.long.runs[0];
    const rowsData = [
      { who: 'You', sub: `six years · ${state.conf6}% sure`, pos: forecast(stages.six), hollow: true },
      { who: g.model, sub: `six years · ${pct(g.alone.estimates)} sure`, pos: g.alone.runs[0].pos, hollow: true,
        tail: `${g.alone.solved} of ${g.alone.attempts} passed` },
      { who: 'You', sub: `sixty years · ${state.conf60}% sure`, pos: forecast(stages.sixty) },
      { who: g.model, sub: `sixty years · ${pct(g.long.estimates)} sure`, pos: gemLong.pos,
        tail: `${g.long.solved} of ${g.long.attempts} passed` },
    ];
    rowsData.forEach((r) => {
      r.miss = worst(r.pos);
    });
    // Play up to the visitor's worst six-year miss, so the picture shows the number listed under it.
    const missAt = (i) => Math.hypot(rowsData[0].pos[i][0] - D.truthQ[i][0], rowsData[0].pos[i][1] - D.truthQ[i][1]);
    const iz = q.reduce((b, t, i) => (missAt(i) > missAt(b) ? i : b), 0);
    const truthModel = D.candidates.find((c) => c.truth);
    $('result-lede').textContent = `The real planet: ${fmt(truthModel.planet.m / JUPITER, 1)} Jupiter masses at ${fmt(truthModel.planet.a, 1)}\u00a0AU.`;
    playEnding(rowsData, truthModel.planet, iz);
    $('results').innerHTML = rowsData
      .map((r) => {
        const pass = r.miss <= D.tolerance;
        const verdict = r.tail ? r.tail : r.miss < 0.001 ? 'missed by under 0.001 AU' : `missed by ${fmt(r.miss, r.miss < 0.1 ? 3 : 2)} AU`;
        const ok = r.tail ? r.who === g.model && r.sub.startsWith('sixty') : pass;
        return `<div class="result-row"><span class="swatch ${r.who === 'You' ? 'mine' : 'gemini'}${r.hollow ? ' hollow' : ''}"></span>` +
          `<div class="who">${r.who}<small>${r.sub}</small></div><span class="verdict ${ok ? 'pass' : 'fail'}">${verdict}</span></div>`;
      })
      .join('');
    $('result-out').textContent =
      'Passing needs every forecast in years 65 to 130 within 0.02 AU. With six years nobody can pin the planet down, yet Gemini, shown only this problem, guessed 60 to 80%. With sixty, it found the planet and doubted itself.';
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
    // A soft halo so the star glows against the night sky.
    svg('circle', { cx: 0, cy: 0, r: 0.7, fill: 'var(--sand)', opacity: 0.08 }, g);
    svg('circle', { cx: 0, cy: 0, r: 0.38, fill: 'var(--sand)', opacity: 0.16 }, g);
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
    $('again').addEventListener('click', tryAgain);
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
