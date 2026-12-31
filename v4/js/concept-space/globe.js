function unit({ x, y, z, color }) {
  const d = Math.hypot(x, y, z);
  return d ? { x: x / d, y: y / d, z: z / d, color } : { x: 0, y: 0, z: 1, color };
}

// Where each concept sits on the globe. The aim is that distance means something: linked
// ideas side by side, and ideas a few links apart a short trip away. Every pair pulls or
// pushes toward the distance its links call for, in ever smaller moves, so a link can't
// get stranded across the globe. Pieces with no link between them only keep clear of each
// other. A flat surface can't fit it all, so some close neighbors still aren't linked.
//
// The most telling ideas find their places this way first. The rest settle beside the ideas
// they link to, so a record with many more details opens nearly as fast.
const STEP = 0.24; // the angle one link should span, in radians
const APART = 0.3; // how much room separate pieces give each other
const LOCAL = 4; // past the halfway point, only pairs this many links apart are held together
const ROUNDS = 12;
const CORE = 420;

// How wide each idea's own patch is, up to 1. A course has ground for about GROUND ideas, and
// one written down in more detail shares that same ground out among more of them. So a
// subject's land shows how much of it was studied, not how finely it was noted.
const GROUND = 28;
const measured = new WeakMap();
export function rooms(nodes) {
  if (measured.has(nodes)) return measured.get(nodes);
  const size = new Map();
  for (const n of nodes.values())
    for (const o of n.offerings) size.set(o.key, (size.get(o.key) ?? 0) + 1);
  const share = (o) => Math.min(1, Math.sqrt(GROUND / size.get(o.key)));
  const result = new Map(
    [...nodes].map(([id, n]) => [id, n.offerings.length ? Math.max(...n.offerings.map(share)) : 1]),
  );
  measured.set(nodes, result);
  return result;
}

const arranged = new WeakMap();
// Working out the places takes a phone a second or more, and untangling the lines after
// that (untangle.js) takes longer still. So the page is sent the places ready made: three
// whole numbers an idea, in the record's own order. `pack` writes that list and `unpack`
// takes it. A list that doesn't fit is left alone, and the page makes do with `arrange`.
const FINE = 1e4;
export function pack(nodes, places = arrange(nodes)) {
  return [...nodes.keys()].flatMap((id) => {
    const { x, y, z } = places.get(id);
    return [x, y, z].map((v) => Math.round(v * FINE));
  });
}
export function unpack(nodes, list) {
  if (list?.length !== 3 * nodes.size) return;
  arranged.set(
    nodes,
    new Map(
      [...nodes.keys()].map((id, i) => [
        id,
        unit({ x: list[3 * i], y: list[3 * i + 1], z: list[3 * i + 2] }),
      ]),
    ),
  );
}
export function arrange(nodes) {
  if (arranged.has(nodes)) return arranged.get(nodes);
  const room = rooms(nodes);
  // The core comes first: ideas with recorded work, then the ones with most ground and links.
  const rank = (id) =>
    (nodes.get(id).entries.length ? 100 : 0) + 10 * room.get(id) + nodes.get(id).edges.size / 10;
  const ids = [...nodes.keys()].sort().sort((a, b) => rank(b) - rank(a));
  const n = Math.min(CORE, ids.length);
  const index = new Map(ids.map((id, i) => [id, i]));
  const next = ids.map((id) =>
    [...nodes.get(id).edges.keys()].map((k) => index.get(k)).sort((a, b) => a - b),
  );
  let seed = 73;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const wide = ids.map((id) => room.get(id));
  // The shortest way between every two core ideas, in links. One between details is shorter.
  // Lengths are whole tenths, so a queue for each length keeps them in order.
  const steps = new Uint8Array(n * n);
  const cost = next.map((near, a) =>
    near.map((b) => Math.max(1, Math.round(5 * (wide[a] + wide[b])))),
  );
  const reach = new Uint16Array(ids.length);
  let far = 1;
  for (let i = 0; i < n; i++) {
    const queues = [[i]];
    let left = n;
    reach.fill(65535);
    reach[i] = 0;
    for (let d = 0; d < queues.length && left; d++)
      for (const a of queues[d] ?? []) {
        if (reach[a] !== d) continue;
        if (a < n) {
          steps[i * n + a] = Math.min(255, d);
          far = Math.max(far, d / 10);
          left--;
        }
        for (let k = 0; k < next[a].length; k++) {
          const b = next[a][k],
            to = d + cost[a][k];
          if (to < reach[b]) (queues[(reach[b] = to)] ??= []).push(b);
        }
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
        links = steps[pair] / 10;
      const x = at[i] - at[j],
        y = at[i + 1] - at[j + 1],
        z = at[i + 2] - at[j + 2];
      const chord = Math.sqrt(x * x + y * y + z * z) || 1e-6;
      const target = links ? STEP * links : (APART * (wide[i / 3] + wide[j / 3])) / 2;
      if (chord >= target && (!links || (links > LOCAL && t > ROUNDS / 2))) continue;
      const angle = 2 * Math.asin(Math.min(1, chord / 2));
      const move = (Math.min(1, rate / target ** 2) * (angle - target)) / (2 * angle);
      place(at, i, at[i] - x * move, at[i + 1] - y * move, at[i + 2] - z * move);
      place(at, j, at[j] + x * move, at[j + 1] + y * move, at[j + 2] + z * move);
    }
  }
  const items = ids.map((_, i) => i < n && { x: at[3 * i], y: at[3 * i + 1], z: at[3 * i + 2] });
  settle(items, next, random);
  const result = new Map(ids.map((id, i) => [id, items[i]]));
  spread(ids, next, result, wide);
  arranged.set(nodes, result);
  return result;
}
function place(at, i, x, y, z) {
  const d = Math.sqrt(x * x + y * y + z * z) || 1;
  at[i] = x / d;
  at[i + 1] = y / d;
  at[i + 2] = z / d;
}

