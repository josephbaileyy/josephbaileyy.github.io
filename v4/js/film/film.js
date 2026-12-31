// "Follow the dot": the short film about Joseph on the homepage. Words, times and the
// agents' code are in content/intro-film.js; the figures and helpers are in drawing.js.
//
// createFilm(context, options) returns { render(seconds), resize(...), duration }. Every
// moment is drawn from its time alone, so the film can start, stop or skip anywhere.
//
// Two clocks: `film` is seconds into the music, and `t`, the one every scene is written in, is
// picture time. `pace` in content/intro-film.js ties them together, so another recording needs
// new pairs there and no new drawing. The words and the cuts between scenes keep film time.
import { accents, code, lastNote, lines, pace } from '../../content/intro-film.js';
import {
  clamp,
  lerp,
  seg,
  io,
  out,
  inn,
  back,
  TAU,
  RAD,
  rng,
  mix,
  rgba,
  circle,
  glow,
  smooth,
  jo,
  sax,
  runner,
  runPose,
  overPose,
  START,
  mixPose,
} from './drawing.js';

// Reads one clock against the other: straight between the pairs, an ordinary pace past the last.
const clock = (from, to) => (at) => {
  const i = pace.findIndex((pair) => pair[from] > at);
  if (i < 0) return pace.at(-1)[to] + at - pace.at(-1)[from];
  const [a, b] = [pace[i - 1] || pace[0], pace[i]];
  return lerp(a[to], b[to], seg(at, a[from], b[from]));
};
const pictureTime = clock(0, 1);
export const filmTime = clock(1, 0);

export const DURATION = filmTime(33);
const INK = '#1b1b1a',
  CREAM = '#f9f8f3',
  BRICK = '#892b20',
  OCEAN = '#2b5d86';
const DOT = '#e0442f';
let FONT = 'Outfit Variable',
  CODE = 'Google Sans Code Variable';

// Scenes are laid out in a frame of W by H, wide or tall, centered on the screen. The
// screen shows more than the frame: L, T, RIGHT and B are its edges, and backgrounds
// reach them.
let c, W, H, wide, L, T, RIGHT, B, K, notes, grain, A, look;
let now = 0; // film time of the moment being drawn

// options: { width, height } of the canvas in its own pixels; notes, rows of
// [start, length, pitch] in milliseconds; typed, to type the greeting (the homepage has already typed it); title
// and lastTitle, { x, y, size, width, weight, letters } of the page's heading in canvas
// pixels, letters being where each one starts; person, the middle of the page's photos; card, to end on Joseph's name and address.
export function createFilm(context, options) {
  c = context;
  notes = options.notes.map(([s, d, p]) => ({
    s: pictureTime(s / 1000),
    e: pictureTime((s + d) / 1000),
    p,
  }));
  // Whole octaves, wide enough for what is played while the keyboard shows
  const played = notes.filter(({ s }) => s > KEYS && s <= LAST + 0.05).map(({ p }) => p);
  LOW = Math.min(48, Math.floor(Math.min(...played, lastNote) / 12) * 12);
  HIGH = Math.max(LOW + 36, Math.ceil(Math.max(...played, lastNote) / 12) * 12);
  NW = ((HIGH - LOW) / 12) * 7 + 1;
  grain = document.createElement('canvas');
  grain.width = grain.height = 256;
  const g = grain.getContext('2d'),
    im = g.createImageData(256, 256),
    r = rng(5);
  for (let i = 0; i < im.data.length; i += 4) {
    const v = r() < 0.5 ? 0 : 255;
    im.data.set([v, v, v, r() * 6], i);
  }
  g.putImageData(im, 0, 0);
  if (options.fonts) [FONT, CODE] = options.fonts;
  function resize(next) {
    look = { ...options, ...look, ...next };
    const { width, height } = look;
    wide = width > height * 1.02;
    [W, H] = wide ? [1920, 1080] : [1080, 1350];
    K = Math.min(width / W, height / H);
    L = (W - width / K) / 2;
    T = (H - height / K) / 2;
    RIGHT = W - L;
    B = H - T;
    A = { x: W / 2, y: wide ? 420 : 560 };
    cellCache = null;
    small = null;
  }
  look = null;
  resize({});
  return { render, resize, edge, duration: DURATION };
}
const cover = (fill) => {
  c.fillStyle = fill;
  c.fillRect(L - 1, T - 1, RIGHT - L + 2, B - T + 2);
};
const hits = (a, b) => [
  ...new Set(notes.filter((n) => n.s >= a && n.s < b).map((n) => Math.round(n.s * 20) / 20)),
];

// ---- words ----
// Each line comes in word by word, on the bottom left.
function words(t, [from, to, text], { color = INK, size, x, y, anchor = 'bottom', maxW } = {}) {
  if (t < from || t > to + 0.35) return;
  size ||= wide ? 76 : 80;
  x ??= wide ? 130 : 76;
  maxW ||= W - x * 2;
  c.font = `600 ${size}px ${FONT}`;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  const list = Object.keys(accents)
      .reduce((all, a) => all.replaceAll(a, a.replaceAll(' ', '_')), text)
      .split(' '),
    space = c.measureText(' ').width,
    rows = [[]];
  let run = 0;
  list.forEach((w) => {
    const word = w.replace(/_/g, ' '),
      k = c.measureText(word).width;
    if (run + k > maxW) {
      rows.push([]);
      run = 0;
    }
    rows.at(-1).push({ word, x: run, k });
    run += k + space;
  });
  const lead = size * 1.14;
  y ??= H - (wide ? 92 : 96);
  const top = anchor === 'bottom' ? y - (rows.length - 1) * lead : y;
  const gone = inn(seg(t, to, to + 0.3));
  let n = 0;
  rows.forEach((row, i) =>
    row.forEach((w) => {
      const k = out(seg(t, from + n * 0.085, from + n * 0.085 + 0.42));
      n++;
      c.globalAlpha = k * (1 - gone);
      c.fillStyle = accents[w.word.replace(/[.,]/g, '')] || color;
      c.fillText(w.word, x + w.x, top + i * lead + (1 - k) * size * 0.35 - gone * 14);
    }),
  );
  c.globalAlpha = 1;
}
function dot(x, y, r = 13, a = 1, halo = 0, warm = 1) {
  // warm: from the page's brick to the film's red
  if (halo) glow(c, x, y, r * 6, DOT, halo);
  c.globalAlpha = a;
  circle(c, x, y, r, warm < 1 ? mix(BRICK, DOT, warm) : DOT);
  c.globalAlpha = 1;
}
// From 0 to 1 at an even speed, picking up over the first part a and slowing over the last b.
const run = (k, a = 0.2, b = 0.2) => {
  const v = 1 / (1 - a / 2 - b / 2);
  if (k < a) return (v * k * k) / (2 * a);
  if (k > 1 - b) return 1 - (v * (1 - k) ** 2) / (2 * b);
  return v * (k - a / 2);
};
// Opens the next world out of the dot.
function iris(t, a, b, at, draw) {
  const k = seg(t, a, b);
  if (k <= 0) return;
  if (k >= 1) return draw();
  c.save();
  c.beginPath();
  c.arc(at[0], at[1], 12 + io(k) * Math.hypot(RIGHT - L, B - T) * 1.02, 0, TAU);
  c.clip();
  draw();
  c.restore();
}

