function unit({ x, y, z, color }) {
  const d = Math.hypot(x, y, z);
  return d ? { x: x / d, y: y / d, z: z / d, color } : { x: 0, y: 0, z: 1, color };
}

// Where each concept sits on the globe. The aim is that distance means something: linked
// ideas side by side, and ideas a few links apart a short trip away. Every pair pulls or
// pushes toward the distance its links call for, in ever smaller moves, so a link can't
// get stranded across the globe. Pieces with no link between them only keep clear of each
// other. A flat surface can't fit it all, so some close neighbors still aren't linked.
const STEP = 0.2; // the angle one link should span, in radians
const APART = 0.25; // how much room separate pieces give each other
const LOCAL = 4; // past the halfway point, only pairs this many links apart are held together
const ROUNDS = 12;
const arranged = new WeakMap();
export function arrange(nodes) {
  if (arranged.has(nodes)) return arranged.get(nodes);
  const ids = [...nodes.keys()].sort();
  const n = ids.length;
  const index = new Map(ids.map((id, i) => [id, i]));
  const next = ids.map((id) =>
    [...nodes.get(id).edges.keys()].map((k) => index.get(k)).sort((a, b) => a - b),
  );
  let seed = 73;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const steps = new Uint8Array(n * n);
  let far = 1;
  for (let i = 0; i < n; i++) {
    const seen = [i];
    for (const a of seen)
      for (const b of next[a])
        if (b !== i && !steps[i * n + b]) {
          steps[i * n + b] = Math.min(255, steps[i * n + a] + 1);
          far = Math.max(far, steps[i * n + b]);
          seen.push(b);
        }
  }
  const at = new Float64Array(3 * n);
  for (let i = 0; i < n; i++) {
    const z = 2 * random() - 1,
      turn = 2 * Math.PI * random(),
      r = Math.sqrt(1 - z * z);
    at.set([r * Math.cos(turn), r * Math.sin(turn), z], 3 * i);
  }
  const pairs = new Uint32Array((n * (n - 1)) / 2);
  for (let i = 0, k = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs[k++] = i * n + j;
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const [first, last] = [(STEP * far) ** 2, 0.05 * STEP ** 2];
  for (let t = 0; t < ROUNDS; t++) {
    const rate = first * (last / first) ** (t / (ROUNDS - 1));
    for (const pair of pairs) {
      const i = 3 * Math.floor(pair / n),
        j = 3 * (pair % n),
        links = steps[pair];
      const x = at[i] - at[j],
        y = at[i + 1] - at[j + 1],
        z = at[i + 2] - at[j + 2];
      const chord = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const target = links ? STEP * links : APART;
      if (chord >= target && (!links || (links > LOCAL && t > ROUNDS / 2))) continue;
      const angle = 2 * Math.asin(Math.min(1, chord / 2));
      const move = (Math.min(1, rate / target ** 2) * (angle - target)) / (2 * angle);
      place(at, i, at[i] - x * move, at[i + 1] - y * move, at[i + 2] - z * move);
      place(at, j, at[j] + x * move, at[j + 1] + y * move, at[j + 2] + z * move);
    }
  }
  const result = new Map(
    ids.map((id, i) => [id, { x: at[3 * i], y: at[3 * i + 1], z: at[3 * i + 2] }]),
  );
  spread(ids, next, result);
  arranged.set(nodes, result);
  return result;
}
function place(at, i, x, y, z) {
  const d = Math.sqrt(x * x + y * y + z * z) || 1;
  at[i] = x / d;
  at[i + 1] = y / d;
  at[i + 2] = z / d;
}

// Even out crowded spots while the links hold.
function spread(ids, next, places) {
  const items = ids.map((id) => places.get(id));
  const gap = Math.min(1, Math.sqrt((4 * Math.PI) / Math.max(1, items.length)));
  const order = ids.map((_, i) => i);
  const forces = items.map(() => ({}));
  function push(i, j, weight) {
    const a = items[i],
      b = items[j];
    const x = a.x - b.x,
      y = a.y - b.y,
      z = a.z - b.z;
    const d = Math.sqrt(x * x + y * y + z * z);
    if (!d || (!weight && d >= gap)) return;
    const f = weight ? -weight * Math.max(0, 1 - gap / d) : 0.31 * (gap / d - 1);
    forces[i].x += f * x;
    forces[i].y += f * y;
    forces[i].z += f * z;
    forces[j].x -= f * x;
    forces[j].y -= f * y;
    forces[j].z -= f * z;
  }
  // Sweep along x to skip distant pairs.
  const rounds = 96;
  for (let t = 0; t < rounds; t++) {
    for (const f of forces) f.x = f.y = f.z = 0;
    order.sort((a, b) => items[a].x - items[b].x);
    for (const [k, i] of order.entries()) {
      for (let l = k + 1; l < order.length; l++) {
        const j = order[l];
        if (items[j].x - items[i].x >= gap) break;
        if (Math.abs(items[i].y - items[j].y) < gap) push(i, j, 0);
      }
    }
    for (const [i, near] of next.entries())
      for (const j of near) if (j > i) push(i, j, 0.15 * (1 - t / rounds / 2));
    for (const [i, p] of items.entries()) {
      const f = forces[i];
      const { x, y, z } = unit({ x: p.x + f.x, y: p.y + f.y, z: p.z + f.z });
      Object.assign(p, { x, y, z });
    }
  }
}

export function surface(nodes, points) {
  return new Map([...arrange(nodes)].map(([id, p]) => [id, { ...p, color: points.get(id).color }]));
}

// Rotate in screen coordinates. A horizontal drag always moves the
// front of the globe horizontally, even after crossing a pole.
export function turn(points, yaw, pitch) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cx = Math.cos(pitch),
    sx = Math.sin(pitch);
  const result = new Map();
  for (const [id, p] of points) {
    const x = p.x * cy + p.z * sy,
      z = p.z * cy - p.x * sy;
    result.set(id, { x, y: p.y * cx - z * sx, z: p.y * sx + z * cx, color: p.color });
  }
  return result;
}