// The rest start in the middle of the ideas they link to, working out from the core.
function settle(items, next, random) {
  const beside = (near) => {
    const p = { x: 0, y: 0, z: 0 };
    for (const q of near) for (const k of ['x', 'y', 'z']) p[k] += q[k];
    for (const k of ['x', 'y', 'z']) p[k] = p[k] / (near.length || 1) + 0.06 * (random() - 0.5);
    return unit(p);
  };
  let waiting = items.flatMap((p, i) => (p ? [] : [i]));
  while (waiting.length) {
    const ready = waiting
      .map((i) => [i, next[i].map((j) => items[j]).filter(Boolean)])
      .filter(([, near]) => near.length);
    // A piece with no link to the core starts anywhere.
    if (!ready.length) ready.push([waiting[0], []]);
    for (const [i, p] of ready.map(([i, near]) => [i, beside(near)])) items[i] = p;
    waiting = waiting.filter((i) => !items[i]);
  }
}

// Even out crowded spots while the links hold.
function spread(ids, next, places, wide) {
  const n = ids.length;
  const gap = Math.min(
    1,
    Math.sqrt(
      (4 * Math.PI) /
        Math.max(
          1,
          wide.reduce((s, r) => s + r * r, 0),
        ),
    ),
  );
  const most = Math.max(...wide);
  const at = new Float64Array(3 * n),
    force = new Float64Array(3 * n);
  for (const [i, id] of ids.entries()) {
    const p = places.get(id);
    at.set([p.x, p.y, p.z], 3 * i);
  }
  const order = ids.map((_, i) => i);
  function push(i, j, weight) {
    const a = 3 * i,
      b = 3 * j;
    const x = at[a] - at[b],
      y = at[a + 1] - at[b + 1],
      z = at[a + 2] - at[b + 2];
    const own = (gap * (wide[i] + wide[j])) / 2;
    const d = x * x + y * y + z * z;
    if (!d || (!weight && d >= own * own)) return;
    const f = weight
      ? -weight * Math.max(0, 1 - own / Math.sqrt(d))
      : 0.31 * (own / Math.sqrt(d) - 1);
    force[a] += f * x;
    force[a + 1] += f * y;
    force[a + 2] += f * z;
    force[b] -= f * x;
    force[b + 1] -= f * y;
    force[b + 2] -= f * z;
  }
  // Sweep along x to skip distant pairs. Little moves in a few rounds, so the pairs that
  // are near, or could soon be, serve for the next few too.
  const rounds = 96,
    again = 8,
    slack = 0.35 * gap;
  let close = [];
  for (let t = 0; t < rounds; t++) {
    force.fill(0);
    if (t % again === 0) {
      close = [];
      order.sort((a, b) => at[3 * a] - at[3 * b]);
      for (let k = 0; k < n; k++) {
        const i = order[k],
          reach = (gap * (wide[i] + most)) / 2 + slack,
          x = at[3 * i] + reach,
          y = at[3 * i + 1],
          z = at[3 * i + 2];
        for (let l = k + 1; l < n; l++) {
          const j = order[l],
            b = 3 * j;
          if (at[b] >= x) break;
          const own = (gap * (wide[i] + wide[j])) / 2 + slack;
          if (Math.abs(y - at[b + 1]) < own && Math.abs(z - at[b + 2]) < own) close.push(i, j);
        }
      }
    }
    for (let k = 0; k < close.length; k += 2) push(close[k], close[k + 1], 0);
    for (let i = 0; i < n; i++)
      for (const j of next[i]) if (j > i) push(i, j, 0.15 * (1 - t / rounds / 2));
    for (let i = 0; i < n; i++) {
      // Many links at once would throw a hub about, so each of its links pulls less.
      const k = Math.min(1, 8 / (next[i].length || 1)),
        a = 3 * i;
      place(
        at,
        a,
        at[a] + k * force[a],
        at[a + 1] + k * force[a + 1],
        at[a + 2] + k * force[a + 2],
      );
    }
  }
  for (const [i, id] of ids.entries())
    Object.assign(places.get(id), { x: at[3 * i], y: at[3 * i + 1], z: at[3 * i + 2] });
}