// ---- 1. Hi ----
const HI = (last) => {
  const page = (last && look.lastTitle) || look.title;
  const at = page
    ? {
        x: L + page.x / K,
        y: T + page.y / K,
        size: page.size / K,
        width: page.width / K,
        weight: page.weight,
        letters: page.letters?.map((x) => L + x / K),
      }
    : wide
      ? { x: 130, y: 400, size: 158 }
      : { x: 76, y: 232, size: 132 };
  at.sub = page ? Math.max(at.size * 0.42, wide ? 40 : 54) : 62;
  // Joseph stands where the photos were, or below the words on a phone.
  at.jo = wide
    ? [
        look.person ? clamp(Math.max(L + look.person / K, at.x + 1010), W * 0.62, W * 0.84) : 1540,
        575,
        1.22,
      ]
    : page
      ? [600, B - 440, 1.35]
      : [560, 930, 1.22];
  return at;
};
const text = (last) => (last && look.card ? 'Joseph Bailey' : 'Hi, I’m Joseph');
// The heading, spaced to land exactly on the page's own.
function setTitle(at, last) {
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.letterSpacing = '0px';
  c.font = `${at.weight || 600} ${at.size}px ${FONT}`;
  if (at.width) {
    const whole = text(last) + '.';
    c.letterSpacing = `${(at.width - c.measureText(whole).width) / whole.length}px`;
  }
}
// Writes the first n letters of it, each where the page has it.
function writeTitle(at, last, n = 99, drop = 0) {
  const all = text(last).slice(0, n),
    first = last && look.card ? 0 : 8; // from here on it is the name, in brick
  setTitle(at, last);
  const put = (part, x, color) => {
    c.fillStyle = color;
    c.fillText(part, x, at.y + drop);
  };
  if (at.letters?.length > all.length) {
    c.letterSpacing = '0px';
    [...all].forEach((letter, i) => put(letter, at.letters[i], i < first ? INK : BRICK));
  } else {
    if (first) put(all.slice(0, first), at.x, INK);
    put(all.slice(first), at.x + (first ? c.measureText('Hi, I’m ').width : 0), BRICK);
  }
}
// The dot at rest is the period itself, so it sits exactly where the font puts it.
function titleDot(last) {
  const at = HI(last),
    before = text(last);
  setTitle(at, last);
  const x = at.letters?.[before.length] ?? at.x + c.measureText(before).width,
    m = c.measureText('.');
  c.letterSpacing = '0px';
  const { size } = at,
    {
      actualBoundingBoxLeft: left = -0.03 * size,
      actualBoundingBoxRight: right = 0.21 * size,
      actualBoundingBoxAscent: up = 0.16 * size,
      actualBoundingBoxDescent: down = 0.01 * size,
    } = m;
  return [x + (right - left) / 2, at.y - (up - down) / 2, (up + down) / 2, x, at];
}
function period(last, warm) {
  const [, , , x, at] = titleDot(last);
  setTitle(at, last);
  c.letterSpacing = '0px';
  c.fillStyle = mix(BRICK, DOT, warm);
  c.fillText('.', x, at.y);
}
// Sandstone arches and a palm, very quiet. k brings them up from below.
function quad(x, y, s, k) {
  c.save();
  c.translate(x, y + (1 - k) * (B - y + 330 * s));
  c.scale(s, s);
  const [wall, roof, gap] = ['#eee4cf', '#d9a48c', '#e3d5b8'],
    far = Math.max(560, (RIGHT - x) / s + 40),
    more = Math.ceil(far / 216);
  c.fillStyle = wall;
  c.fillRect(-560, -250, 560 + far, 2400);
  c.fillStyle = roof;
  c.beginPath();
  c.moveTo(-590, -250);
  c.lineTo(-550, -318);
  c.lineTo(far - 10, -318);
  c.lineTo(far + 30, -250);
  c.fill();
  c.fillStyle = gap;
  for (let i = -2; i <= more; i++) {
    c.beginPath();
    c.moveTo(i * 216 - 78, 2100);
    c.lineTo(i * 216 - 78, -60);
    c.arc(i * 216, -60, 78, Math.PI, 0);
    c.lineTo(i * 216 + 78, 2100);
    c.fill();
  }
  c.restore();
}
function palm(x, y, s, sway, k) {
  // grows a little as it rises
  if (k < 0.01) return;
  c.save();
  c.translate(x, y + (1 - k) * 420);
  c.scale(s, s);
  c.strokeStyle = '#cdb893';
  c.lineWidth = 17;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 1100);
  c.quadraticCurveTo(-14, 400, 0, 0);
  c.stroke();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.44 + sway * 0.03 * (i % 2 ? 1 : -1),
      len = (150 + (i % 3) * 14) * lerp(0.35, 1, clamp(k));
    c.fillStyle = i % 2 ? '#a9bb95' : '#bccaa9';
    c.beginPath();
    c.moveTo(0, 0);
    const e = [Math.cos(a) * len, Math.sin(a) * len + 62 * Math.abs(Math.cos(a))];
    c.quadraticCurveTo(e[0] * 0.5 - Math.sin(a) * -16, e[1] * 0.5 - 62, e[0], e[1]);
    c.quadraticCurveTo(e[0] * 0.5, e[1] * 0.5 - 18, 0, 0);
    c.fill();
  }
  c.restore();
}
function campus(t, k, at) {
  const [x, y] = at.jo;
  if (wide) {
    palm(Math.min(RIGHT - 110, x + 300), 215, 1, Math.sin(t), k(0.25));
    quad(x + 120, 560, 0.78, k(0));
  } else {
    palm(950, y - 320, 0.95, Math.sin(t), k(0.25));
    quad(560, y + 30, 0.92, k(0));
  }
}
function paper(tint = CREAM) {
  cover(tint);
  const w = RIGHT - L;
  const g = c.createRadialGradient(L + w * 0.85, T, 0, L + w * 0.85, T, w * 0.7);
  g.addColorStop(0, 'rgba(210,228,240,.75)');
  g.addColorStop(1, 'rgba(210,228,240,0)');
  cover(g);
  const k = c.createRadialGradient(L, T, 0, L, T, w * 0.5);
  k.addColorStop(0, 'rgba(222,236,208,.75)');
  k.addColorStop(1, 'rgba(222,236,208,0)');
  cover(k);
}
// The greeting arm. It comes up from the side, elbow first. The elbow then stays put while
// the forearm swings and the hand trails a little behind it.
const DOWN = { u: 7, f: 3, h: 3, curl: 0.5 };
const blend = (a, b, k) => ({
  u: lerp(a.u, b.u, k),
  f: lerp(a.f, b.f, k),
  h: lerp(a.h, b.h, k),
  curl: lerp(a.curl, b.curl, k),
});
function wave(t, from, to) {
  const raise = io(seg(t, from, from + 0.5)),
    lift = io(seg(t, from + 0.06, from + 0.62)),
    q = t - from - 0.42;
  const size = seg(q, 0, 0.3) * (1 - 0.75 * seg(t, to - 0.7, to)),
    a = q * 9.2;
  return {
    u: lerp(DOWN.u, 40, raise) + 1.5 * size * Math.sin(a - 0.3),
    f: lerp(DOWN.f, 163, lift) + 15 * size * Math.sin(a),
    h: lerp(DOWN.h, 166, lift) + 25 * size * Math.sin(a - 0.75),
    curl: lerp(0.5, 0.02, lift),
  };
}
const HOLD = { u: 27, f: 116, h: 92, curl: 0.12 };
const DROP = 4.75,
  CATCH = 5.54,
  TOSS = 5.72,
  OPEN = 6.12;
const palmAt = () => {
  // the middle of the open hand, where the dot comes to rest
  const [x, y, s] = HI().jo,
    hx = -138 - Math.sin(HOLD.u * RAD) * 158 - Math.sin(HOLD.f * RAD) * 146 - 24,
    hy = 62 + Math.cos(HOLD.u * RAD) * 158 + Math.cos(HOLD.f * RAD) * 146;
  return [x + hx * s, y + (hy - 22) * s - 13];
};
function hiDot(t) {
  const [x, y, r] = titleDot(),
    land = palmAt();
  if (t < DROP) {
    if (!look.typed) return [x, y, r];
    const k = seg(t, 2.3, 2.55);
    return [x, y - 40 * Math.sin(Math.PI * k) * (1 - k), r * back(seg(t, 2.28, 2.5))];
  }
  if (t < CATCH) {
    const k = run(seg(t, DROP, CATCH), 0.3, 0);
    return [
      lerp(x, land[0], k),
      lerp(y, land[1], k) - 4 * k * (1 - k) * (wide ? 170 : 90),
      lerp(r, 15, k),
    ];
  }
  if (t < TOSS) {
    const k = seg(t, CATCH, TOSS);
    return [land[0], land[1] + 16 * Math.sin(Math.PI * k), 15];
  }
  // up to the top of the throw, where it hangs and the next world takes over
  const k = seg(t, TOSS, TOSS + 0.62);
  return [land[0] - 20 * k, land[1] - 4 * k * (1 - k * 0.5) * 95, 15];
}
const facing = (d, [x, y, s]) => [
  clamp((d[0] - x) / 420, -1, 1),
  clamp((d[1] - (y - 140 * s)) / 260, -1, 1),
];
const KEYS_AT = [0.14, 0.27, 0.4, 0.66, 1.0, 1.09, 1.19, 1.4, 1.74, 1.83, 1.92, 2.01, 2.1, 2.2];
function sceneHi(t) {
  const at = HI(),
    d = hiDot(t);
  paper();
  campus(t, (wait) => back(seg(t, 0.3 + wait, 1.05 + wait), 0.9), at);
  // Joseph: up from below, a wave, then an open hand for the dot
  const up = back(seg(t, 0.75, 1.45), 1.1),
    [x, y, s] = at.jo,
    follow = seg(t, 4.6, 4.9),
    lower = io(seg(t, 3.95, 4.5)),
    reach = io(seg(t, 4.55, 5.25));
  let hand = blend(wave(t, 1.25, 4.05), DOWN, lower);
  if (reach > 0) hand = blend(hand, HOLD, reach);
  if (t > CATCH) {
    const dip = Math.sin(Math.PI * seg(t, CATCH, TOSS + 0.12));
    hand.u -= 3 * dip;
    hand.f -= 5 * dip;
  }
  const [lx, ly] = facing(d, at.jo),
    nod = seg(t, 1.6, 2) * (1 - lower);
  c.save();
  c.translate(x, y + (1 - up) * (B - y + 360 * s) + Math.sin(t * 2.1) * 3);
  c.scale(s, s);
  jo(c, {
    shirt: BRICK,
    look: [lx * follow, ly * follow],
    blink: Math.max(0, 1 - Math.abs(t - 3.05) / 0.09, 1 - Math.abs(t - 4.5) / 0.08),
    smile: lerp(1, 0.8, follow),
    brow: follow * (1 - seg(t, 5.6, 6)),
    tilt: -0.045 * nod - 0.05 * follow,
    left: hand,
    right: DOWN,
  });
  c.restore();
  // The greeting: typed on the opening notes, or already there
  const full = text(),
    n = look.typed ? KEYS_AT.filter((k) => k <= t).length : full.length;
  writeTitle(at, false, n);
  if (n < full.length) {
    c.fillStyle = DOT;
    c.fillRect(
      at.x + c.measureText(full.slice(0, n)).width + 10,
      at.y - at.size * 0.7,
      6,
      at.size * 0.78,
    );
  }
  c.letterSpacing = '0px';
  words(now, [lines.study[0], 99, lines.study[2]], {
    size: at.sub,
    x: at.x + 4,
    y: at.y + at.size * 0.42 + at.sub * 0.9,
    anchor: 'top',
    maxW: wide ? Math.min(at.sub * 14.6, x - 420 * s - at.x) : RIGHT - at.x - 60,
  });
  if (!look.typed && t < DROP) period(false, seg(t, 0.3, 0.8));
  else if (t > 2.28 && t < OPEN) dot(d[0], d[1], d[2]);
}

