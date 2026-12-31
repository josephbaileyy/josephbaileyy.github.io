import { glow, smooth } from './growth.js';
import { lens, facing } from './globe.js';
import { SUBJECTS } from './subjects.js';

const disc = (ctx, x, y, r) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
};

// One concept on a globe with depth. A hollow mark is studied but not used.
export function bead(ctx, p, r, { light, reading }) {
  const hollow = p.count && !p.applied && !p.independent;
  const strong = p.focus || p.important || p.strong;
  // Lights on the ground: pale against their own land, brighter on the night side.
  const night = 1 - smooth(light / 0.7);
  if (p.count || strong)
    glow(ctx, p.x, p.y, r * 3.2, p.color, p.alpha * (strong ? 0.8 : 0.35 + 0.45 * night));
  r = Math.max(1.1, r * (p.count || strong ? 0.86 : 0.62));
  ctx.globalAlpha = p.alpha * (reading && !strong ? 0.6 : 1);
  ctx.fillStyle = 'rgba(3,7,13,.6)';
  disc(ctx, p.x, p.y, r + 1.3);
  ctx.fill();
  ctx.fillStyle = `color-mix(in oklab, ${p.color} ${p.count ? 38 : 62}%, white)`;
  disc(ctx, p.x, p.y, r);
  ctx.fill();
  if (hollow) {
    ctx.fillStyle = '#0a1420';
    disc(ctx, p.x, p.y, r * 0.5);
    ctx.fill();
  }
}