export function surface(nodes, color = () => '#fff') {
  return new Map([...arrange(nodes)].map(([id, p]) => [id, { ...p, color: color(nodes.get(id)) }]));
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
export function towards(points, ids, least = SHOWN) {
  const group = [...ids].map((id) => points.get(id)).filter(Boolean);
  if (!group.length) return null;
  const shown = ({ x, y, z }) => group.filter((p) => p.x * x + p.y * y + p.z * z >= least).length;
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

// How far to turn so a place seen now comes to the middle.
export const toMiddle = ({ x, y, z }) => [Math.atan2(-x, z), Math.atan2(y, Math.hypot(x, z))];

// How far to turn so two places on the globe both show, midway between them, or only the
// second one when they are too far apart to share a side.
export function between(a, b) {
  const near = a.x * b.x + a.y * b.y + a.z * b.z > -0.17;
  return toMiddle(near ? { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z } : b);
}

// How much larger something at depth z is drawn. Without an `eye` the globe is seen from
// infinitely far away and every depth has one size. With one, the front comes closer and
// the back recedes, while the outline stays exactly on the circle.
export const lens = ({ eye }, z) => (eye ? Math.sqrt(eye * eye - 1) / (eye - z) : 1);
// The depth of the outline, and how far past it a point has come round, from 0 to 1.
export const horizon = ({ eye }) => (eye ? 1 / eye : 0);
export const facing = (circle, z) => (z - horizon(circle)) / (1 - horizon(circle));

// Unproject a pointer onto the front of the sphere. Rotate the grabbed
// surface point to the next pointer location by the shortest arc.
export function grab(p, circle) {
  const x = (p.x - circle.x) / circle.r,
    y = (p.y - circle.y) / circle.r;
  const { eye } = circle;
  if (!eye) return unit({ x, y, z: Math.sqrt(Math.max(0, 1 - x * x - y * y)) });
  const q = Math.hypot(x, y);
  if (q >= 1) {
    const edge = Math.sqrt(1 - 1 / (eye * eye)) / q;
    return { x: x * edge, y: y * edge, z: 1 / eye, outside: true };
  }
  // Where the line of sight first meets the sphere.
  const f = Math.sqrt(eye * eye - 1),
    a = 1 + (q * q) / (f * f);
  const t = (eye - Math.sqrt(Math.max(0, eye * eye - a * f * f))) / a;
  return unit({ x: (x * t) / f, y: (y * t) / f, z: eye - t });
}
export function dragGlobe(points, circle, from, to) {
  const a = grab(from, circle),
    b = grab(to, circle);
  if ((!a.z && !b.z) || (a.outside && b.outside))
    return turn(points, (to.x - from.x) / circle.r, (from.y - to.y) / circle.r);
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

// An arc between two marks, seen through the lens. It can rise above the surface on the
// way: `lift` is how high it climbs for each radian it spans.
export function bow(a, b, circle, lift = 0) {
  const dot = Math.min(1, Math.max(-1, a.u.x * b.u.x + a.u.y * b.u.y + a.u.z * b.u.z));
  const angle = Math.acos(dot),
    sin = Math.sin(angle) || 1;
  const steps = Math.max(2, Math.min(40, Math.ceil((angle * circle.r) / (lift ? 9 : 14))));
  const path = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = angle < 1e-4 ? 1 - t : Math.sin((1 - t) * angle) / sin,
      q = angle < 1e-4 ? t : Math.sin(t * angle) / sin;
    const out = 1 + lift * angle * 4 * t * (1 - t);
    const z = (a.u.z * p + b.u.z * q) * out,
      k = out * circle.r * lens(circle, z);
    path.push({
      // How far round the ground below it is, so the part behind the globe can be hidden.
      z: z / out,
      x: circle.x + (a.u.x * p + b.u.x * q) * k,
      y: circle.y + (a.u.y * p + b.u.y * q) * k,
    });
  }
  return path;
}

export function disk(w, h, camera, { eye, fit = 1 } = {}) {
  const circle = {
    x: w / 2 + camera.panX,
    y: h / 2 + camera.panY,
    r: 0.465 * fit * Math.min(w, h) * camera.zoom,
  };
  if (eye) circle.eye = eye;
  return circle;
}

// The side facing the viewer, from the rim forward. `z` runs from 0 at the outline to 1.
export function hemisphere(points, circle) {
  const out = [];
  for (const [id, p] of points) {
    if (p.z < horizon(circle)) continue;
    const k = lens(circle, p.z),
      scale = circle.r * k,
      z = facing(circle, p.z);
    out.push({
      id,
      x: circle.x + p.x * scale,
      y: circle.y + p.y * scale,
      z,
      scale: 0.4 + 0.6 * z,
      color: p.color,
      // How much the lens enlarges it, and its place on the unit sphere.
      k,
      u: p,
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