// ---- 2. The neutrino ----
const HIT = 8.7;
const night = () => {
  const g = c.createRadialGradient(A.x, A.y, 60, A.x, A.y, Math.max(RIGHT - L, B - T) * 0.72);
  g.addColorStop(0, '#163a58');
  g.addColorStop(0.5, '#0e2338');
  g.addColorStop(1, '#081320');
  cover(g);
};
let streaks;
function stream(t, amount) {
  streaks ||= (() => {
    const r = rng(11);
    return Array.from({ length: 190 }, () => ({
      y: r(),
      x: r(),
      v: 0.55 + r() * 0.9,
      l: 0.4 + r(),
      a: 0.15 + r() * 0.5,
    }));
  })();
  const span = (RIGHT - L) * 1.4,
    go = 1500 * (wide ? 1 : 0.75);
  c.lineCap = 'round';
  streaks.forEach((s) => {
    const x = ((s.x * span + t * go * s.v) % span) + L - (RIGHT - L) * 0.2,
      y = T + s.y * (B - T),
      len = 46 + 90 * s.l * s.v;
    const g = c.createLinearGradient(x - len, 0, x, 0);
    g.addColorStop(0, 'rgba(190,222,245,0)');
    g.addColorStop(
      1,
      `rgba(200,228,248,${s.a * amount * (y > H - (wide ? 190 : 270) && y < H - 30 ? 0.4 : 1)})`,
    );
    c.strokeStyle = g;
    c.lineWidth = 1.6 + s.v * 1.5;
    c.beginPath();
    c.moveTo(x - len, y);
    c.lineTo(x, y);
    c.stroke();
  });
}
function earth(x, y, r) {
  glow(c, x, y, r * 1.5, '#4d92c4', 0.5);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.clip();
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r);
  g.addColorStop(0, '#4f98c9');
  g.addColorStop(1, '#1d4f79');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.translate(x, y);
  c.scale(r / 100, r / 100);
  c.fillStyle = '#7fae84';
  // the Americas, loosely
  c.fill(
    new Path2D(
      'M-70 -62 C-50 -84 -10 -88 10 -74 C24 -66 10 -52 2 -50 C10 -40 -6 -32 -10 -22 C-14 -10 -26 -14 -28 -6 C-24 2 -12 0 -8 8 C-20 8 -34 2 -40 -10 C-50 -22 -58 -30 -62 -42 Z',
    ),
  );
  c.fill(
    new Path2D(
      'M-8 8 C8 2 30 14 36 28 C34 44 20 54 12 72 C8 86 0 92 -2 80 C-6 60 -14 44 -18 30 C-20 18 -14 12 -8 8 Z',
    ),
  );
  c.fill(
    new Path2D(
      'M22 -92 C36 -92 44 -80 36 -72 C26 -70 18 -80 22 -92 Z M78 -40 C96 -44 110 -20 100 10 C90 24 76 10 74 -6 C66 -16 68 -34 78 -40 Z',
    ),
  );
  c.fillStyle = 'rgba(6,20,40,.34)';
  c.beginPath();
  c.rect(-110, -110, 220, 220);
  c.arc(-26, -26, 104, 0, TAU, true);
  c.fill('evenodd');
  c.restore();
}
const nucleons = (() => {
  const r = rng(4),
    a = [];
  for (let i = 0; i < 12; i++) {
    const q = i * 2.4,
      d = i < 1 ? 0 : i < 5 ? 25 : 43;
    a.push([Math.cos(q) * d, Math.sin(q) * d * 0.95, i % 2, r()]);
  }
  return a.reverse();
})();
function nucleus(x, y, s, t, a, kick) {
  c.save();
  c.translate(x, y);
  c.globalAlpha = a;
  [0.35, 1.4, 2.45].forEach((q, i) => {
    c.save();
    c.rotate(q);
    c.strokeStyle = 'rgba(170,208,236,.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, 190 * s, 66 * s, 0, 0, TAU);
    c.stroke();
    const e = t * 3.2 + i * 2.1;
    circle(c, Math.cos(e) * 190 * s, Math.sin(e) * 66 * s, 6.5 * s, '#bfe0f5');
    c.restore();
  });
  glow(c, 0, 0, 120 * s, '#f2c98a', 0.32 * a);
  c.globalAlpha = a;
  nucleons.forEach(([nx, ny, kind, r]) => {
    const j = kick * 16,
      px = nx * s * (1 + kick * 0.5) + Math.sin(t * 60 + r * 9) * j,
      py = ny * s * (1 + kick * 0.5) + Math.cos(t * 53 + r * 7) * j,
      R = 21 * s;
    const g = c.createRadialGradient(px - R * 0.35, py - R * 0.4, 1, px, py, R);
    const [p, q] = kind ? ['#ffd28a', '#c98a35'] : ['#cfe6f6', '#5f93b8'];
    g.addColorStop(0, p);
    g.addColorStop(1, q);
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py, R, 0, TAU);
    c.fill();
  });
  c.restore();
  c.globalAlpha = 1;
}
// Where the particles go after the hit, and the detector cells they light.
const G = () => (wide ? 40 : 38);
const TRACKS = () => {
  const k = wide ? 1 : 0.72;
  return [
    { a: 17, l: 1010 * k, v: 1250, col: DOT, w: 5, dot: true },
    { a: -38, l: 430 * k, v: 620, col: '#ffc766', w: 8 },
    { a: -14, l: 620 * k, v: 900, col: '#5fd0bd', w: 5 },
    { a: 62, l: 270 * k, v: 420, col: '#ffc766', w: 8 },
    { a: -96, l: 240 * k, v: 420, col: '#8fc4ee', w: 5 },
  ];
};
const hitAt = () => (wide ? [640, 400] : [330, 520]);
let cellCache;
function cells() {
  if (cellCache) return cellCache;
  const g = G(),
    [hx, hy] = hitAt(),
    seen = new Map(),
    r = rng(21);
  TRACKS().forEach((P) => {
    for (let d = 0; d < P.l; d += 6) {
      const x = hx + Math.cos(P.a * RAD) * d,
        y = hy + Math.sin(P.a * RAD) * d,
        i = Math.round((x - hx) / g),
        j = Math.round((y - hy) / g),
        id = i + ',' + j;
      if (!seen.has(id) && x < W - 40)
        seen.set(id, { x: hx + i * g, y: hy + j * g, t: HIT + 0.12 + d / P.v, col: P.col, r: r() });
    }
  });
  const list = [...seen.values()];
  // Their places in the bar chart: a rise and a long tail.
  const shape = [2, 5, 8, 10, 9, 8, 6, 5, 4, 3, 2, 1],
    total = shape.reduce((a, b) => a + b),
    bins = shape.map((v) => Math.floor((v * list.length) / total));
  for (let i = 0; bins.reduce((a, b) => a + b) < list.length; i++)
    bins[[3, 4, 2, 5, 6, 7, 1, 8][i % 8]]++;
  const spots = [];
  bins.forEach((n, i) => {
    for (let k = 0; k < n; k++) spots.push([i, k]);
  });
  spots.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const order = [...list].sort((a, b) => b.y - a.y || a.r - b.r);
  order.forEach((q, n) => {
    [q.bi, q.bk] = spots[n];
    q.n = n;
  });
  return (cellCache = { list: order, bins });
}
const HX = () => ({ g: G(), x0: A.x - (12 * G()) / 2, y0: wide ? 660 : 850 }); // the chart, full size
const NB = 12;
function chartAxis(k, h) {
  c.strokeStyle = `rgba(220,236,248,${0.7 * k})`;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(h.x0 - 16, h.y0);
  c.lineTo(h.x0 - 16 + (NB * h.g + 32) * k, h.y0);
  c.stroke();
}
function muon(t) {
  const [hx, hy] = hitAt(),
    P = TRACKS()[0],
    d = P.l * run(seg(t, HIT + 0.08, HIT + 0.08 + (1.45 * P.l) / P.v), 0.12, 0.5);
  const p = [hx + Math.cos(P.a * RAD) * d, hy + Math.sin(P.a * RAD) * d];
  const h = HX(),
    k = io(seg(t, 10.7, 11.9));
  const to = [A.x, h.y0 - (Math.max(...cells().bins) + 1.3) * h.g]; // over the top of the chart
  return [lerp(p[0], to[0], k), lerp(p[1], to[1], k) - Math.sin(Math.PI * k) * 150];
}
function sceneNeutrino(t) {
  night();
  const [hx, hy] = hitAt(),
    stop = seg(t, HIT, HIT + 0.35),
    before = t < HIT;
  const tt = Math.min(t, HIT) + 0.12 * out(seg(t, HIT, HIT + 0.8)) + Math.max(0, t - HIT) * 0.05;
  stream(tt, lerp(1, 0.3, stop) * (1 - 0.8 * seg(t, 10.4, 11.2)));
  const settle = io(seg(t, 6.2, 7.0)),
    from = hiDot(t),
    short = wide ? 42 : 34, // the last stretch, as the nucleus arrives
    dx = lerp(from[0], hx - short, settle) + short * seg(t, HIT - 0.15, HIT) ** 2,
    dy = lerp(from[1], hy, settle);
  if (t < 8.5) {
    const k = seg(t, 6.35, 8.25);
    earth(lerp(RIGHT + 520, L - 560, k), hy + (wide ? 30 : -20), wide ? 330 : 300);
    if (k > 0 && k < 1) stream(tt, 0.85);
  }
  const na = 1 - seg(t, 9.5, 10.1),
    ns = wide ? 1.35 : 1.15,
    nx = hx + 40 + (before ? (HIT - t) * 1700 : 0) + 26 * out(seg(t, HIT, 9.2));
  if (t > 7.6 && na > 0)
    nucleus(
      nx,
      hy,
      ns * (1 + 0.1 * seg(t, HIT, 9)),
      t,
      na,
      Math.max(0, 1 - Math.abs(t - HIT - 0.05) / 0.3) * (before ? 0 : 1),
    );
  if (before) {
    const g = c.createLinearGradient(dx - 300, 0, dx, 0);
    g.addColorStop(0, rgba(DOT, 0));
    g.addColorStop(1, rgba(DOT, 0.85));
    c.strokeStyle = g;
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.globalAlpha = settle;
    c.beginPath();
    c.moveTo(dx - 300, dy);
    c.lineTo(dx, dy);
    c.stroke();
    c.globalAlpha = 1;
    dot(dx, dy, 15, 1, 0.5);
    return;
  }
  // detector cells, then the chart they fall into
  const h = HX(),
    { list } = cells(),
    g = h.g;
  const gridA = seg(t, HIT + 0.05, 9.2) * (1 - seg(t, 10.5, 11));
  if (gridA > 0) {
    c.strokeStyle = `rgba(150,196,228,${0.13 * gridA})`;
    c.lineWidth = 1.5;
    c.beginPath();
    const x1 = (((hx - g / 2) % g) + g) % g,
      y1 = (((hy - g / 2) % g) + g) % g;
    for (let x = x1 + Math.floor(L / g) * g; x < RIGHT; x += g) {
      c.moveTo(x, T);
      c.lineTo(x, B);
    }
    for (let y = y1 + Math.floor(T / g) * g; y < B; y += g) {
      c.moveTo(L, y);
      c.lineTo(RIGHT, y);
    }
    c.stroke();
  }
  chartAxis(io(seg(t, 10.7, 11.3)), h);
  list.forEach((q) => drawCell(q, t, h));
  const fade = 1 - seg(t, 10.1, 10.7);
  c.lineCap = 'round';
  TRACKS().forEach((P) => {
    const d = Math.min(P.l, (t - HIT) * P.v),
      a = P.a * RAD;
    if (fade <= 0) return;
    c.strokeStyle = rgba(P.col, fade);
    c.lineWidth = P.w;
    c.beginPath();
    c.moveTo(hx, hy);
    c.lineTo(hx + Math.cos(a) * d, hy + Math.sin(a) * d);
    c.stroke();
  });
  const f = 1 - seg(t, HIT, HIT + 0.45);
  if (f > 0) {
    glow(c, hx, hy, 620 * out(1 - f * 0.7), '#fff1d6', f);
  }
  const ring = seg(t, HIT, HIT + 0.9);
  if (ring < 1) {
    c.strokeStyle = `rgba(255,232,200,${0.7 * (1 - ring)})`;
    c.lineWidth = 5 * (1 - ring) + 1;
    c.beginPath();
    c.arc(hx, hy, 40 + 520 * out(ring), 0, TAU);
    c.stroke();
  }
  const m = muon(t);
  dot(m[0], m[1], 15, 1, 0.5);
}
function drawCell(q, t, h, always) {
  const lit = always ? 1 : seg(t, q.t, q.t + 0.12);
  if (lit <= 0) return;
  const s0 = 10.65 + q.n * 0.0135,
    k = always ? 1 : seg(t, s0, s0 + 0.62),
    e = k < 1 ? io(k) : 1,
    g = h.g;
  const x = lerp(q.x, h.x0 + (q.bi + 0.5) * g, e),
    y = lerp(q.y, h.y0 - (q.bk + 0.5) * g, k ** 2 * (3 - 2 * k)) - Math.sin(Math.PI * k) * 60 * q.r,
    s = (g - 5) * back(lit);
  c.fillStyle = q.col;
  c.globalAlpha = 0.92;
  c.beginPath();
  c.roundRect(x - s / 2, y - s / 2, s, s, g * 0.14);
  c.fill();
  c.globalAlpha = 1;
}