export function face(points, id) {
  const p = points.get(id);
  return p ? turn(points, Math.atan2(-p.x, p.z), Math.atan2(p.y, Math.hypot(p.x, p.z))) : points;
}

// How far to turn so the picked concepts come round to the front, as the yaw and
// pitch turn() takes, or null when they already show as well as they can.
// One concept goes to the middle, but only when it isn't clearly in view, so
// picking a dot you can see never moves the globe. A group turns to the view
// that shows the most of it.
const SHOWN = 0.25;
export function towards(points, ids) {
  const group = [...ids].map((id) => points.get(id)).filter(Boolean);
  if (!group.length) return null;
  const shown = ({ x, y, z }) => group.filter((p) => p.x * x + p.y * y + p.z * z >= SHOWN).length;
  const sum = unit({
    x: group.reduce((s, p) => s + p.x, 0),
    y: group.reduce((s, p) => s + p.y, 0),
    z: group.reduce((s, p) => s + p.z, 0),
  });
  let best = { x: 0, y: 0, z: 1 },
    most = shown(best);
  for (const p of [sum, ...group]) {
    const count = shown(p);
    if (count > most) [best, most] = [p, count];
  }
  if (best.z === 1) return null;
  return [Math.atan2(-best.x, best.z), Math.atan2(best.y, Math.hypot(best.x, best.z))];
}

// How far to turn so a set of points sits around the middle, nearest the first ones
// listed twice. Any two points end up in view unless they are exactly opposite.
export function centered(points, ids) {
  const group = ids.map((id) => points.get(id));
  const mid = (k) => group.reduce((s, p) => s + p[k], 0);
  const { x, y, z } = unit({ x: mid('x'), y: mid('y'), z: mid('z') });
  return [Math.atan2(-x, z), Math.atan2(y, Math.hypot(x, z))];
}