// The pin a guess drops, falling into place as `fall` runs from 1 to 0.
export function pin(ctx, x, y, { fall, right }) {
  const head = y - 24 - 70 * fall;
  ctx.globalAlpha = 0.5 * (1 - fall);
  ctx.fillStyle = '#02050a';
  ctx.beginPath();
  ctx.ellipse(x, y, 7, 3, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1 - 0.6 * fall;
  ctx.fillStyle = right ? '#7ff0dc' : '#ffd27d';
  ctx.beginPath();
  ctx.moveTo(x, head + 24);
  ctx.bezierCurveTo(x - 3, head + 14, x - 11, head + 9, x - 11, head);
  ctx.arc(x, head, 11, Math.PI, 0);
  ctx.bezierCurveTo(x + 11, head + 9, x + 3, head + 14, x, head + 24);
  ctx.fill();
  ctx.fillStyle = '#0a1420';
  disc(ctx, x, head, 4.2);
  ctx.fill();
}

// Where each subject's name goes: one on every stretch of its land wide enough to hold it,
// at the spot where it covers the fewest marks.
export const SHORE = 0.34;
// `least` is the smallest stretch that gets a name, `crowd` how much a name may cover, and
// `apart` lets a long stretch carry its name again that far on.
export function places(
  { pixels, owner, wide, tall },
  globe,
  nodes,
  { least = 0.1, crowd = 15, apart = Infinity } = {},
) {
  // A coarse map is enough to find the pieces.
  const step = 4,
    W = wide / step,
    H = tall / step;
  const own = new Int16Array(W * H).fill(-1),
    rise = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * step + 2) * wide + x * step + 2;
      rise[y * W + x] = pixels[i * 4 + 3];
      if (pixels[i * 4 + 3] > SHORE) own[y * W + x] = owner[i];
    }
  const lat = (y) => ((y + 0.5) / H - 0.5) * Math.PI,
    lon = (x) => ((x + 0.5) / W - 0.5) * 2 * Math.PI;
  const at = (a, b) =>
    own[
      Math.min(H - 1, Math.max(0, Math.floor((a / Math.PI + 0.5) * H))) * W +
        (((Math.floor((b / (2 * Math.PI) + 0.5) * W) % W) + W) % W)
    ];
  // The marks a name on each row could cover, by how many lines the name has.
  const marks = [...globe].map(([id, p]) => [
    Math.asin(p.y),
    Math.atan2(p.x, p.z),
    nodes.get(id).entries.length ? 2.2 : 0.7,
  ]);
  const inRow = [1, 2].map((lines) =>
    Array.from({ length: H }, (_, y) => marks.filter(([a]) => Math.abs(a - lat(y)) < 0.05 * lines)),
  );
  const seen = new Uint8Array(W * H),
    out = [];
  for (let start = 0; start < W * H; start++) {
    if (seen[start] || own[start] < 0) continue;
    const g = own[start],
      piece = [start];
    seen[start] = 1;
    let area = 0,
      top = 0;
    for (const i of piece) {
      const x = i % W,
        y = Math.floor(i / W);
      area += Math.cos(lat(y)) * (Math.PI / H) * ((2 * Math.PI) / W);
      top = Math.max(top, rise[i]);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const ny = y + dy,
          j = ny * W + ((x + dx + W) % W);
        if (ny < 0 || ny >= H || seen[j] || own[j] !== g) continue;
        seen[j] = 1;
        piece.push(j);
      }
    }
    if (area < least) continue;
    const { name } = SUBJECTS[g];
    const rows = name.split('\n');
    const half = 0.026 * Math.max(...rows.map((r) => r.length));
    const spots = [];
    for (const i of piece) {
      const y = Math.floor(i / W),
        a = lat(y),
        b = lon(i % W);
      // Near the poles a level name would wrap round on itself.
      if (Math.abs(a) > 1.15) continue;
      let cost = 3 * (1 - rise[i] / top);
      for (const k of [-1, -0.6, 0.6, 1]) if (at(a, b + (k * half) / Math.cos(a)) !== g) cost += 6;
      for (const [, d, weight] of inRow[rows.length - 1][y]) {
        const side = Math.abs(((d - b + 5 * Math.PI) % (2 * Math.PI)) - Math.PI);
        if (side * Math.cos(a) < half + 0.02) cost += weight;
      }
      if (cost <= crowd) spots.push({ cost, a, b });
    }
    spots.sort((p, q) => p.cost - q.cost);
    const named = [];
    for (const { a, b } of spots) {
      const at = { x: Math.cos(a) * Math.sin(b), y: Math.sin(a), z: Math.cos(a) * Math.cos(b) };
      if (named.some((n) => n.x * at.x + n.y * at.y + n.z * at.z > Math.cos(Math.min(3.2, apart))))
        continue;
      named.push(at);
      out.push({ name, group: g, area, at });
      if (apart === Infinity) break;
    }
  }
  // Every subject has its name somewhere: one with no stretch that wide gets it where most
  // of its ideas sit.
  for (const g of SUBJECTS.keys()) {
    if (out.some((n) => n.group === g)) continue;
    let top = -1;
    for (let i = 0; i < W * H; i++)
      if (own[i] === g && Math.abs(lat(Math.floor(i / W))) < 1.15 && !(rise[i] <= rise[top]))
        top = i;
    if (top < 0) continue;
    const a = lat(Math.floor(top / W)),
      b = lon(top % W);
    const at = { x: Math.cos(a) * Math.sin(b), y: Math.sin(a), z: Math.cos(a) * Math.cos(b) };
    out.push({ name: SUBJECTS[g].name, group: g, area: least, at });
  }
  // Two names never run into each other: the one on the smaller stretch goes, unless its
  // subject has no other.
  const size = ({ name }) => {
    const rows = name.split('\n');
    return [0.034 * Math.max(...rows.map((r) => r.length)), 0.065 * rows.length];
  };
  const meet = (p, q) => {
    const [w, h] = size(p),
      [v, k] = size(q);
    const a = Math.asin(p.at.y),
      b = Math.asin(q.at.y);
    const turn = Math.atan2(p.at.x, p.at.z) - Math.atan2(q.at.x, q.at.z);
    const side = Math.abs(((turn + 5 * Math.PI) % (2 * Math.PI)) - Math.PI);
    return Math.abs(a - b) < h + k && side * Math.cos((a + b) / 2) < w + v;
  };
  const kept = [];
  for (const n of out.sort((p, q) => q.area - p.area))
    if (!kept.some((k) => k.group === n.group) || !kept.some((k) => meet(k, n))) kept.push(n);
  return kept;
}