// ---- 3. The agents ----
const D0 = 12.3;
const TEAMS = ['#5fd0bd', '#7db3e8', '#e7a35f', '#c3b7fb', '#5fd0bd', '#f08aa0'];
const layout = () => {
  const s = wide ? 0.62 : 0.66,
    C = wide ? [A.x, 512] : [A.x, 590];
  const cards = wide
    ? [
        [-655, -240],
        [-655, 45],
        [0, -372],
        [655, -240],
        [655, 45],
      ]
    : [
        [-262, -380],
        [262, -380],
        [-262, 340],
        [262, 340],
      ];
  return { s, C, cards, cw: wide ? 480 : 480, ch: wide ? 232 : 246 };
};
let small;
function agents(t) {
  night();
  const Q = layout(),
    [cx, cy] = Q.C,
    k = io(seg(t, D0, D0 + 0.7)),
    up = (i) => back(seg(t, D0 + 0.35 + i * 0.16, D0 + 0.95 + i * 0.16), 1.2);
  const dots = (small ||= (() => {
    const r = rng(8),
      a = [];
    const n = wide ? 22 : 16;
    for (let i = 0; i < n; i++) {
      const q = (i / n) * TAU + r() * 0.2,
        d = 0.72 + r() * 0.5;
      a.push({
        x: Math.cos(q) * (wide ? 470 : 380) * d,
        y: Math.sin(q) * (wide ? 330 : 330) * d,
        r: 6 + r() * 9,
        col: TEAMS[Math.floor(r() * 6)],
        p: r() * 9,
      });
    }
    return a;
  })());
  const beats = hits(D0 + 0.6, 30),
    P = Q.cards.map((q) => [cx + q[0], cy + q[1]]);
  c.lineWidth = 2;
  const nodeAt = (d) => [
    cx + d.x + Math.sin(t * 0.8 + d.p) * 7,
    cy + d.y + Math.cos(t * 0.7 + d.p) * 7,
  ];
  dots.forEach((d, i) => {
    const e = nodeAt(d),
      q = seg(t, D0 + 0.3 + i * 0.03, D0 + 0.8 + i * 0.03),
      n = nodeAt(dots[(i * 7 + 3) % dots.length]),
      z = P[i % P.length];
    [[n[0], n[1]], [cx, cy], z].forEach((to, m) => {
      c.strokeStyle = `rgba(150,200,235,${[0.1, 0.16, 0.14][m] * q})`;
      c.beginPath();
      c.moveTo(e[0], e[1]);
      c.quadraticCurveTo(
        (e[0] + to[0]) / 2 + (to[1] - e[1]) * 0.12,
        (e[1] + to[1]) / 2 - (to[0] - e[0]) * 0.12,
        to[0],
        to[1],
      );
      c.stroke();
    });
  });
  dots.forEach((d, i) => {
    const e = nodeAt(d),
      q = back(seg(t, D0 + 0.3 + i * 0.03, D0 + 0.8 + i * 0.03));
    glow(c, e[0], e[1], d.r * 4, d.col, 0.4 * clamp(q));
    circle(c, e[0], e[1], d.r * q, d.col);
  });
  // a card per agent, writing real lines from the analysis code
  P.forEach((p, i) => {
    const q = up(i);
    if (q <= 0) return;
    card(p, Q, i, t, q);
  });
  // light travels to the middle on the notes, and the chart gains a block
  const h = { g: G() * lerp(1, Q.s, k), x0: 0, y0: 0 };
  const full = HX(),
    cy2 = cy + (wide ? 150 : 190);
  h.x0 = lerp(full.x0, cx - (NB * G() * Q.s) / 2, k);
  h.y0 = lerp(full.y0, cy2, k);
  const pad = 34,
    bw = NB * h.g + pad * 2,
    bh = 14 * h.g;
  c.globalAlpha = k;
  c.fillStyle = '#0c1d2f';
  c.strokeStyle = 'rgba(150,200,235,.45)';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(h.x0 - pad, h.y0 - bh + 24, bw, bh, 16);
  c.fill();
  c.stroke();
  c.globalAlpha = 1;
  chartAxis(1, h);
  cells().list.forEach((q) => drawCell(q, t, h, true));
  beats.forEach((b, i) => {
    const j = (i * 2) % P.length,
      q = seg(t, b - 0.35, b + 0.25);
    if (q <= 0 || q >= 1) return;
    const a = P[j],
      e = io(q),
      to = [cx, cy + 20];
    for (let m = 0; m < 9; m++) {
      const f = clamp(e - m * 0.022);
      circle(
        c,
        lerp(a[0], to[0], f),
        lerp(a[1], to[1], f) - Math.sin(Math.PI * f) * 46,
        8 * (1 - m / 10),
        rgba('#ffffff', 0.9 * (1 - m / 9)),
      );
    }
  });
}
function card([x, y], Q, i, t, q) {
  const w = Q.cw,
    h = Q.ch,
    col = TEAMS[i];
  c.save();
  c.translate(x, y + (1 - clamp(q)) * 60);
  c.scale(lerp(0.7, 1, q), lerp(0.7, 1, q));
  c.globalAlpha = clamp(q * 1.4);
  glow(c, 0, 0, w * 0.62, col, 0.16);
  c.globalAlpha = clamp(q * 1.4);
  c.fillStyle = '#0b1826';
  c.strokeStyle = rgba(col, 0.75);
  c.lineWidth = 2.5;
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 16);
  c.fill();
  c.stroke();
  c.clip();
  const pulse = 0.5 + 0.5 * Math.sin(t * 5 + i);
  glow(c, -w / 2 + 34, -h / 2 + 32, 34, col, 0.6 * pulse);
  circle(c, -w / 2 + 34, -h / 2 + 32, 10, col);
  c.strokeStyle = 'rgba(160,200,230,.18)';
  c.beginPath();
  c.moveTo(-w / 2, -h / 2 + 60);
  c.lineTo(w / 2, -h / 2 + 60);
  c.stroke();
  const S = 21,
    lh = 31,
    rows = Math.floor((h - 76) / lh),
    lines = code[i % code.length],
    start = D0 + 0.55 + i * 0.13,
    chars = Math.max(0, (t - start) * 74);
  c.font = `500 ${S}px ${CODE}`;
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  let left = chars,
    shown = [];
  for (const l of lines) {
    if (left <= 0) break;
    shown.push(l.slice(0, Math.floor(left)));
    left -= l.length + 3;
  }
  const from = Math.max(0, shown.length - rows);
  shown.slice(from).forEach((l, n) => {
    const yy = -h / 2 + 92 + n * lh;
    let xx = -w / 2 + 24;
    l.split(/(\b(?:def|return|import|for|in|if|np|self)\b|"[^"]*"|#.*$|\b\d[\d.e-]*\b)/).forEach(
      (s) => {
        if (!s) return;
        c.fillStyle = /^(def|return|import|for|in|if)$/.test(s)
          ? col
          : /^["#]/.test(s)
            ? '#8fa9bd'
            : /^\d/.test(s)
              ? '#ffc766'
              : '#dbe8f2';
        c.fillText(s, xx, yy);
        xx += c.measureText(s).width;
      },
    );
    if (n === Math.min(rows, shown.length) - 1) {
      c.fillStyle = col;
      c.fillRect(xx + 3, yy - S + 4, 10, S);
    }
  });
  c.restore();
  c.globalAlpha = 1;
}
const agentDot = (t) => {
  const Q = layout(),
    k = io(seg(t, D0, D0 + 0.7)),
    a = muon(D0),
    to = [Q.C[0], Q.C[1] + (wide ? 150 : 190) - (Math.max(...cells().bins) + 1.3) * G() * Q.s];
  return [lerp(a[0], to[0], k), lerp(a[1], to[1], k) + Math.sin((t - D0) * 3) * 4 * k];
};

