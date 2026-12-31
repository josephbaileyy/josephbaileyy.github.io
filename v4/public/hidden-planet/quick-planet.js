// The short hidden-planet demo: one scene that plays by itself. Same data and orbit maths as long.html.
import { orbitPoint, simulate } from './orbits.js';
import spots from './search.js';
import { $, calm } from '../quick.js';

const canvas = $('sky');
const ctx = canvas.getContext('2d');
const button = $('play');
const RAD = Math.PI / 180;
const MISS = 20; // each dot's miss from the line is drawn this many times larger
const REAL = { m: 0.002, a: 9.5, e: 0.08, w: 200 * RAD };
const NIGHT = { dot: '223,231,241', star: '245,197,106', planet: '69,201,189', off: '224,134,112' };

// The scene, in seconds. Everything on screen follows from the time, so it can pause and start over.
const SIX = [0.4, 3.4]; // six years of dots
const MANY = [3.8, 6.8]; // the 14 planets that fit them
const CLEAR = [9.2, 10.6];
const SIXTY = [10, 14.5]; // years 6 to 60
const MISSES = [14.8, 16.4]; // a planet appears, and the dots show how badly it fits
const SEARCH = [16.4, 23.4]; // it goes round its orbit until they line up
const AI = 25;
const END = 26;
const CUES = { six: 4.6, sixty: 14.8, found: 23.6, ai: AI };

let D;
let real; // where the planet really is, in degrees along its orbit
const tried = []; // for each spot of the search: where every dot should be if the planet were there
let time = 0;
let playing = false;

const ease = ([a, b], t) => {
  const f = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return f * f * (3 - 2 * f);
};
const mix = (a, b, f) => a + (b - a) * f;
const planetAt = (deg) => ({ ...REAL, M: deg * RAD - REAL.w });
const ringOf = (b) => Array.from({ length: 121 }, (_, i) => orbitPoint({ ...b, M: (i / 60) * Math.PI }, 0));

function tryNext() {
  const [off, ...orbit] = spots[tried.length];
  const body = [planetAt(real + off)];
  const at = simulate(body, orbit, D.obs60.map((o) => o[0]), 0.05);
  const squares = D.obs60.reduce((sum, [, x, y], i) => sum + (x - at[i][0]) ** 2 + (y - at[i][1]) ** 2, 0);
  tried.push({ at, miss: Math.sqrt(squares / at.length), line: simulate(body, orbit, Array.from({ length: 111 }, (_, i) => i * 0.1), 0.05) });
}
const tryAll = () => { while (tried.length < spots.length) tryNext(); };