// Letters drawn as text at a new slant in every frame are slow, about 35 ms on a laptop.
// So each name's letters are drawn once, side by side, and then only placed.
const UNIT = 64; // the letters' size on the sheet
function sheetFor(place) {
  const font = `640 ${UNIT}px Outfit, sans-serif`;
  const ready = document.fonts?.check?.(font) ?? true;
  if (place.sheet?.ready === ready) return place.sheet;
  const image = document.createElement('canvas');
  let c = image.getContext('2d');
  if (!c) return null;
  c.font = font;
  const cells = new Map();
  let wide = 0;
  for (const letter of new Set(place.name.toUpperCase().replace('\n', ''))) {
    const w = c.measureText(letter).width;
    cells.set(letter, { w, at: wide, across: Math.ceil(w) + 16 });
    wide += Math.ceil(w) + 16;
  }
  image.width = wide;
  image.height = 1.5 * UNIT;
  c = image.getContext('2d');
  Object.assign(c, { font, textAlign: 'center', textBaseline: 'middle', lineJoin: 'round' });
  c.lineWidth = 9;
  c.strokeStyle = 'rgba(3,8,15,.5)';
  c.fillStyle = `color-mix(in oklab, ${SUBJECTS[place.group].color} 55%, white)`;
  for (const [letter, { at, across }] of cells) {
    c.strokeText(letter, at + across / 2, image.height / 2);
    c.fillText(letter, at + across / 2, image.height / 2);
  }
  return (place.sheet = { ready, image, cells });
}

// Write a name on the ground, letter by letter, so it bends with the globe. It stays
// level however the globe is turned. Sets the box that other names keep clear of.
export function writePlace(ctx, place, rotate, circle, { ratio, alpha, size: grown = 1, bright }) {
  const p = rotate(place.at);
  place.box = null;
  const seen = smooth((facing(circle, p.z) - 0.14) / 0.3) * alpha;
  if (seen < 0.02) return;
  const sheet = sheetFor(place);
  if (!sheet) return;
  const { x, y, r, eye } = circle;
  const size = grown * Math.min(34, Math.max(11.5, 0.062 * r));
  const part = size / UNIT;
  ctx.save();
  const box = { l: Infinity, r: -Infinity, t: Infinity, b: -Infinity };
  const lines = place.name.toUpperCase().split('\n');
  const spots = lines.flatMap((line, row) => {
    const letters = [...line];
    const wide = letters.map((l) => (sheet.cells.get(l).w + UNIT * 0.2) * part);
    const y = Math.max(-1, Math.min(1, p.y + ((row - (lines.length - 1) / 2) * size * 1.15) / r));
    const round = Math.max(0.35, Math.sqrt(1 - y * y));
    let turn = Math.atan2(p.x, p.z) - wide.reduce((a, b) => a + b, 0) / (2 * r * round);
    return letters.map((letter, i) => {
      const half = wide[i] / (2 * r * round);
      turn += 2 * half;
      const at = turn - half;
      return { letter, round, q: { x: round * Math.sin(at), y, z: round * Math.cos(at) } };
    });
  });
  for (const { letter, round, q } of spots) {
    if (facing(circle, q.z) < 0.03) continue;
    const k = lens(circle, q.z),
      bend = k / (eye - q.z);
    // How the ground runs east and south here, as it appears through the lens.
    const east = { x: q.z / round, y: 0, z: -q.x / round };
    const south = { x: (-q.y * q.x) / round, y: round, z: (-q.y * q.z) / round };
    const run = (e) => [k * e.x + q.x * bend * e.z, k * e.y + q.y * bend * e.z];
    const [a, b] = run(east),
      [c, d] = run(south);
    const px = x + q.x * r * k,
      py = y + q.y * r * k;
    ctx.setTransform(ratio * a, ratio * b, ratio * c, ratio * d, ratio * px, ratio * py);
    ctx.globalAlpha = seen * smooth(facing(circle, q.z) / 0.25) * (bright ? 1 : 0.9);
    const { at, across } = sheet.cells.get(letter);
    const [w, tall] = [across * part, sheet.image.height * part];
    ctx.drawImage(sheet.image, at, 0, across, sheet.image.height, -w / 2, -tall / 2, w, tall);
    const h = size * k * 0.6;
    box.l = Math.min(box.l, px - h);
    box.r = Math.max(box.r, px + h);
    box.t = Math.min(box.t, py - h);
    box.b = Math.max(box.b, py + h);
  }
  ctx.restore();
  if (box.r > box.l) place.box = box;
}