// ---- 4. The check ----
const E0 = 16.55;
const SHEET = () =>
  wide ? { x: 690, y: 385, w: 1060, h: 600 } : { x: 540, y: 325, w: 940, h: 580 };
const BAR = 66,
  LINE = -72; // how tall a bar is, and where the true value runs
const VALUES = [0.3, -0.5, 1.5, 0.2, -1.35, -0.1, 0.6, 1.42, -0.3, -1.5, 0.45, 0.1];
const missed = VALUES.map((v, i) => (Math.abs(v) > 1 ? i : -1)).filter((i) => i >= 0);
const MARK = [17.3, 17.66, 18.02, 18.38],
  RING = 0.23,
  WRITE = 18.96,
  WROTE = 20.5;
const barX = (s, i) => -s.w / 2 + 100 + ((s.w - 200) * i) / 11;
const ring = (s, n, k) => {
  const i = missed[n],
    a = -1.9 + k * TAU,
    R = 1 + 0.05 * k;
  return [barX(s, i) + Math.cos(a) * 42 * R, LINE + VALUES[i] * BAR + Math.sin(a) * 97 * R];
};
// "not yet", one pen stroke at a time
const PEN = [
  [
    [0, -52],
    [2, -26],
    [0, 0],
  ],
  [
    [1, -28],
    [14, -48],
    [31, -48],
    [36, -30],
    [36, 0],
  ],
  [
    [78, -48],
    [58, -40],
    [54, -20],
    [68, -1],
    [88, -6],
    [96, -28],
    [84, -46],
    [76, -48],
  ],
  [
    [122, -84],
    [121, -40],
    [123, -8],
    [134, 0],
    [144, -5],
  ],
  [
    [104, -52],
    [124, -54],
    [142, -56],
  ],
  [
    [188, -50],
    [192, -24],
    [206, -14],
    [222, -28],
    [226, -50],
  ],
  [
    [226, -50],
    [222, 0],
    [208, 28],
    [190, 30],
    [182, 20],
  ],
  [
    [250, -26],
    [270, -28],
    [288, -34],
    [280, -49],
    [262, -49],
    [249, -30],
    [252, -8],
    [268, 1],
    [288, -7],
  ],
  [
    [318, -84],
    [317, -40],
    [319, -8],
    [330, 0],
    [341, -5],
  ],
  [
    [300, -52],
    [320, -54],
    [339, -56],
  ],
  [
    [358, -4],
    [358, -3],
  ],
].map((stroke) => evenly(smooth(stroke, 8), 2));
// how many steps the lifted pen takes from each stroke to the next
const HOPS = PEN.map((stroke, i) => {
  const [a, b] = [stroke.at(-1), PEN[i + 1]?.[0]];
  return b ? 3 + Math.hypot(b[0] - a[0], b[1] - a[1]) / 3 : 0;
});
const PEN_LENGTH = PEN.reduce((n, stroke, i) => n + stroke.length + HOPS[i], 0);
// The same line with a point every so many units, so the pen moves at one speed.
function evenly(points, step) {
  const line = [points[0]];
  let need = step;
  for (let i = 1; i < points.length; i++) {
    let [a, b] = [points[i - 1], points[i]],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (d >= need) {
      a = [lerp(a[0], b[0], need / d), lerp(a[1], b[1], need / d)];
      line.push(a);
      d -= need;
      need = step;
    }
    need -= d;
  }
  return [...line, points.at(-1)];
}
const penSpot = (s, [x, y]) => [s.w / 2 - 490 + x * 1.18, s.h / 2 - 66 + y * 1.18];
// A smooth way from a to b that leaves in direction u and arrives in direction v.
const swing = (a, u, b, v, k) => {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]),
    m = ([x, y]) => (far * 1.1) / (Math.hypot(x, y) || 1),
    [p, q] = [m(u), m(v)];
  return [0, 1].map(
    (i) =>
      (2 * k ** 3 - 3 * k * k + 1) * a[i] +
      (k ** 3 - 2 * k * k + k) * p * u[i] +
      (3 * k * k - 2 * k ** 3) * b[i] +
      (k ** 3 - k * k) * q * v[i],
  );
};
// Where the pen is after so many steps of "not yet".
function penAt(steps) {
  let left = clamp(steps, 0, PEN_LENGTH);
  for (let n = 0; n < PEN.length; n++) {
    const stroke = PEN[n],
      last = stroke.length - 1,
      next = PEN[n + 1];
    const between = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
    if (left < last)
      return between(stroke[Math.floor(left)], stroke[Math.floor(left) + 1], left % 1);
    if (!next) return stroke[last];
    if (left < stroke.length + HOPS[n])
      return between(stroke[last], next[0], run((left - last) / (HOPS[n] + 1)));
    left -= stroke.length + HOPS[n];
  }
}
const penSteps = (t) => run(seg(t, WRITE, WROTE), 0.06, 0.08) * PEN_LENGTH;
function checkDot(t) {
  const s = SHEET(),
    on = ([x, y]) => [s.x + x, s.y + y],
    // which way a ring is being drawn where it starts and ends
    way = (n, k) => {
      const [a, b] = [ring(s, n, k - 0.01), ring(s, n, k + 0.01)];
      return [b[0] - a[0], b[1] - a[1]];
    };
  if (t < MARK[0]) {
    const from = agentDot(t),
      to = on(ring(s, 0, 0));
    return swing(
      from,
      [to[0] - from[0], -300],
      to,
      way(0, 0),
      run(seg(t, E0 + 0.15, MARK[0]), 0.4, 0),
    );
  }
  for (let n = 0; n < 4; n++) {
    const done = MARK[n] + RING;
    if (t < done) return on(ring(s, n, seg(t, MARK[n], done)));
    if (n < 3 && t < MARK[n + 1])
      return swing(
        on(ring(s, n, 1)),
        way(n, 1),
        on(ring(s, n + 1, 0)),
        way(n + 1, 0),
        seg(t, done, MARK[n + 1]),
      );
  }
  if (t < WRITE)
    return swing(
      on(ring(s, 3, 1)),
      way(3, 1),
      on(penSpot(s, PEN[0][0])),
      [0, 1],
      run(seg(t, MARK[3] + RING, WRITE), 0, 0.6),
    );
  return on(penSpot(s, penAt(penSteps(t))));
}
// The middle of where the dot has just been and is about to be. Joseph's eyes and hand
// follow this, not every stroke of the pen.
function checkGaze(t) {
  let [x, y, all] = [0, 0, 0];
  for (let i = -8; i <= 8; i++) {
    const d = checkDot(t + i * 0.05),
      w = Math.cos((i / 9) * (Math.PI / 2)) ** 2;
    x += d[0] * w;
    y += d[1] * w;
    all += w;
  }
  return [x / all, y / all];
}
function sheet(t) {
  const s = SHEET();
  c.save();
  c.translate(s.x, s.y);
  c.shadowColor = 'rgba(60,44,20,.22)';
  c.shadowBlur = 38 * K;
  c.shadowOffsetY = 16 * K;
  c.fillStyle = '#fffefb';
  c.beginPath();
  c.roundRect(-s.w / 2, -s.h / 2, s.w, s.h, 12);
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = '#8d8a82';
  c.lineWidth = 4;
  c.setLineDash([16, 13]);
  c.beginPath();
  c.moveTo(-s.w / 2 + 48, LINE);
  c.lineTo(s.w / 2 - 48, LINE);
  c.stroke();
  c.setLineDash([]);
  c.lineCap = c.lineJoin = 'round';
  VALUES.forEach((v, i) => {
    const pop = seg(t, E0 + 0.12 + i * 0.055, E0 + 0.4 + i * 0.055);
    if (pop <= 0) return;
    const k = back(pop, 1.8),
      x = barX(s, i),
      y = LINE + v * BAR,
      r = BAR * k,
      m = MARK[missed.indexOf(i)];
    const col = m ? mix(OCEAN, '#c8442f', seg(t, m, m + 0.15)) : OCEAN;
    c.strokeStyle = col;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(x, y - r);
    c.lineTo(x, y + r);
    c.moveTo(x - 15, y - r);
    c.lineTo(x + 15, y - r);
    c.moveTo(x - 15, y + r);
    c.lineTo(x + 15, y + r);
    c.stroke();
    circle(c, x, y, 13 * clamp(k), col);
  });
  c.strokeStyle = DOT;
  c.lineWidth = 7;
  MARK.forEach((m, n) => {
    const k = seg(t, m, m + RING);
    if (k <= 0) return;
    c.beginPath();
    for (let u = 0; u < k; u += 0.02) c.lineTo(...ring(s, n, u));
    c.lineTo(...ring(s, n, k));
    c.stroke();
  });
  let left = penSteps(t);
  const tip = penAt(left);
  c.lineWidth = 11;
  PEN.forEach((stroke, n) => {
    if (left > 0) {
      c.beginPath();
      stroke.slice(0, Math.floor(left) + 1).forEach((p) => c.lineTo(...penSpot(s, p)));
      if (left < stroke.length - 1) c.lineTo(...penSpot(s, tip));
      c.stroke();
    }
    left -= stroke.length + HOPS[n];
  });
  c.restore();
}
function sceneCheck(t) {
  paper('#f6f1e4');
  const d = checkDot(t),
    gaze = checkGaze(t);
  sheet(t);
  // Joseph behind the desk, watching the dot
  const at = wide ? [1580, 640, 1.12] : [770, 865, 0.92],
    [x, y, z] = at,
    desk = wide ? 830 : 995,
    dir = facing(gaze, at);
  const no = Math.sin(seg(t, 18.5, 19.3) * TAU * 1.5) * Math.sin(Math.PI * seg(t, 18.5, 19.3)),
    sure = seg(t, 20.2, 20.5),
    point = io(seg(t, E0 + 0.4, 17.5)) * (1 - io(seg(t, 20.45, 20.9)));
  c.save();
  c.translate(x + no * 5, y);
  c.scale(z, z);
  jo(c, {
    shirt: '#2f4a63',
    shade: '#223849',
    look: dir,
    blink: Math.max(0, 1 - Math.abs(t - 19.5) / 0.09),
    smile: lerp(0.1, 0.34, sure),
    brow: lerp(0.2, 0.7, sure),
    tilt: no * 0.08 - 0.04,
    left: blend(
      DOWN,
      { u: 38 - dir[0] * 3, f: 128 - dir[1] * 10, h: 122 - dir[1] * 16, curl: 0.25 },
      point,
    ),
    right: DOWN,
  });
  c.restore();
  c.fillStyle = '#d9b98a';
  c.fillRect(L, desk, RIGHT - L, B - desk);
  c.fillStyle = '#c9a672';
  c.fillRect(L, desk, RIGHT - L, 10);
  mug(wide ? 1030 : 300, desk);
  dot(d[0], d[1], 15);
}
function mug(x, y) {
  c.fillStyle = '#fffefb';
  c.strokeStyle = '#fffefb';
  c.lineWidth = 11;
  c.beginPath();
  c.arc(x + 46, y - 42, 21, -1.4, 1.4);
  c.stroke();
  c.beginPath();
  c.roundRect(x - 40, y - 84, 82, 88, [4, 4, 16, 16]);
  c.fill();
  c.fillStyle = 'rgba(80,60,30,.10)';
  c.fillRect(x - 40, y - 84, 20, 84);
}

