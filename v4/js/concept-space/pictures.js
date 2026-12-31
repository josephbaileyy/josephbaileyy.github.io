// Small drawings for subjects without a project of their own. Each one shows an idea from
// the record, plays once when its card opens and rests on its last frame. With reduced
// motion only that frame is drawn. `t` runs from 0 to 1.
import { smooth } from './growth.js';

const SECONDS = 7;
const part = (t, from, to) => smooth((t - from) / (to - from));

// Turning about one axis by an angle.
function rotate([x, y, z], [a, b, c], angle) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle),
    dot = (x * a + y * b + z * c) * (1 - cos);
  return [
    x * cos + (b * z - c * y) * sin + a * dot,
    y * cos + (c * x - a * z) * sin + b * dot,
    z * cos + (a * y - b * x) * sin + c * dot,
  ];
}
const unit = (v) => v.map((x) => x / Math.hypot(...v));
const FACES = [
  [[1, 0, 0], '#90c272'],
  [[-1, 0, 0], '#5d8f45'],
  [[0, 1, 0], '#f7df74'],
  [[0, -1, 0], '#639efa'],
  [[0, 0, 1], '#e0a8dc'],
  [[0, 0, -1], '#e35a36'],
];
// A cube fits back onto itself when it turns about a face, a corner or an edge.
const AXES = [
  [[0, 1, 0], Math.PI / 2],
  [unit([1, 1, -1]), (2 * Math.PI) / 3],
  [unit([-1, 1, 0]), Math.PI],
];
function cubes(ctx, w, h, t) {
  for (const [i, [axis, angle]] of AXES.entries()) {
    const x = (w * (i + 0.5)) / 3,
      size = Math.min(h * 0.24, w * 0.09);
    const turned = angle * part(t, 0.08 + i * 0.3, 0.32 + i * 0.3);
    const see = (v) => rotate(rotate(v, [0, 1, 0], -0.6), [1, 0, 0], 0.45);
    const at = (v) => {
      const p = see(v);
      return [x + p[0] * size, h / 2 - p[1] * size];
    };
    // The axis, behind and in front of the cube.
    const pole = (from, to) => {
      ctx.strokeStyle = 'rgba(237,243,250,.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(...at(axis.map((v) => v * from)));
      ctx.lineTo(...at(axis.map((v) => v * to)));
      ctx.stroke();
    };
    pole(-1.95, 1.95);
    for (const [normal, color] of FACES) {
      const out = see(rotate(normal, axis, turned));
      if (out[2] <= 0.01) continue;
      const side = [normal[1], normal[2], normal[0]],
        up = [normal[2], normal[0], normal[1]];
      ctx.beginPath();
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        ctx.lineTo(
          ...at(
            rotate(
              normal.map((v, k) => v + a * side[k] + b * up[k]),
              axis,
              turned,
            ),
          ),
        );
      ctx.closePath();
      ctx.fillStyle = '#0b0f15';
      ctx.fill();
      ctx.globalAlpha = 0.55 + 0.45 * out[2];
      ctx.fillStyle = color;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#0b0f15';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    const reach = axis.map((v) => v * (1 / Math.max(...axis.map(Math.abs))));
    if (see(axis)[2] > 0) pole(Math.hypot(...reach), 1.95);
  }
}

// Waves of whole-number frequencies add up to a square one.
function waves(ctx, w, h, t) {
  const y = (x, terms) => {
    let sum = 0;
    for (let k = 0; k < 6; k++) {
      const share = Math.min(1, Math.max(0, terms - k));
      if (share) sum += (share * Math.sin((2 * k + 1) * x)) / (2 * k + 1);
    }
    return (4 / Math.PI) * sum;
  };
  const line = (f, end) => {
    ctx.beginPath();
    for (let x = 0; x <= w * end; x += 1.5)
      ctx.lineTo(x, h / 2 - h * 0.27 * f((x / w) * 4 * Math.PI));
    ctx.stroke();
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(176,240,240,.28)';
  ctx.lineWidth = 1.5;
  line((x) => (Math.sin(x) >= 0 ? 1 : -1), 1);
  // One wave is drawn in from the left. The rest join it one at a time.
  let terms = 1;
  for (let k = 0; k < 5; k++) terms += part(t, 0.3 + k * 0.13, 0.39 + k * 0.13);
  ctx.strokeStyle = '#b0f0f0';
  ctx.lineWidth = 2.5;
  line((x) => y(x, terms), part(t, 0, 0.26));
}

// A machine with two states reads a word, one letter at a time, and remembers only whether
// it has seen an odd number of ones.
const WORD = '10110';
function machine(ctx, w, h, t) {
  const places = [w * 0.3, w * 0.7],
    y = h * 0.66,
    r = Math.min(h * 0.2, w * 0.09);
  const step = Math.min(WORD.length, Math.max(0, (t - 0.08) / 0.17));
  const read = Math.floor(step),
    into = smooth(step - read);
  const ones = [...WORD.slice(0, read)].filter((c) => c === '1').length % 2;
  const now = WORD[read];
  const size = Math.max(11, Math.min(15, h * 0.14));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${size + 2}px Outfit, sans-serif`;
  for (const [i, c] of [...WORD].entries()) {
    ctx.fillStyle = i === read ? '#ffb39c' : i < read ? '#5d6b7c' : '#c7d3e2';
    ctx.fillText(c, w / 2 + (i - 2) * size * 1.7, h * 0.17);
  }
  // Arrows there and back.
  const bend = r * 1.1;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#75493c';
  for (const s of [1, -1]) {
    const from = [s > 0 ? places[0] + r : places[1] - r, y - s * r * 0.45],
      to = [s > 0 ? places[1] - r : places[0] + r, y - s * r * 0.45];
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.quadraticCurveTo(w / 2, y - s * bend, ...to);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(to[0] - s * 7, to[1] - 6);
    ctx.lineTo(...to);
    ctx.lineTo(to[0] - s * 8, to[1] + 3);
    ctx.stroke();
  }
  ctx.font = `500 ${size}px Outfit, sans-serif`;
  for (const [i, x] of places.entries()) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = i === ones ? '#e35a36' : '#1b1412';
    ctx.fill();
    ctx.strokeStyle = '#e35a36';
    ctx.stroke();
    ctx.fillStyle = i === ones ? '#fff' : '#e9a490';
    ctx.fillText(i ? 'odd' : 'even', x, y + 1);
  }
  // A one carries the light across. A zero leaves it where it is.
  if (now === '1' && into > 0) {
    const k = ones ? 1 - into : into,
      s = ones ? -1 : 1;
    const x = places[0] + (places[1] - places[0]) * k;
    ctx.beginPath();
    ctx.arc(
      x,
      y - s * (r * 0.45 + (bend * 0.55 - r * 0.45) * 4 * k * (1 - k) * 0.5),
      5,
      0,
      2 * Math.PI,
    );
    ctx.fillStyle = '#ffd9cc';
    ctx.fill();
  }
}
export const DRAWINGS = { cubes, waves, machine };

export function play(canvas, name) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return;
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  let began = null;
  const frame = (now) => {
    if (!canvas.isConnected) return;
    began ??= now;
    const t = still ? 1 : Math.min(1, (now - began) / (1000 * SECONDS));
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.scale(ratio, ratio);
    DRAWINGS[name](ctx, w, h, t);
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
