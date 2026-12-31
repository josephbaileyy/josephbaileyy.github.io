// The short version of the hidden-planet demo. Same data and same orbit maths as long.html.
import { SIGMA, firstGuess, kepler, lm, objSteps, orbitPoint, simulate } from './orbits.js';
import { $, calm, steps, tween } from '../quick.js';

const canvas = $('sky');
const ctx = canvas.getContext('2d');
const box = canvas.parentElement;
const RAD = Math.PI / 180;
const DT = 0.05;
const MISS = 20; // each dot's miss from the line is drawn this many times larger
const REAL = { m: 0.002, a: 9.5, e: 0.08, w: 200 * RAD };
const NIGHT = { dot: '223,231,241', star: '245,197,106', planet: '69,201,189', off: '224,134,112' };

let D;
let size = 0;
const see = { half: 6.4, six: 0, ghosts: 0, sixty: 0, glow: 0 }; // what the sky shows, 0 to 1
let place = 40; // degrees along the orbit
let model = null; // { v, at, miss, line }
let real; // where the planet really is, in the same degrees
let plain;
let found = false;
let clock = 0;

const planetAt = (deg) => ({ ...REAL, M: deg * RAD - REAL.w });
const P = ([x, y]) => [size / 2 + (x / see.half) * (size / 2), size / 2 - (y / see.half) * (size / 2)];

function disc(p, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(p[0], p[1], r, 0, 7);
  ctx.fill();
}
function trace(points, color, width, dash = []) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p))));
  ctx.stroke();
  ctx.setLineDash([]);
}
const ringOf = (b) => Array.from({ length: 121 }, (_, i) => orbitPoint({ ...b, M: (i / 60) * Math.PI }, 0));

function draw() {
  if (!D) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  size = canvas.clientWidth;
  if (!size) return;
  if (canvas.width !== Math.round(size * ratio)) {
    canvas.width = Math.round(size * ratio);
    canvas.height = canvas.width;
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size, size);
  const px = size / 350;
  // The star.
  const o = P([0, 0]);
  const halo = ctx.createRadialGradient(...o, 0, ...o, 34 * px);
  halo.addColorStop(0, `rgba(${NIGHT.star},.5)`);
  halo.addColorStop(1, `rgba(${NIGHT.star},0)`);
  disc(o, 34 * px, halo);
  disc(o, 6 * px, `rgb(${NIGHT.star})`);

  if (see.ghosts > 0) {
    D.candidates.forEach(({ ring, body }, i) => {
      const a = Math.min(1, Math.max(0, see.ghosts * 5 - (i / 14) * 4)); // one after another
      if (!a) return;
      trace(ring, `rgba(${NIGHT.planet},${0.22 * a})`, 1);
      const p = P(orbitPoint(body, clock));
      disc(p, (2.4 + 50 * Math.sqrt(body.m)) * px, `rgba(${NIGHT.planet},${0.85 * a})`);
    });
  }
  if (see.six > 0) {
    const n = D.obs6.length * see.six;
    for (let i = 0; i < n; i++) disc(P([D.obs6[i][1], D.obs6[i][2]]), 1.7 * px, `rgba(${NIGHT.dot},${1 - see.sixty})`);
    if (see.six < 1 && n >= 1) disc(P(D.obs6[Math.floor(n - 0.01)].slice(1)), 4 * px, `rgb(${NIGHT.dot})`);
  }
  if (see.sixty > 0 && model) {
    trace(model.ring, `rgba(${NIGHT.planet},${0.35 * see.sixty})`, 1.2, [3, 5]);
    // Red when the dots are far off the line, calm when they sit on it.
    const far = Math.min(1, model.miss / 0.03);
    const c = NIGHT.off.split(',').map((v, k) => Math.round(+v * far + +NIGHT.dot.split(',')[k] * (1 - far)));
    trace(model.line, `rgba(${NIGHT.planet},${(0.55 + 0.35 * see.glow) * see.sixty})`, 1.3 + 1.2 * see.glow);
    D.obs60.forEach(([, x, y], i) => {
      const [mx, my] = model.at[i];
      disc(P([mx + MISS * (x - mx), my + MISS * (y - my)]), 1.7 * px, `rgba(${c},${see.sixty})`);
    });
    const p = P(orbitPoint(planetAt(place), 0));
    const breath = found || calm ? 0 : 0.5 + 0.5 * Math.sin(performance.now() / 700);
    disc(p, (21 + 5 * breath) * px, `rgba(${NIGHT.planet},${0.2 * see.sixty})`);
    disc(p, 11 * px, `rgba(${NIGHT.planet},${see.sixty})`);
  }
}