// ---- 5. The hurdles ----
const F0 = 20.85,
  F1 = 25.4;
const GO = 21.5,
  OFF = 23.28,
  LAND = 24.2; // out of the blocks, off the ground, down again
const scaleF = () => (wide ? 1.5 : 1.35);
const groundY = () => (wide ? 770 : 890); // where the feet land: the middle of the lane
// The lane runs across the screen. Its two lines, and the hurdle's two feet, sit this far
// in front of the runner and behind.
const NEAR = [-34, 27],
  BACK = [34, -25],
  HORIZON = -74,
  BAR_TOP = 200;
function track(cam) {
  const y = groundY(),
    s = scaleF(),
    top = y + HORIZON * s,
    w0 = RIGHT - L,
    g = c.createLinearGradient(0, T, 0, top);
  g.addColorStop(0, '#3a0509');
  g.addColorStop(0.55, '#a5121a');
  g.addColorStop(1, '#f0402c');
  cover(g);
  const r = rng(31);
  for (let i = 0; i < 12; i++) {
    const w = 380 + r() * 520,
      x =
        ((((r() * w0 * 2 - cam * (0.04 + 0.04 * r())) % (w0 * 2)) + w0 * 2) % (w0 * 2)) +
        L -
        w0 * 0.4,
      yy = T + r() * (top - T) * 0.9;
    const q = c.createRadialGradient(x, yy, 0, x, yy, w);
    const dark = i % 3 === 0;
    q.addColorStop(0, dark ? 'rgba(40,0,6,.34)' : 'rgba(255,96,64,.20)');
    q.addColorStop(1, dark ? 'rgba(40,0,6,0)' : 'rgba(255,96,64,0)');
    c.fillStyle = q;
    c.fillRect(x - w, yy - w, w * 2, w * 2);
  }
  const f = c.createLinearGradient(0, top, 0, top + 460);
  f.addColorStop(0, '#e2352a');
  f.addColorStop(0.3, '#9a1016');
  f.addColorStop(1, '#240205');
  c.fillStyle = f;
  c.fillRect(L, top, RIGHT - L, B - top);
  [
    [-62, 1.5, 0.3],
    [BACK[1] - 6, 3, 0.75],
    [NEAR[1] + 8, 5, 0.75],
    [118, 8, 0.3],
  ].forEach(([d, w, a]) => {
    c.fillStyle = `rgba(255,228,216,${a})`;
    c.fillRect(L, y + d * s, RIGHT - L, w);
  });
}
// One hurdle across the lane. flip draws its reflection, hanging down from the same feet.
function hurdle(x, y, s, front, flip = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineCap = c.lineJoin = 'round';
  const post = ([px, py], col) => {
    c.strokeStyle = col;
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(px, py - (BAR_TOP - 12) * flip);
    c.lineTo(px, py);
    c.lineTo(px - 104, py);
    c.stroke();
  };
  if (front) post(NEAR, '#eadfd9');
  else {
    post(BACK, '#a08a86');
    const edge = (k, up) => [lerp(NEAR[0], BACK[0], k), lerp(NEAR[1], BACK[1], k) - up * flip],
      board = (a, b, col) => {
        c.beginPath();
        [edge(a, BAR_TOP), edge(b, BAR_TOP), edge(b, BAR_TOP - 24), edge(a, BAR_TOP - 24)].forEach(
          (q) => c.lineTo(...q),
        );
        c.closePath();
        c.fillStyle = col;
        c.fill();
      };
    board(-0.05, 1.05, '#fff7f2');
    board(-0.05, 0.14, '#1a0a0b');
    board(0.39, 0.61, '#1a0a0b');
    board(0.86, 1.05, '#1a0a0b');
  }
  c.restore();
}
const V = 1240,
  CADENCE = 1.55,
  LEG = 203; // along the track per second, strides per second, hip height
