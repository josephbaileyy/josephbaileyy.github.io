// Is there a hidden planet? Same data and orbit maths as long.html.
import { orbitPoint, simulate } from './orbits.js';
import spots from './search.js';
import { $, ease, mix, scene } from '../quick.js';

const canvas = $('sky');
const ctx = canvas.getContext('2d');
const RAD = Math.PI / 180;
const MISS = 20; // how far each prediction misses is drawn this many times larger
const HALF = 13.5; // AU from the star to the edge of the picture
const REAL = { m: 0.002, a: 9.5, e: 0.08, w: 200 * RAD };
const NIGHT = { dot: '223,231,241', star: '245,197,106', planet: '69,201,189', off: '224,134,112' };

// When each part of the scene happens, in seconds.
const SIX = [0.4, 3.4]; // six years of dots
const ASK = 3.6;
const MANY = [3.8, 6.8]; // the 14 planets that fit them
const CLEAR = [13.4, 14.6];
const SIXTY = [10, 14.5]; // years 6 to 60
const TRY = [14.8, 16.4]; // a planet appears, with the places it predicts
const SEARCH = [16.4, 23.4]; // it goes round its orbit until those land on the dots

let D;
let paths;
const rings = document.createElement('canvas');
let sized;
let real; // where the planet really is, in degrees along its orbit
const tried = []; // for each spot of the search: where every dot should be if the planet were there
const planetAt = (deg) => ({ ...REAL, M: deg * RAD - REAL.w });
const ringOf = (b) => Array.from({ length: 121 }, (_, i) => orbitPoint({ ...b, M: (i / 60) * Math.PI }, 0));

function tryNext() {
  const [off, ...orbit] = spots[tried.length];
  const body = [planetAt(real + off)];
  tried.push(simulate(body, orbit, D.obs60.map((o) => o[0]), 0.05));
}

