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

// A temporary reading arrangement. Keep cyclic order around the focus,
// separate spokes, and bring even antipodal connections to the front.
// Routes follow their actual traversal order. Never change the base map.
export function inspect(points, nodes, id, route, group) {
  if (group) {
    // Fold the whole sphere into a front cap for scattered course topics.
    const view = new Map(points);
    for (const key of group) {
      const p = points.get(key);
      const a = Math.acos(Math.max(-1, Math.min(1, p.z))) * 0.43;
      const b = Math.atan2(p.y, p.x);
      view.set(key, {
        x: Math.sin(a) * Math.cos(b),
        y: Math.sin(a) * Math.sin(b),
        z: Math.cos(a),
        color: p.color,
      });
    }
    return view;
  }
  if (!id) return points;
  const view = face(points, id);
  const n = nodes.get(id);
  const angle = (k) => Math.atan2(view.get(k).y, view.get(k).x);
  const list = route.length
    ? route
    : [...n.edges.keys(), ...n.together.keys()].sort((a, b) => angle(a) - angle(b));
  for (const [i, k] of list.entries()) {
    const a = route.length
      ? Math.PI * (1 + (2 * i) / list.length)
      : ((i + 0.5) * 2 * Math.PI) / list.length - Math.PI;
    const r = route.length ? 0.84 : 0.83;
    view.set(k, {
      x: r * Math.cos(a),
      y: r * Math.sin(a),
      z: Math.sqrt(1 - r * r),
      color: view.get(k).color,
    });
  }
  return view;
}

export function disk(w, h, camera) {
  return {
    x: w / 2 + camera.panX,
    y: h / 2 + camera.panY,
    r: 0.465 * Math.min(w, h) * camera.zoom,
  };
}

// Lambert equal-area projection of only the visible hemisphere. Orthographic
// projection would compress an entire band of points into the silhouette.
export function hemisphere(points, circle) {
  const out = [];
  for (const [id, p] of points) {
    if (p.z < 0) continue;
    const scale = circle.r / Math.sqrt(1 + p.z);
    out.push({
      id,
      x: circle.x + p.x * scale,
      y: circle.y + p.y * scale,
      z: p.z,
      scale: 0.65 + 0.35 * p.z,
      color: p.color,
    });
  }
  return out.sort((a, b) => a.z - b.z);
}

export function shade(ctx, { x, y, r }) {
  const g = ctx.createRadialGradient(x - r * 0.23, y - r * 0.32, 0, x, y, r);
  g.addColorStop(0, '#192e42');
  g.addColorStop(0.74, '#102033');
  g.addColorStop(0.96, '#0b1727');
  g.addColorStop(1, '#122638');
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#365169';
  ctx.stroke();
}