// Where the runner is in the world, and in which pose
function runAt(t) {
  const s = scaleF(),
    y = groundY(),
    hip = y - LEG * s;
  if (t < GO) return { x: 0, y: y - 118 * s, P: START };
  const u = t - GO,
    x = V * (u - 0.45 * (1 - Math.exp(-u / 0.45))),
    jump = seg(t, OFF, LAND);
  if (t < OFF) {
    const p = runPose(CADENCE * (t - OFF) + 0.77),
      up = io(seg(t, GO, GO + 0.55)),
      P = mixPose(START, p, up);
    P.lean = lerp(P.lean, 30 * (1 - seg(t, GO + 0.5, GO + 1.3)) + 11, up);
    return {
      x,
      y: lerp(y - 118 * s, hip, up),
      P: mixPose(P, overPose(0), io(seg(t, OFF - 0.16, OFF))),
    };
  }
  if (t < LAND)
    return { x, y: hip - Math.sin(Math.PI * lerp(0.03, 0.98, jump)) * 100 * s, P: overPose(jump) };
  return {
    x,
    y: hip + 5 * s * (1 - seg(t, LAND, LAND + 0.2)),
    P: mixPose(overPose(1), runPose(CADENCE * (t - LAND) + 0.03), io(seg(t, LAND, LAND + 0.2))),
  };
}
const hurdleX = () => runAt(lerp(OFF, LAND, 0.56)).x;
const camera = (t, me) => {
  const from = wide ? 480 : 330,
    hold = wide ? 900 : 500;
  return me.x - lerp(from, hold, io(seg(t, GO, GO + 1.4)));
};
let veil;
function ghost(x, y, P, s, a) {
  // a whole silhouette at one strength
  const size = 520 * s;
  veil ||= document.createElement('canvas');
  const px = Math.ceil(size * K);
  if (veil.width !== px) veil.width = veil.height = px;
  const v = veil.getContext('2d');
  v.setTransform(1, 0, 0, 1, 0, 0);
  v.clearRect(0, 0, px, px);
  v.setTransform(K, 0, 0, K, 0, 0);
  runner(v, size / 2, size / 2, P, s, '#ff9c80');
  c.globalAlpha = a;
  c.drawImage(veil, x - size / 2, y - size / 2, size, size);
  c.globalAlpha = 1;
}
function sceneTrack(t) {
  const s = scaleF(),
    y = groundY(),
    me = runAt(t),
    cam = camera(t, me),
    first = hurdleX(),
    all = [first, first + 3400].map((x) => x - cam);
  track(cam);
  // reflections in the polished floor
  c.save();
  c.beginPath();
  c.rect(L, y + HORIZON * s, RIGHT - L, B - y - HORIZON * s);
  c.clip();
  c.globalAlpha = 0.22;
  all.forEach((x) => {
    hurdle(x, y, s, false, -1);
    hurdle(x, y, s, true, -1);
  });
  c.translate(0, 2 * y);
  c.scale(1, -1);
  runner(c, me.x - cam, me.y, me.P, s);
  c.restore();
  const m = c.createLinearGradient(0, y, 0, y + 330);
  m.addColorStop(0, 'rgba(60,3,7,0)');
  m.addColorStop(0.75, 'rgba(36,2,5,.9)');
  c.fillStyle = m;
  c.fillRect(L, y, RIGHT - L, B - y);
  all.forEach((x) => hurdle(x, y, s, false));
  if (t > OFF)
    for (let i = 6; i >= 1; i--) {
      const q = t - i * 0.12;
      if (q < OFF - 0.3) continue;
      const g = runAt(q);
      ghost(g.x - cam, g.y, g.P, s, 0.42 * (1 - i / 7) * (1 - seg(t, LAND, LAND + 0.7)));
    }
  runner(c, me.x - cam, me.y, me.P, s);
  all.forEach((x) => hurdle(x, y, s, true));
}
function trackDot(t) {
  // runs ahead, over the bar first, then up and away
  const y = groundY(),
    s = scaleF(),
    me = runAt(t),
    cam = camera(t, me),
    x = me.x + lerp(170, 250, seg(t, GO, GO + 1)) * s,
    near = clamp((x - hurdleX()) / 620, -1, 1);
  const up = 16 + Math.cos((near * Math.PI) / 2) ** 2 * 285 * s,
    fly = inn(seg(t, LAND + 0.15, F1 + 0.1));
  return [x - cam - fly * 60, y - up - fly * (wide ? 330 : 420)];
}

// ---- 6. The music ----
const G0 = 25.15,
  KEYS = 27.05,
  LAST = 30.12;
function stage() {
  const g = c.createRadialGradient(A.x, A.y * 0.9, 40, A.x, A.y, Math.max(RIGHT - L, B - T) * 0.7);
  g.addColorStop(0, '#5a4487');
  g.addColorStop(0.5, '#33275a');
  g.addColorStop(1, '#171029');
  cover(g);
}
const KB = () => (wide ? { x: 130, w: 1660, y: 640, h: 190 } : { x: 40, w: 1000, y: 830, h: 190 });
let LOW, HIGH, NW; // the keyboard's lowest and highest keys, and how many white ones it has
const whites = [0, 2, 4, 5, 7, 9, 11],
  isBlack = (p) => !whites.includes(p % 12);
const wIndex = (p) => Math.floor((p - LOW) / 12) * 7 + whites.indexOf(p % 12);
function keyBox(p) {
  const N = KB(),
    w = N.w / NW;
  if (!isBlack(p)) return [N.x + wIndex(p) * w, w];
  const x = N.x + (wIndex(p - 1) + 1) * w;
  return [x - w * 0.29, w * 0.58];
}
function piano(t, rise) {
  const N = KB(),
    y = N.y + (1 - rise) * (B - N.y + 60),
    ahead = 2.1,
    sp = (N.y - T + 20) / ahead;
  // the notes Jo is playing right now, falling onto their keys
  c.save();
  c.beginPath();
  c.rect(L, T, RIGHT - L, y - T);
  c.clip();
  notes.forEach((n) => {
    if (n.e < t || n.s > t + ahead || n.s < KEYS + 0.2 || n.p < LOW || n.p > HIGH) return;
    const [x, w] = keyBox(n.p),
      bot = Math.min(y, y - (n.s - t) * sp),
      top = y - (n.e - t) * sp,
      on = n.s <= t,
      red = Math.abs(n.s - LAST) < 0.03 && n.p === lastNote,
      col = red ? DOT : isBlack(n.p) ? '#c98f3c' : '#f4c56a';
    c.fillStyle = col;
    c.globalAlpha = (on ? 1 : 0.9) * seg(t, KEYS, KEYS + 0.5);
    c.beginPath();
    c.roundRect(x + w * 0.1, top + 3, w * 0.8, Math.max(16, bot - top - 6), Math.min(w * 0.36, 14));
    c.fill();
    if (on) {
      const a = 1 - seg(t, n.s, n.e + 0.05) * 0.7,
        b = c.createLinearGradient(0, y, 0, y - 420);
      b.addColorStop(0, rgba(col, 0.42 * a));
      b.addColorStop(1, rgba(col, 0));
      c.fillStyle = b;
      c.fillRect(x, y - 420, w, 420);
      glow(c, x + w / 2, y, w * 3, col, 0.6 * a);
    }
  });
  notes.forEach((n, i) => {
    const q = (t - n.s) / 0.6;
    if (q <= 0 || q >= 1 || n.s < KEYS || n.p < LOW || n.p > HIGH) return;
    const [x, w] = keyBox(n.p),
      r = rng(i);
    for (let j = 0; j < 6; j++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 1.9,
        d = (60 + r() * 130) * out(q);
      circle(
        c,
        x + w / 2 + Math.cos(a) * d,
        y + Math.sin(a) * d + 60 * q * q,
        5 * (1 - q),
        '#ffe2a6',
      );
    }
  });
  c.restore();
  c.globalAlpha = 1;
  const down = new Set(notes.filter((n) => n.s <= t && n.e > t).map((n) => n.p));
  c.fillStyle = '#120c20';
  c.beginPath();
  c.roundRect(N.x - 16, y - 10, N.w + 32, N.h + 26, 14);
  c.fill();
  for (let p = LOW; p <= HIGH; p++)
    if (!isBlack(p)) {
      const [x, w] = keyBox(p),
        on = down.has(p);
      c.fillStyle = on ? '#f8d48a' : '#fbf8f0';
      c.beginPath();
      c.roundRect(x + 2, y + (on ? 5 : 0), w - 4, N.h, [0, 0, 9, 9]);
      c.fill();
    }
  for (let p = LOW; p <= HIGH; p++)
    if (isBlack(p)) {
      const [x, w] = keyBox(p),
        on = down.has(p);
      c.fillStyle = on ? '#d9973a' : '#1d1530';
      c.beginPath();
      c.roundRect(x, y + (on ? 5 : 0), w, N.h * 0.62, [0, 0, 7, 7]);
      c.fill();
    }
  c.fillStyle = DOT;
  c.fillRect(N.x - 16, y - 10, N.w + 32, 6);
}
const saxAt = () => (wide ? [860, 350, 1.12] : [500, 440, 1.2]);
function sceneMusic(t) {
  stage();
  const lift = io(seg(t, KEYS - 0.2, KEYS + 0.55)),
    [x, y, z] = saxAt();
  if (lift < 1) {
    const sway = Math.sin((t - G0) * 2.9),
      bell = [x + 120 * z, y + 190 * z];
    c.save();
    c.translate(0, -lift * (B - T) * 0.4);
    const g = c.createRadialGradient(x, y, 30, x, y, 620);
    g.addColorStop(0, 'rgba(255,214,150,.42)');
    g.addColorStop(1, 'rgba(255,214,150,0)');
    c.fillStyle = g;
    c.fillRect(x - 640, y - 640, 1280, 1280);
    c.save();
    c.translate(x, y + 40 + (1 - out(seg(t, G0, G0 + 0.5))) * 120);
    c.rotate(sway * 0.03);
    c.scale(z, z);
    // The left hand has the upper keys, the right hand the lower ones, at the hip.
    jo(c, {
      shirt: '#1d1730',
      shade: '#120d20',
      blink: 1,
      tilt: 0.03 + sway * 0.03,
      brow: 0.5 + sway * 0.5,
      smile: 0,
      sax: (k) => {
        k.strokeStyle = '#0c0815';
        k.lineWidth = 9;
        k.lineJoin = 'round';
        k.stroke(new Path2D('M-52 8 L-2 118 L48 8'));
        k.save();
        k.translate(1, -58);
        k.scale(1.2, 1.2);
        sax(k);
        k.restore();
      },
      left: {
        elbow: [-204, 206],
        hand: [-80, 232],
        h: -84,
        curl: 0.42,
        spread: 1.15,
        tap: t,
        noThumb: true,
      },
      right: {
        elbow: [172, 212],
        hand: [50, 128],
        h: -106,
        curl: 0.42,
        spread: 1.15,
        tap: t + 1.3,
        noThumb: true,
      },
    });
    c.restore();
    // a spray of notes from the bell, one for each note played
    hits(G0 + 0.2, KEYS + 0.3).forEach((b, i) => {
      const q = (t - b) / 1.5;
      if (q <= 0 || q >= 1) return;
      const a = -1.0 + ((i * 0.37) % 0.8),
        d = out(q) * (wide ? 660 : 470);
      note(
        bell[0] + 20 + Math.cos(a) * d,
        bell[1] + 20 + Math.sin(a) * d - 60 * q,
        1 - q * 0.2,
        i % 3 ? '#f4c56a' : '#c3b7fb',
        1 - inn(q),
      );
    });
    c.restore();
    // He dissolves into the stage as the keys come up in front of him.
    c.globalAlpha = seg(t, KEYS - 0.15, KEYS + 0.3);
    if (c.globalAlpha > 0) stage();
    c.globalAlpha = 1;
  }
  if (lift > 0) piano(t, lift);
}
function note(x, y, s, col, a) {
  c.save();
  c.globalAlpha = a;
  c.translate(x, y);
  c.rotate(0.12);
  c.scale(s, s);
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(0, 0, 20, 14, -0.35, 0, TAU);
  c.fill();
  c.fillRect(14, -70, 6, 68);
  c.beginPath();
  c.moveTo(14, -70);
  c.quadraticCurveTo(44, -58, 40, -26);
  c.quadraticCurveTo(34, -46, 14, -48);
  c.fill();
  c.restore();
  c.globalAlpha = 1;
}
const lastKey = () => {
  const [x, w] = keyBox(lastNote);
  return [x + w / 2, KB().y];
};