// Fit the object's orbit with the planet where the visitor holds it.
function fit(iters = 5) {
  const body = [planetAt(place)];
  const times = D.obs60.map((o) => o[0]);
  const f = lm((v) => simulate(body, v, times, DT), D.obs60, model?.v ?? plain, objSteps, { iters });
  model = {
    v: f.v,
    at: simulate(body, f.v, times, DT),
    miss: SIGMA * Math.sqrt(f.chi2 / D.obs60.length),
    line: simulate(body, f.v, Array.from({ length: 221 }, (_, i) => i * 0.05), DT),
    ring: ringOf(planetAt(place)),
  };
}
let waiting = false;
function moved() {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => {
    waiting = false;
    fit();
    hint();
    draw();
  });
}
const gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
function hint() {
  if (found) return;
  const m = model.miss;
  $('hint').textContent =
    gap(place, real) > 25 && m < 0.031
      ? 'Close, but there’s a better spot.'
      : m > 0.055 ? 'Far off. Keep dragging.' : m > 0.012 ? 'Getting closer.' : 'Almost.';
}
function win() {
  if (found) return;
  found = true;
  const from = place;
  const way = ((real - from + 540) % 360) - 180;
  tween('place', Math.max(700, Math.abs(way) * 22), (f) => {
    place = (from + way * f + 360) % 360;
    fit(f === 1 ? 12 : 5);
    see.glow = f;
    draw();
  }, () => {
    $('hunt').textContent = 'You found it.';
    $('hint').textContent = 'Now its next 70 years can be predicted too.';
    $('place').value = String(Math.round(place));
    $('show-me').hidden = true;
    $('to-ai').hidden = false;
  });
}
const close = () => gap(place, real) <= 4;

let holding = false;
let still = 0;
function point(event) {
  const r = canvas.getBoundingClientRect();
  const x = event.clientX - r.left - size / 2;
  const y = size / 2 - (event.clientY - r.top);
  const f = Math.atan2(y, x) - REAL.w; // the angle on screen, turned into a place along the oval
  const E = 2 * Math.atan2(Math.sqrt(1 - REAL.e) * Math.sin(f / 2), Math.sqrt(1 + REAL.e) * Math.cos(f / 2));
  place = (((E - REAL.e * Math.sin(E) + REAL.w) / RAD) % 360 + 360) % 360;
  $('place').value = String(Math.round(place) % 360);
  moved();
  clearTimeout(still);
  still = setTimeout(() => close() && win(), 350);
}
canvas.addEventListener('pointerdown', (e) => {
  if (nav.at !== 3 || found) return;
  holding = true;
  canvas.setPointerCapture(e.pointerId);
  point(e);
});
canvas.addEventListener('pointermove', (e) => holding && !found && point(e));
for (const end of ['pointerup', 'pointercancel'])
  canvas.addEventListener(end, () => {
    if (holding && close()) win();
    holding = false;
  });
$('place').addEventListener('input', (e) => {
  if (found) return;
  place = Number(e.target.value);
  moved();
  if (close()) win();
});

// The orbit has no ends, so the arrow keys go round it.
$('place').addEventListener('keydown', (e) => {
  const by = { ArrowLeft: -3, ArrowDown: -3, ArrowRight: 3, ArrowUp: 3 }[e.key];
  if (!by) return;
  e.preventDefault();
  if (found) return;
  place = (place + by + 360) % 360;
  $('place').value = String(Math.round(place) % 360);
  moved();
  if (close()) win();
});

const look = (to, ms, done) => {
  const from = { ...see };
  tween('look', ms, (f) => {
    for (const k of Object.keys(to)) see[k] = from[k] + (to[k] - from[k]) * f;
    draw();
  }, done);
};
let help = 0;
const nav = steps(4, {
  1() {
    box.classList.remove('hunting');
    see.six = 0;
    look({ half: 6.4, six: 1, ghosts: 0, sixty: 0 }, 2600);
  },
  2() {
    box.classList.remove('hunting');
    look({ half: 22, six: 1, ghosts: 1, sixty: 0 }, 3200);
  },
  3() {
    box.classList.add('hunting');
    $('place').hidden = false;
    if (!model) fit(8);
    look({ half: 11.6, ghosts: 0, sixty: 1 }, 1600);
    clearTimeout(help);
    help = setTimeout(() => { if (!found) $('show-me').hidden = false; }, 12000);
  },
});
for (const b of document.querySelectorAll('[data-say]'))
  b.addEventListener('click', () => {
    $('answer').textContent = b.dataset.say === 'unsure' ? 'Right, nobody can tell yet.' : 'Nobody can tell yet.';
    nav.go(2);
  });
$('watch').addEventListener('click', () => nav.go(3));
$('to-ai').addEventListener('click', () => nav.go(4));
$('show-me').addEventListener('click', win);

fetch('./data.json').then((r) => r.json()).then((data) => {
  D = data;
  D.candidates = D.candidates.map(({ planet: p, truth }) => {
    const body = { m: p.m, a: p.a, e: p.e, w: p.omega * RAD, M: p.M * RAD };
    if (truth) real = (p.omega + p.M) % 360;
    return { body, ring: ringOf(body) };
  });
  plain = lm((v) => D.obs60.map((o) => kepler(v, o[0])), D.obs60, firstGuess(D.obs60), objSteps).v;
  nav.go(1, true);
  new ResizeObserver(draw).observe(canvas);
  if (calm) return;
  // The planets drift along their orbits, a year a second, while they are on show.
  let last = performance.now();
  const loop = (now) => {
    const showing = nav.at === 2 || (nav.at === 3 && !found);
    if (showing && !document.hidden) {
      if (nav.at === 2) clock += Math.min(0.1, (now - last) / 1000);
      draw();
    }
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});