// The zoom that spreads those points over about half the globe's usual width.
export function closeUp(points, ids) {
  const group = new Map(ids.map((id) => [id, points.get(id)]));
  const faced = turn(group, ...centered(points, ids)).values();
  const reach = Math.max(...[...faced].map((p) => (p.z > 0 ? Math.hypot(p.x, p.y) : 1)));
  return Math.min(2.6, Math.max(1, 0.5 / (reach || 1)));
}

// Unproject a pointer onto the front of the sphere. Rotate the grabbed
// surface point to the next pointer location by the shortest arc.
function grab(p, circle) {
  const x = (p.x - circle.x) / circle.r,
    y = (p.y - circle.y) / circle.r;
  return unit({ x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)) });
}
export function dragGlobe(points, circle, from, to) {
  const a = grab(from, circle),
    b = grab(to, circle);
  if (!a.z && !b.z) return turn(points, (to.x - from.x) / circle.r, (from.y - to.y) / circle.r);
  const u = a.y * b.z - a.z * b.y,
    v = a.z * b.x - a.x * b.z,
    w = a.x * b.y - a.y * b.x;
  const c = a.x * b.x + a.y * b.y + a.z * b.z;
  if (c < -0.99999999) return turn(points, Math.PI, 0);
  const result = new Map();
  for (const [id, { x, y, z, color }] of points) {
    // Rodrigues' rotation with the unnormalized axis a cross b.
    const d = (u * x + v * y + w * z) / (1 + c);
    result.set(id, {
      x: c * x + v * z - w * y + u * d,
      y: c * y + w * x - u * z + v * d,
      z: c * z + u * y - v * x + w * d,
      color,
    });
  }
  return result;
}

// Subdivide the shorter great-circle arc until projected segments are
// accurate to a fraction of a pixel. The very same segments handle clicks.
export function arcPoints(a, b, circle) {
  const path = [a];
  function split(p, q, depth) {
    const x = (p.x + q.x) / 2 - circle.x,
      y = (p.y + q.y) / 2 - circle.y,
      z = (p.z + q.z) / 2;
    const mag = Math.hypot(x / circle.r, y / circle.r, z);
    if (depth < 9 && mag > 1e-9 && Math.hypot(x, y) * (1 / mag - 1) > 0.35) {
      const m = { x: circle.x + x / mag, y: circle.y + y / mag, z: z / mag };
      split(p, m, depth + 1);
      split(m, q, depth + 1);
    } else path.push(q);
  }
  split(a, b, 0);
  return path;
}

export function disk(w, h, camera) {
  return {
    x: w / 2 + camera.panX,
    y: h / 2 + camera.panY,
    r: 0.465 * Math.min(w, h) * camera.zoom,
  };
}

// Orthographic projection gives the rim its natural foreshortening.
export function hemisphere(points, circle) {
  const out = [];
  for (const [id, p] of points) {
    if (p.z < 0) continue;
    const scale = circle.r;
    out.push({
      id,
      x: circle.x + p.x * scale,
      y: circle.y + p.y * scale,
      z: p.z,
      scale: 0.4 + 0.6 * p.z,
      color: p.color,
    });
  }
  return out.sort((a, b) => a.z - b.z);
}