// ---- 7. Back to the greeting ----
const END = 30.2,
  SET = 31.12,
  REST = SET + (2 * Math.PI) / 11, // after two small bounces
  LEAVE = 32.15;
function sceneEnd(t) {
  const at = HI(true),
    d = endDot(t),
    [x, y, s] = at.jo;
  paper();
  // On the homepage Joseph and the arches sink away again, and the page itself takes over.
  const bow = look.card ? 0 : inn(seg(t, LEAVE, LEAVE + 0.5)),
    watch = 1 - seg(t, 31.3, 31.6),
    up = back(seg(t, END + 0.1, END + 0.75), 1.1) * (1 - bow),
    [lx, ly] = facing(d, at.jo);
  campus(t, () => 1 - inn(seg(t, LEAVE + 0.1, LEAVE + 0.6)) * (look.card ? 0 : 1), at);
  c.save();
  c.translate(x, y + (1 - up) * (B - y + 360 * s) + Math.sin(t * 2.1) * 3);
  c.scale(s, s);
  jo(c, {
    shirt: BRICK,
    look: [lx * watch, ly * watch],
    blink: Math.max(0, 1 - Math.abs(t - 31.9) / 0.09),
    smile: 1,
    tilt: -0.04 * seg(t, 31.1, 31.5),
    left: wave(t, 30.85, 34),
    right: DOWN,
  });
  c.restore();
  const k = out(seg(t, END + 0.12, END + 0.55));
  c.globalAlpha = k;
  writeTitle(at, true, 99, (1 - k) * at.size * 0.2);
  c.globalAlpha = 1;
  c.letterSpacing = '0px';
  if (look.card)
    words(t, [31.0, 99, 'josephrbailey.com'], {
      size: at.sub,
      x: at.x + 4,
      y: at.y + at.size * 0.72,
      anchor: 'top',
    });
}
function endDot(t) {
  const a = lastKey(),
    [x, y] = titleDot(true),
    k = seg(t, LAST, SET);
  if (t < SET)
    return [
      lerp(a[0], x, run(k, 0.1, 0.4)),
      lerp(a[1], y, k) - 4 * k * (1 - k) * (wide ? 330 : 200),
    ];
  const q = t - SET;
  return [x, y - Math.abs(Math.sin(q * 11)) * 40 * Math.exp(-q * 7)];
}

// ---- the whole film ----
// The color at the screen's edge, for the bars a phone puts above and below the page.
function edge(film) {
  const [, color] = [
    [filmTime(OPEN) + 0.4, '#eef2ec'],
    [filmTime(E0) + 0.4, '#081320'],
    [filmTime(F0) + 0.4, '#f0ead9'],
    [filmTime(G0) + 0.4, '#3a0509'],
    [filmTime(END) + 0.4, '#171029'],
    [Infinity, '#eef2ec'],
  ].find(([until]) => film < until);
  return color;
}
function render(film) {
  const t = pictureTime(film),
    [open, agent, check, track, music, end] = [OPEN, D0, E0, F0, G0, END].map(filmTime);
  now = film;
  c.setTransform(K, 0, 0, K, -L * K, -T * K);
  c.globalAlpha = 1;
  if (film < open + 0.7) sceneHi(t);
  if (film >= open && film < agent) {
    iris(film, open, open + 0.62, hiDot(t), () => sceneNeutrino(t));
  }
  if (film >= agent && film < check + 0.7) agents(t);
  if (film >= agent && film < check + 0.2) dot(...agentDot(t), 15, 1, 0.5);
  if (film >= check && film < track + 0.7) {
    iris(film, check, check + 0.6, agentDot(E0), () => sceneCheck(t));
  }
  if (film >= track && film < music + 0.7) {
    const from = checkDot(F0),
      r = trackDot(t),
      k = io(seg(film, track, track + 0.6)),
      at = [lerp(from[0], r[0], k), lerp(from[1], r[1], k)];
    iris(film, track, track + 0.6, from, () => sceneTrack(t));
    if (film < music) {
      circle(c, ...at, 15 + 6 * k, '#ffe9dc');
      dot(...at, 15);
    }
  }
  if (film >= music && film < end + 0.7) {
    // On from its flight and into the bell of the saxophone
    const from = trackDot(t),
      [x, y, z] = saxAt(),
      bell = [x + 110 * z, y + 250 * z],
      k = io(seg(film, music, music + 0.6)),
      at = [lerp(from[0], bell[0], k), lerp(from[1], bell[1], k)],
      size = 1 - inn(seg(film, music + 0.1, music + 0.6));
    iris(film, music, music + 0.6, at, () => sceneMusic(t));
    if (size > 0) {
      circle(c, ...at, (15 + 6 * (1 - seg(film, music, music + 0.3))) * size, '#ffe9dc');
      dot(...at, 15 * size);
    }
  }
  if (film >= end) iris(film, end, end + 0.6, endDot(t), () => sceneEnd(t));
  // It pops out of the last key, lands after the name and is the period again.
  const cool = look.card ? 1 : 1 - seg(t, 31.7, 32.3);
  if (t >= REST) period(true, cool);
  else if (t >= LAST - 0.16) {
    const size = back(seg(t, LAST - 0.16, LAST + 0.02));
    dot(
      ...endDot(t).slice(0, 2),
      lerp(16, titleDot(true)[2], seg(t, LAST, SET)) * size,
      1,
      0,
      cool,
    );
  }

  const LIGHT = '#eef6fb';
  words(film, lines.neutrinos, { color: LIGHT });
  words(film, lines.measure, { color: LIGHT });
  words(film, lines.agents, { color: LIGHT });
  words(film, lines.check, { color: '#2a2013' });
  words(film, lines.hurdles, { color: '#fff4ee' });
  words(film, lines.sax, { color: '#fff3dc' });
  words(film, lines.piano, { color: '#fff3dc' });
  c.globalAlpha = 1;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = c.createPattern(grain, 'repeat');
  c.fillRect(0, 0, look.width, look.height);
}