function draw(time) {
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
  const P = ([x, y]) => [w / 2 + (x / HALF) * (size / 2), h / 2 - (y / HALF) * (size / 2)];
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
    points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const font = getComputedStyle(document.documentElement).getPropertyValue('--font');
  const small = w < 500 ? 14 : 16;
  const say = (text, x, y, color, at = 'left', px_ = small) => {
    ctx.font = `600 ${px_}px ${font}`;
    ctx.textAlign = at;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  };
  // A planet nobody has seen: a dashed circle with a question mark.
  const maybe = (p, r, alpha) => {
    disc(p, r, `rgba(8,12,22,${alpha})`);
    ctx.strokeStyle = `rgba(${NIGHT.planet},${alpha})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
    say('?', p[0], p[1] + r * 0.5, `rgba(${NIGHT.planet},${alpha})`, 'center', r * 1.4);
  };

  // The candidates' rings only change with the size of the picture. All 14 together are kept as one picture.
  if (sized !== `${w} ${h}`) {
    sized = `${w} ${h}`;
    rings.width = canvas.width;
    rings.height = canvas.height;
    const pen = rings.getContext('2d');
    pen.scale(ratio, ratio);
    pen.strokeStyle = `rgba(${NIGHT.planet},.2)`;
    paths = D.candidates.map(({ ring }) => {
      const path = new Path2D();
      ring.forEach((p) => path.lineTo(...P(p)));
      pen.stroke(path);
      return path;
    });
  }

  const o = P([0, 0]);
  const halo = ctx.createRadialGradient(...o, 0, ...o, 26 * px);
  halo.addColorStop(0, `rgba(${NIGHT.star},.5)`);
  halo.addColorStop(1, `rgba(${NIGHT.star},0)`);
  disc(o, 26 * px, halo);
  disc(o, 6 * px, `rgb(${NIGHT.star})`);
  say('star', o[0], o[1] + 24 * px, `rgb(${NIGHT.star})`, 'center');

  const many = ease(MANY, time);
  const clear = 1 - ease(CLEAR, time);
  const sixty = time >= SIXTY[0];
  const year = sixty ? 6 + 54 * ease(SIXTY, time) : 6 * ease(SIX, time);
  const upTo = sixty ? [...D.obs6, ...D.obs60.filter(([t]) => t > 6 && t <= year)] : D.obs6.filter(([t]) => t <= year);
  const now = upTo.at(-1) ?? D.obs6[0];
  const head = P([now[1], now[2]]);

  // Before anyone has looked long enough, one hidden planet to wonder about.
  const wonder = ease([0, 0.5], time) * (1 - ease([MANY[0], MANY[0] + 0.8], time));
  if (wonder > 0) {
    const at = P(orbitPoint({ ...REAL, M: -0.7 }, time / 6));
    // The pull we would like to know about, as an arrow from the object towards it.
    const [dx, dy] = [at[0] - head[0], at[1] - head[1]];
    const far = Math.hypot(dx, dy);
    const [ux, uy] = [dx / far, dy / far];
    const tip = [head[0] + ux * (far - 22 * px), head[1] + uy * (far - 22 * px)];
    const barb = (s) => [tip[0] - 9 * ux + s * 6 * uy, tip[1] - 9 * uy - s * 6 * ux];
    trace([[head[0] + ux * 9 * px, head[1] + uy * 9 * px], tip], `rgba(${NIGHT.planet},${wonder})`, 2);
    trace([barb(1), tip, barb(-1)], `rgba(${NIGHT.planet},${wonder})`, 2);
    say('pull?', (head[0] + tip[0]) / 2 - 10 * Math.abs(uy) - 6, (head[1] + tip[1]) / 2 + 20 * Math.abs(ux), `rgba(${NIGHT.planet},${wonder})`, Math.abs(uy) > 0.5 ? 'right' : 'center');
    maybe(at, 14 * px, wonder);
    say('hidden planet?', Math.min(at[0], w - 56), at[1] - 22 * px, `rgba(${NIGHT.planet},${wonder})`, 'center');
  }
  const whole = many === 1;
  if (whole && clear > 0) {
    ctx.globalAlpha = clear;
    ctx.drawImage(rings, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  if (many * clear > 0)
    D.candidates.forEach(({ body }, i) => {
      const alpha = Math.min(1, Math.max(0, many * 5 - (i / 14) * 4)) * clear; // one after another
      if (!alpha) return;
      if (!whole) {
        ctx.strokeStyle = `rgba(${NIGHT.planet},${0.2 * alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke(paths[i]);
      }
      maybe(P(orbitPoint(body, Math.max(0, time - MANY[0]) / 2)), 9 * px, alpha);
    });

  // What a planet in each spot would predict. The sightings themselves never move.
  const shown = ease(TRY, time);
  if (shown) {
    const s = ease(SEARCH, time) * (spots.length - 1);
    const a = tried[Math.floor(s)];
    const b = tried[Math.ceil(s)];
    const k = s % 1;
    D.obs60.forEach(([, x, y], i) => {
      const mx = mix(a[i][0], b[i][0], k);
      const my = mix(a[i][1], b[i][1], k);
      disc(P([x + MISS * shown * (mx - x), y + MISS * shown * (my - y)]), 2.6 * px, `rgba(${NIGHT.off},${shown})`);
    });
    trace(D.ring.map(P), `rgba(${NIGHT.planet},${0.35 * shown})`, 1.2, [3, 5]);
    const p = P(orbitPoint(planetAt(mix(real + spots[0][0], real, ease(SEARCH, time))), 0));
    const found = time >= SEARCH[1];
    disc(p, 18 * px, `rgba(${NIGHT.planet},${0.2 * shown})`);
    disc(p, 10 * px, `rgba(${NIGHT.planet},${shown})`);
    say(found ? 'planet' : 'planet?', p[0], p[1] + 32 * px, `rgba(${NIGHT.planet},${shown})`, 'center');
  }
  for (const [, x, y] of upTo) disc(P([x, y]), 1.6 * px, `rgb(${NIGHT.dot})`);
  if (!shown) {
    disc(head, 5 * px, `rgb(${NIGHT.dot})`);
    if (wonder > 0) {
      const out = Math.hypot(head[0] - o[0], head[1] - o[1]);
      say('object', head[0] + ((head[0] - o[0]) / out) * 32, head[1] + ((head[1] - o[1]) / out) * 20 + 5, `rgba(${NIGHT.dot},${wonder})`, 'center');
    }
  }
  if (shown) {
    disc([20, 21], 4, `rgba(${NIGHT.dot},${shown})`);
    say('seen', 30, 26, `rgba(${NIGHT.dot},${shown})`);
    disc([82, 21], 4, `rgba(${NIGHT.off},${shown})`);
    say('predicted', 92, 26, `rgba(${NIGHT.off},${shown})`);
  }
  ctx.fillStyle = 'rgba(8,12,22,.8)';
  ctx.fillRect(8, h - 34, small * 8.6, 26);
  say(`Year ${Math.round(year)}, simulated`, 14, h - 16, `rgba(${NIGHT.dot},.75)`);
}

fetch('./data.json').then((r) => r.json()).then((data) => {
  D = data;
  D.candidates = D.candidates.map(({ planet: p, truth }) => {
    const body = { m: p.m, a: p.a, e: p.e, w: p.omega * RAD, M: p.M * RAD };
    if (truth) real = (p.omega + p.M) % 360;
    return { body, ring: ringOf(body) };
  });
  D.ring = ringOf(REAL);
  const redraw = scene({
    end: 26,
    cues: { six: 4.6, sixty: 14.8, found: 23.4, moral: 25, next: 25.5 },
    ask: { at: ASK, wait: 6 },
    guess(value) {
      $('answer').textContent = `${value === 'unsure' ? 'Right, you can’t' : 'Can’t'} tell yet. It could be in many places, or not there at all.`;
    },
    draw,
    // One spot a frame, long before the search needs them, so the picture stays smooth.
    prepare(time) {
      if (time >= SIXTY[0]) while (tried.length < spots.length) tryNext();
      else if (tried.length < spots.length) tryNext();
    },
  });
  new ResizeObserver(redraw).observe(canvas);
});