// Earth-from-orbit lighting: a soft key light from the upper left, a dark limb,
// and a thin atmosphere just outside the rim.
export function shade(ctx, { x, y, r }) {
  ctx.globalAlpha = 1;
  const air = ctx.createRadialGradient(x, y, r * 0.96, x, y, r * 1.09);
  air.addColorStop(0, 'rgba(96, 170, 255, 0.28)');
  air.addColorStop(0.35, 'rgba(76, 140, 230, 0.12)');
  air.addColorStop(1, 'rgba(60, 110, 200, 0)');
  ctx.fillStyle = air;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.09, 0, Math.PI * 2);
  ctx.fill();

  const body = ctx.createRadialGradient(x - r * 0.38, y - r * 0.42, r * 0.05, x, y, r);
  body.addColorStop(0, '#1d3049');
  body.addColorStop(0.45, '#111d2d');
  body.addColorStop(0.82, '#0a121c');
  body.addColorStop(1, '#060a10');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(130, 190, 255, 0.35)';
  ctx.stroke();
}

// Rim light drawn over the marks so the sphere's edge reads as curved.
export function rim(ctx, { x, y, r }) {
  const edge = ctx.createRadialGradient(x, y, r * 0.8, x, y, r);
  edge.addColorStop(0, 'rgba(4, 7, 12, 0)');
  edge.addColorStop(1, 'rgba(4, 7, 12, 0.55)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = edge;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Build a rotation that carries the globe's rest frame to the current view,
// from two reference marks. Rotations keep angles, so one frame is enough.
function frame(a, b) {
  const e1 = unit(a);
  const d = b.x * e1.x + b.y * e1.y + b.z * e1.z;
  const e2 = unit({ x: b.x - d * e1.x, y: b.y - d * e1.y, z: b.z - d * e1.z });
  const e3 = {
    x: e1.y * e2.z - e1.z * e2.y,
    y: e1.z * e2.x - e1.x * e2.z,
    z: e1.x * e2.y - e1.y * e2.x,
  };
  return [e1, e2, e3];
}
export function orientation(rest, view, [a, b]) {
  const from = frame(rest.get(a), rest.get(b));
  const to = frame(view.get(a), view.get(b));
  return (p) => {
    const k = from.map((e) => p.x * e.x + p.y * e.y + p.z * e.z);
    return {
      x: k[0] * to[0].x + k[1] * to[1].x + k[2] * to[2].x,
      y: k[0] * to[0].y + k[1] * to[1].y + k[2] * to[2].y,
      z: k[0] * to[0].z + k[1] * to[1].z + k[2] * to[2].z,
    };
  };
}

// Faint latitude and longitude lines that turn with the globe.
// `steps` is how many short straight pieces make up each line; a small globe needs fewer.
// `strength` fades the whole grid.
export function graticule(ctx, { x, y, r }, rotate, steps = 144, strength = 1) {
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = 'rgb(140, 190, 255)';
  const lines = [];
  for (let lat = -60; lat <= 60; lat += 30) lines.push((t) => [lat, t * 360 - 180]);
  for (let lon = 0; lon < 180; lon += 30) lines.push((t) => [t * 360 - 180, lon]);
  for (const line of lines) {
    let prev = null;
    for (let i = 0; i <= steps; i++) {
      const [lat, lon] = line(i / steps).map((v) => (v * Math.PI) / 180);
      const p = rotate({
        x: Math.cos(lat) * Math.sin(lon),
        y: -Math.sin(lat),
        z: Math.cos(lat) * Math.cos(lon),
      });
      if (prev && prev.z > 0 && p.z > 0) {
        ctx.globalAlpha = 0.15 * strength * Math.min(prev.z, p.z) ** 0.6;
        ctx.beginPath();
        ctx.moveTo(x + prev.x * r, y + prev.y * r);
        ctx.lineTo(x + p.x * r, y + p.y * r);
        ctx.stroke();
      }
      prev = p;
    }
  }
}

// A sparse, fixed field of dim stars so the void has depth.
export function stars(ctx, width, height) {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const count = Math.round((width * height) / 9000);
  ctx.fillStyle = '#cfe0ff';
  for (let i = 0; i < count; i++) {
    const px = random() * width,
      py = random() * height,
      size = random() < 0.92 ? 0.6 : 1.1;
    ctx.globalAlpha = 0.12 + 0.35 * random();
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }
}
