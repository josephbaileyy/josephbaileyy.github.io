// Use the same graph and colors as the volume. Relax on the unit sphere
// so depth never stacks unrelated neighborhoods on top of each other.
function unit({ x, y, z, color }) {
  const d = Math.hypot(x, y, z);
  return d ? { x: x / d, y: y / d, z: z / d, color } : { x: 0, y: 0, z: 1, color };
}

export function surface(nodes, points) {
  const ids = [...points.keys()].sort();
  const items = ids.map((id) => unit(points.get(id)));
  const index = new Map(ids.map((id, i) => [id, i]));
  const pairs = ids.flatMap((id, i) =>
    [...nodes.get(id).edges.keys()]
      .sort()
      .filter((k) => k > id)
      .map((k) => [i, index.get(k)]),
  );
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
  // Sweep along x to skip distant pairs. Cool the springs first so
  // even hubs keep a small amount of space between adjacent marks.
  for (let t = 0; t < 96; t++) {
    for (const f of forces) f.x = f.y = f.z = 0;
    order.sort((a, b) => items[a].x - items[b].x);
    for (const [k, i] of order.entries()) {
      for (let l = k + 1; l < order.length; l++) {
        const j = order[l];
        if (items[j].x - items[i].x >= gap) break;
        if (Math.abs(items[i].y - items[j].y) < gap) push(i, j, 0);
      }
    }
    for (const [i, j] of pairs) push(i, j, 0.024 * (1 - t / 96));
    for (const [i, p] of items.entries()) {
      const f = forces[i];
      items[i] = unit({ x: p.x + f.x, y: p.y + f.y, z: p.z + f.z, color: p.color });
    }
  }
  return new Map(ids.map((id, i) => [id, items[i]]));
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

export function shade(ctx, { x, y, r }) {
  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.38, 0, x, y, r);
  g.addColorStop(0, '#28465c');
  g.addColorStop(0.57, '#152e43');
  g.addColorStop(0.88, '#0b192b');
  g.addColorStop(1, '#050b14');
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#42667e';
  ctx.stroke();
}