function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!D || !w) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const size = Math.min(w, h);
  const px = size / 350;
  const many = ease(MANY, time) - ease(CLEAR, time);
  const half = mix(mix(6.4, 23.5, ease(MANY, time)), 11.6, ease(CLEAR, time));
  const P = ([x, y]) => [w / 2 + (x / half) * (size / 2), h / 2 - (y / half) * (size / 2)];
  const disc = (p, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, 7);
    ctx.fill();
  };
  const trace = (points, color, width, dash = []) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p))));
    ctx.stroke();
    ctx.setLineDash([]);
  };

  const o = P([0, 0]);
  const halo = ctx.createRadialGradient(...o, 0, ...o, 34 * px);
  halo.addColorStop(0, `rgba(${NIGHT.star},.5)`);
  halo.addColorStop(1, `rgba(${NIGHT.star},0)`);
  disc(o, 34 * px, halo);
  disc(o, 6 * px, `rgb(${NIGHT.star})`);

  if (many > 0)
    D.candidates.forEach(({ ring, body }, i) => {
      const a = Math.min(1, Math.max(0, many * 5 - (i / 14) * 4)); // one after another
      if (!a) return;
      trace(ring, `rgba(${NIGHT.planet},${0.22 * a})`, 1);
      disc(P(orbitPoint(body, Math.max(0, time - MANY[0]))), (2.4 + 50 * Math.sqrt(body.m)) * px, `rgba(${NIGHT.planet},${0.85 * a})`);
    });

  // The dots arrive in the order they were measured, first six years of them, then sixty.
  const year = time < SIXTY[0] ? 6 * ease(SIX, time) : 6 + 54 * ease(SIXTY, time);
  const late = ease([SIXTY[0], SIXTY[0] + 1], time);
  let head = null;
  if (late < 1)
    for (const [t, x, y] of D.obs6) {
      if (t > year) break;
      head = P([x, y]);
      disc(head, 1.7 * px, `rgba(${NIGHT.dot},${1 - late})`);
    }
  const bad = ease(MISSES, time);
  if (late > 0) {
    const s = ease(SEARCH, time) * (spots.length - 1);
    const a = tried[Math.floor(s)];
    const b = tried[Math.ceil(s)];
    const k = s % 1;
    const far = bad ? bad * Math.min(1, mix(a.miss, b.miss, k) / 0.03) : 0;
    const dot = NIGHT.dot.split(',').map((v, j) => Math.round(mix(+v, +NIGHT.off.split(',')[j], far)));
    if (bad) {
      const glow = ease([SEARCH[1] - 0.6, SEARCH[1] + 0.8], time);
      trace(D.ring, `rgba(${NIGHT.planet},${0.35 * bad})`, 1.2, [3, 5]);
      trace(a.line.map(([x, y], i) => [mix(x, b.line[i][0], k), mix(y, b.line[i][1], k)]), `rgba(${NIGHT.planet},${(0.55 + 0.35 * glow) * bad})`, 1.3 + 1.2 * glow);
    }
    const grow = mix(1, MISS, bad);
    D.obs60.forEach(([t, x, y], i) => {
      if (t > year) return;
      const mx = mix(a.at[i][0], b.at[i][0], k);
      const my = mix(a.at[i][1], b.at[i][1], k);
      head = P([mx + grow * (x - mx), my + grow * (y - my)]);
      disc(head, 1.7 * px, `rgba(${dot},${late})`);
    });
    if (bad) {
      const p = P(orbitPoint(planetAt(mix(real + spots[0][0], real, ease(SEARCH, time))), 0));
      disc(p, 21 * px, `rgba(${NIGHT.planet},${0.2 * bad})`);
      disc(p, 11 * px, `rgba(${NIGHT.planet},${bad})`);
    }
  }
  if (head && ((year > 0 && year < 6) || (year > 6 && year < 60))) disc(head, 4 * px, `rgb(${NIGHT.dot})`);

  ctx.fillStyle = `rgba(${NIGHT.dot},.75)`;
  ctx.font = `500 ${w < 500 ? 14 : 16}px ${getComputedStyle(document.documentElement).getPropertyValue('--font')}`;
  ctx.fillText(`Year ${Math.round(year)}`, 16, h - 18);
}

const parts = [...document.querySelectorAll('[data-cue]')];
function show() {
  for (const part of parts) part.classList.toggle('on', time >= CUES[part.dataset.cue]);
  $('looking').classList.toggle('off', time >= CUES.found);
  draw();
}
function label() {
  const says = playing ? 'Pause' : time >= END ? 'Play again' : 'Play';
  button.dataset.does = says;
  button.setAttribute('aria-label', says);
}
let last = 0;
function tick(now) {
  if (!playing) return;
  // A slow frame or a hidden tab holds the scene back instead of skipping part of it.
  time = Math.min(END, time + Math.min(0.05, (now - last) / 1000));
  last = now;
  // One spot a frame, long before the search needs them, so the picture stays smooth.
  if (time >= SIXTY[0]) tryAll();
  else if (tried.length < spots.length) tryNext();
  show();
  if (time >= END) playing = false;
  if (playing) requestAnimationFrame(tick);
  else label();
}
function play(on) {
  if (on && time >= END) time = 0;
  if (on && !playing) {
    last = performance.now();
    requestAnimationFrame(tick);
  }
  playing = on;
  label();
}
button.addEventListener('click', () => play(!playing));

document.documentElement.classList.add('plays');
fetch('./data.json').then((r) => r.json()).then((data) => {
  D = data;
  D.candidates = D.candidates.map(({ planet: p, truth }) => {
    const body = { m: p.m, a: p.a, e: p.e, w: p.omega * RAD, M: p.M * RAD };
    if (truth) real = (p.omega + p.M) % 360;
    return { body, ring: ringOf(body) };
  });
  D.ring = ringOf(REAL);
  if (calm) {
    // For people who ask for less motion, the finished picture stands still until they press play.
    tryAll();
    time = END;
  }
  show();
  label();
  new ResizeObserver(draw).observe(canvas);
  if (!calm) play(true);
});
