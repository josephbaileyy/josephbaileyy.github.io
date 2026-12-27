import {
  arrange,
  surface,
  face,
  hemisphere,
  towards,
  centered,
  closeUp,
  disk,
  dragGlobe,
  arcPoints,
  turn,
  shade,
  rim,
  graticule,
  orientation,
  stars,
} from './globe.js';
// The embedding depends only on the undirected, reviewed graph. Positions
// are a view: never written to the ledger, inferred from evidence or courses.
export function embed(nodes) {
  const ids = [...nodes.keys()].sort();
  const index = new Map(ids.map((id, i) => [id, i]));
  const adjacent = ids.map((id) =>
    [...nodes.get(id).edges.keys()].map((k) => index.get(k)).sort((a, b) => a - b),
  );
  const n = ids.length;
  if (!n) return new Map();
  const points = new Map();
  let seed = 73;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  // Use stable starting points independent of input file order.
  const pos = new Float64Array(3 * n),
    force = new Float64Array(3 * n),
    velocity = new Float64Array(3 * n);
  const extent = Math.cbrt(n);
  for (let i = 0; i < pos.length; i++) pos[i] = (random() - 0.5) * extent;
  function pair(i, j, spring, weight) {
    const x = pos[i] - pos[j],
      y = pos[i + 1] - pos[j + 1],
      z = pos[i + 2] - pos[j + 2];
    const d2 = 0.06 + x * x + y * y + z * z;
    const f = spring ? 0.12 * (1 / Math.sqrt(d2) - 1) : weight / (d2 * Math.sqrt(d2));
    force[i] += x * f;
    force[i + 1] += y * f;
    force[i + 2] += z * f;
    force[j] -= x * f;
    force[j + 1] -= y * f;
    force[j + 2] -= z * f;
  }
  // Exact springs. Estimate repulsion with fresh pairs at each step rather
  // than materializing every possible pair. Weak gravity stops islands drifting.
  const samples = Math.min(n, 16);
  const rounds = 260;
  for (let t = 0; t < rounds; t++) {
    force.fill(0);
    for (let i = 0; i < n; i++) {
      for (const j of adjacent[i]) if (j > i) pair(i * 3, j * 3, true);
      for (let s = 0; s < samples; s++)
        pair(i * 3, Math.floor(random() * n) * 3, false, (0.055 * n) / (2 * samples));
    }
    const cool = (1 - t / rounds) ** 1.4;
    for (let i = 0; i < pos.length; i++) {
      velocity[i] = velocity[i] * 0.72 + (force[i] - 0.009 * pos[i]) * cool;
      pos[i] += Math.max(-0.3, Math.min(0.3, velocity[i]));
    }
  }
  // Color comes from the place on the globe, smoothed through the links, so similar
  // neighborhoods get similar colors. It stays put when the camera turns.
  const globe = arrange(nodes);
  let signal = Float64Array.from(ids.flatMap((id) => Object.values(globe.get(id))));
  for (let pass = 0; pass < 3; pass++) {
    const prev = signal;
    signal = prev.map((x, i) => {
      const neighbors = adjacent[Math.floor(i / 3)];
      return neighbors.length
        ? 0.5 *
            (x + neighbors.reduce((sum, j) => sum + prev[3 * j + (i % 3)], 0) / neighbors.length)
        : x;
    });
  }
  let max = 0;
  for (let i = 0; i < n; i++) max = Math.max(max, Math.hypot(...pos.subarray(i * 3, i * 3 + 3)));
  for (let i = 0; i < n; i++) {
    const [x, y, z] = pos.subarray(i * 3, i * 3 + 3).map((v) => v / (max || 1));
    const [a, b, c] = signal.subarray(i * 3, i * 3 + 3);
    const hue = 210 + (Math.atan2(b, a) * 180) / Math.PI;
    const chroma = Math.min(0.15, 0.03 + 0.26 * Math.hypot(a, b));
    const color = adjacent[i].length
      ? 'oklch(' + (80 + c * 12) + '% ' + chroma + ' ' + hue + ')'
      : '#b8c5d6';
    points.set(ids[i], { x, y, z, color });
  }
  return points;
}

export function evidence(n) {
  const count = n.entries.length;
  const independent = n.entries.some((e) => e.kind === 'demonstrated' || e.kind === 'retained');
  const applied = n.entries.some((e) => e.kind === 'applied');
  return { count, independent, applied, radius: Math.sqrt(6 + 33 * count) };
}

export function project(points, width, height, camera) {
  const { yaw, pitch, zoom, panX, panY } = camera;
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cx = Math.cos(pitch),
    sx = Math.sin(pitch);
  const visible = [];
  const unit = 0.475 * Math.min(width, height) * zoom;
  for (const [id, p] of points) {
    const x = p.x * cy + p.z * sy,
      z0 = p.z * cy - p.x * sy;
    const y = p.y * cx - z0 * sx,
      z = p.y * sx + z0 * cx;
    const scale = 1 / (1 - z * 0.28);
    const u = width / 2 + panX + x * unit * scale,
      v = height / 2 + panY + y * unit * scale;
    visible.push({ id, x: u, y: v, z, scale, color: p.color });
  }
  return visible.sort((a, b) => a.z - b.z);
}

export const homeCamera = () => ({ yaw: -0.5, pitch: 0, zoom: 1, panX: 0, panY: 0 });

// The nearest mark wins a crowded screen cell. Keep all documented,
// selected and directly highlighted points, even when superimposed.
// Panning and zooming only change the projection, never the embedding.
export function resolveDetail(projected) {
  const cells = new Set();
  const diameter = 2 * Math.sqrt(6);
  const cell = (p) => Math.floor(p.x / diameter) + ',' + Math.floor(p.y / diameter);
  for (const p of projected) if (p.count || p.important || p.member) cells.add(cell(p));
  for (let i = projected.length - 1; i >= 0; i--) {
    const p = projected[i],
      k = cell(p);
    p.hidden = !p.count && !p.important && !p.member && cells.has(k);
    cells.add(k);
  }
  return projected.filter((p) => !p.hidden);
}

// Pick labels by projected screen space, so detailed neighborhoods resolve
// continuously as they grow. Never hide a selected point for its depth.
export function placeLabels(points, width, height, measure, zoom, avoid = null, bare = false) {
  const boxes = [],
    labels = [];
  const ordered = points
    .filter((p) => p.priority > 0 && p.x > 0 && p.x < width && p.y > 0 && p.y < height)
    .sort((a, b) => b.priority - a.priority || b.z - a.z);
  const obstacles = ordered.filter((p) => p.count || p.important);
  const max = Math.max(1, Math.round((width * height * Math.sqrt(zoom)) / 65000));
  for (const p of ordered) {
    if (!p.important && labels.length >= max) break;
    const w = Math.max(10, Math.min(width - 20, measure(p.name) + 10)),
      h = 22;
    const margin = p.radius + 4;
    const x = Math.max(8, Math.min(width - w - 8, p.x - w / 2));
    const ways = [
      [x, p.y + margin],
      [x, p.y - h - margin],
      [p.x + margin, p.y - h / 2],
      [p.x - w - margin, p.y - h / 2],
    ];
    if (p.outward) {
      // Prefer the side away from the central spokes.
      const [dx, dy] = p.outward;
      ways.unshift([
        x + Math.sign(dx) * Math.min(w / 2, Math.abs(dx)),
        p.y + (dy >= 0 ? margin : -h - margin),
      ]);
      ways.sort(([a, b], [c, d]) => (c - a) * dx + (d - b) * dy);
    }
    for (const [l, t] of ways) {
      if (l < 5 || l + w > width - 5 || t < 4 || t + h > height - 5) continue;
      // The page's own controls sit in the corners, except during the game.
      if (
        !bare &&
        ((t < 90 && l < 180) ||
          (t < 45 && l < 390) ||
          (t + h > height - 70 && (l < 320 || l + w > width - 160)))
      )
        continue;
      // Leave out names that would run under an open panel.
      if (avoid && l < avoid.r && l + w > avoid.l && t < avoid.b && t + h > avoid.t) continue;
      if (boxes.some((b) => b.l < l + w + 6 && b.r > l - 6 && b.t < t + h + 5 && b.b > t - 5))
        continue;
      if (
        !p.focus &&
        !p.lead &&
        !p.end &&
        obstacles.some(
          (q) =>
            q !== p &&
            q.x + q.radius > l &&
            q.x - q.radius < l + w &&
            q.y + q.radius > t &&
            q.y - q.radius < t + h,
        )
      )
        continue;
      boxes.push({ l, t, r: l + w, b: t + h });
      labels.push({ p, l, t, w, h });
      break;
    }
  }
  return labels;
}

export function connectionAt(lines, x, y) {
  let best = null,
    distance = 4;
  for (const [a, b, from = a.id, to = b.id] of lines) {
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const t = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy);
    if (!(t >= 0 && t <= 1)) continue;
    const d = Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
    if (d < distance) {
      best = [from, to];
      distance = d;
    }
  }
  return best;
}

// Experimental look: 'orbs' drops the drawn globe and lets lit, spherical marks
// imply the surface. 'globe' is the lit globe with graticule. Try either with
// ?look=orbs or ?look=globe; change DEFAULT_LOOK to switch for everyone.
const DEFAULT_LOOK = 'orbs';
const LIGHT = (() => {
  const v = [-0.45, -0.55, 0.7];
  const d = Math.hypot(...v);
  return v.map((x) => x / d);
})();

export function createMap(canvas, nodes, points, select, describe, explain, locate, panel) {
  const look =
    new URLSearchParams(globalThis.location?.search).get('look') === 'globe' ||
    (DEFAULT_LOOK === 'globe' &&
      new URLSearchParams(globalThis.location?.search).get('look') !== 'orbs')
      ? 'globe'
      : 'orbs';
  const orbs = look === 'orbs';
  const ctx = canvas.getContext('2d');
  const edges = [];
  const metrics = new Map();
  for (const [id, n] of nodes) {
    metrics.set(id, evidence(n));
    for (const key of n.edges.keys()) if (id < key) edges.push([id, key]);
  }
  const showWork = [...metrics.values()].some((m) => m.count);
  // The globe opens on the most recorded concept that has a neighborhood around it.
  const settled = [...nodes.keys()].filter((id) => nodes.get(id).edges.size > 2);
  const anchor = (settled.length ? settled : [...nodes.keys()]).sort(
    (a, b) =>
      metrics.get(b).count - metrics.get(a).count ||
      nodes.get(b).edges.size - nodes.get(a).edges.size,
  )[0];
  const globe = face(surface(nodes, points), anchor);
  // Two well-separated marks pin the globe's rotation for the graticule.
  const reference = [
    anchor,
    [...globe.keys()].reduce((best, id) => {
      const a = globe.get(anchor),
        dot = (k) => Math.abs(a.x * globe.get(k).x + a.y * globe.get(k).y + a.z * globe.get(k).z);
      return dot(id) < dot(best) ? id : best;
    }),
  ];
  let globeMode = true,
    view = globe,
    lines = [],
    link = null;
  let camera = homeCamera(),
    hover = null,
    focus = null,
    route = [],
    group = null,
    game = null,
    projected = [],
    labels = [],
    frame = 0,
    turning = 0,
    painted = false;
  const pointers = new Map();
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  // Bring picked concepts round from the far side. The turn is gradual, so it reads
  // as the same globe, but instant on load and with reduced motion.
  function bring(ids, find = towards, close = camera.zoom) {
    const angles = globeMode && find(view, ids);
    if (!angles) return false;
    const start = view,
      { panX, panY, zoom } = camera,
      began = globalThis.performance.now(),
      still =
        !painted ||
        (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true);
    const step = (now) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - began) / 700));
      const k = t * t * (3 - 2 * t);
      view = turn(start, angles[0] * k, angles[1] * k);
      camera.panX = panX * (1 - k);
      camera.panY = panY * (1 - k);
      camera.zoom = zoom + (close - zoom) * k;
      turning = t < 1 ? requestAnimationFrame(step) : 0;
      schedule();
    };
    step(began);
    return true;
  }
  function stopTurning() {
    if (turning) cancelAnimationFrame(turning);
    turning = 0;
  }
  function paint() {
    frame = 0;
    painted = true;
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height || !ctx) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(width * ratio) ||
      canvas.height !== Math.round(height * ratio)
    ) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const asking = game && !game.ends.length;
    const reading = focus || group || (game && !asking);
    const active = reading ? focus : hover || focus;
    lines = [];
    const highlightGroup = group && !active;
    const path = new Set(game ? [...route, ...game.ends, ...game.trail] : route);
    const nearby = new Set(game?.ways ?? nodes.get(active)?.edges.keys());
    const shared = game ? new Map() : nodes.get(active)?.together;

    const circle = disk(width, height, camera);
    stars(ctx, width, height);
    if (globeMode && !orbs) {
      shade(ctx, circle);
      graticule(ctx, circle, orientation(globe, view, reference));
    }
    const all = globeMode ? hemisphere(view, circle) : project(points, width, height, camera);
    const byId = new Map(all.map((p) => [p.id, p]));
    const zoom = camera.zoom;
    const center = byId.get(focus);
    if (locate && reading) {
      const target = view.get(focus);
      let hint = '';
      if (focus && globeMode && target.z < 0) {
        const directions = [
          'left',
          'up and left',
          'up',
          'up and right',
          'right',
          'down and right',
          'down',
          'down and left',
        ];
        const direction =
          directions[(Math.round((Math.atan2(target.y, target.x) * 4) / Math.PI) + 8) % 8];
        hint = 'On the far side · Drag ' + direction;
      } else if (
        center &&
        (center.x < 0 || center.y < 0 || center.x > width || center.y > height)
      ) {
        hint = 'Outside the view · Zoom out or pan';
      } else if (group && globeMode && ![...group].some((id) => byId.has(id))) {
        hint = 'On the far side · Rotate the globe';
      }
      locate(hint);
    }
    projected = [];
    for (const p of all) {
      if (p.x < -24 || p.y < -24 || p.x > width + 24 || p.y > height + 24) continue;
      const m = metrics.get(p.id);
      const n = nodes.get(p.id);
      Object.assign(p, m);
      p.name = n.name;
      p.focus = p.id === active || p.id === focus;
      // The concept with the most recorded work is the biggest mark, so it is always named.
      p.lead = p.id === anchor && !active && !group && !route.length;
      p.important =
        p.focus || path.has(p.id) || (!route.length && (nearby.has(p.id) || shared?.has(p.id)));
      p.radius = Math.max(
        p.focus ? 6 : p.important ? 4 : 1,
        m.radius * (m.count ? 1 : Math.pow(zoom, 0.2) * p.scale),
      );
      if (globeMode)
        p.radius = Math.max(
          p.focus ? 5 : p.important ? 3 : 0.8,
          p.radius * Math.min(1, Math.max(0.48, circle.r / 360)) * (0.42 + 0.58 * p.z),
        );
      p.end = game?.ends.includes(p.id);
      if (p.end) p.radius = Math.max(7, p.radius);
      const detail = Math.log2(zoom) + p.z;
      if (highlightGroup && !group.has(p.id)) {
        p.priority = 0;
        p.alpha = 0.1;
        projected.push(p);
        continue;
      }
      p.priority = p.focus
        ? 1e6
        : p.important
          ? p.end
            ? 5e5
            : 1e5
          : p.count
            ? (p.lead ? 1000 : 100 * (1 + Number(p.applied || p.independent))) +
              Math.log1p(p.count)
            : !showWork || detail > 1
              ? 1 + Math.log1p(n.edges.size)
              : 0;
      if (highlightGroup) {
        p.priority += 10;
        p.member = true;
        p.radius = Math.max(4, p.radius);
      }
      p.alpha =
        p.important || highlightGroup
          ? 1
          : active || route.length
            ? p.count
              ? 0.53
              : 0.19
            : p.count
              ? 0.99
              : Math.min(0.96, 0.63 + 0.28 * p.z + 0.12 * Math.log2(zoom));
      if (!p.important && !p.member) {
        if (globeMode) p.alpha *= Math.min(1, 0.06 + 2.2 * p.z);
        if (globeMode && p.z < 0.31) p.priority = 0;
        else if (p.priority) p.priority += p.z * 2;
        if (reading) {
          p.priority = 0;
          p.alpha *= 0.34;
        }
      }
      if (reading && p.important && !p.focus && center && !route.length)
        p.outward = [p.x - center.x, p.y - center.y];
      // Before an answer the globe names nothing: where two ideas sit gives them away.
      if (asking) p.priority = 0;
      if (hover === p.id && reading) {
        p.priority = 3e6;
        p.alpha = 1;
      }
      if (link && link.includes(p.id)) {
        p.important = true;
        p.priority = 2e6;
        p.alpha = 1;
      }
      projected.push(p);
    }
    projected = resolveDetail(projected);
    const stroke = (a, b, bright, dashed = false) => {
      if (!a || !b || (!bright && (reading || a.hidden || b.hidden))) return;
      const traced = link && link.includes(a.id) && link.includes(b.id);
      const path = globeMode ? arcPoints(a, b, circle) : [a, b];
      if (
        (!group || (group.has(a.id) && group.has(b.id))) &&
        (!bright || reading || route.length || dashed)
      ) {
        for (let i = 1; i < path.length; i++) lines.push([path[i - 1], path[i], a.id, b.id]);
      }
      bright ||= traced;
      const length = Math.hypot(a.x - b.x, a.y - b.y);
      const depth = (a.scale + b.scale) / 2;
      ctx.globalAlpha = bright
        ? 0.94
        : Math.min(0.53, 0.26 * depth ** 3 * Math.pow(zoom, 0.37)) *
          Math.min(1, length / 16) *
          (active || route.length ? 0.36 : 1);
      if (
        reading &&
        !traced &&
        (link || (hover && hover !== focus && a.id !== hover && b.id !== hover))
      )
        ctx.globalAlpha = 0.23;
      if (globeMode && !bright)
        ctx.globalAlpha =
          Math.min(0.67, 0.52 * Math.pow(zoom, 0.24)) *
          Math.min(1, 0.1 + Math.min(a.z, b.z) * 2.7) *
          (active || link ? 0.23 : 1);
      if (highlightGroup && !bright) ctx.globalAlpha *= 0.16;
      // Background links are thin and quiet; highlighted links carry node colours.
      if (bright) {
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, a.color);
        grad.addColorStop(1, b.color);
        ctx.strokeStyle = grad;
      } else {
        ctx.strokeStyle = a.color;
        ctx.globalAlpha *= 0.55;
      }
      ctx.lineWidth = traced ? 2.5 : bright ? 1.6 : 0.7;
      if (dashed) ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.stroke();
      if (dashed) ctx.setLineDash([]);
    };
    for (const [a, b] of edges)
      stroke(byId.get(a), byId.get(b), highlightGroup && group.has(a) && group.has(b));
    if (game)
      for (let i = 1; i < game.trail.length; i++)
        stroke(byId.get(game.trail[i - 1]), byId.get(game.trail[i]), true, route.length > 0);
    if (route.length) {
      for (let i = 1; i < route.length; i++)
        stroke(byId.get(route[i - 1]), byId.get(route[i]), true);
    } else if (active) {
      for (const id of nearby) stroke(byId.get(active), byId.get(id), true);
      for (const id of shared.keys()) stroke(byId.get(active), byId.get(id), true, true);
    }
    // Keep a hovered co-use line selectable after leaving its source dot.
    if (link && !reading && nodes.get(link[0]).together.has(link[1])) {
      stroke(byId.get(link[0]), byId.get(link[1]), true, true);
    }
    const sphere = circle;
    // Lambert light for a mark on the globe's surface: 1 facing the light, 0 in shadow.
    const lit = (p) =>
      globeMode
        ? Math.max(
            0,
            ((p.x - sphere.x) / sphere.r) * LIGHT[0] +
              ((p.y - sphere.y) / sphere.r) * LIGHT[1] +
              p.z * LIGHT[2],
          )
        : 0.85;
    const orb = (p) => {
      const light = lit(p);
      const r = Math.max(p.radius, globeMode ? 1.6 + 2.4 * p.z : 1.8);
      ctx.globalAlpha = p.alpha;
      if (p.focus) {
        ctx.shadowBlur = ratio * 10;
        ctx.shadowColor = p.color;
      }
      // Highlight sits toward the light; the far side falls into shadow.
      const hx = p.x + LIGHT[0] * r * 0.45,
        hy = p.y + LIGHT[1] * r * 0.45;
      const g = ctx.createRadialGradient(hx, hy, r * 0.05, p.x, p.y, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.22, p.color);
      g.addColorStop(0.7, p.color);
      g.addColorStop(1, '#0b0f15');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;
      // The planet's own terminator: marks turned away from the light dim.
      // Marks with recorded work keep enough light to stand out from the background.
      const shadow = Math.min(p.count ? 0.3 : 1, 0.72 * (1 - light) ** 2);
      if (shadow > 0.01) {
        ctx.globalAlpha = p.alpha * shadow;
        ctx.fillStyle = '#05070b';
        ctx.fill();
      }
      ctx.globalAlpha = p.alpha;
      if (p.count && !p.applied && !p.independent) {
        // Encountered only: a darker core keeps the hollow reading.
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * 0.5, 0, 2 * Math.PI);
        ctx.fillStyle = '#05070bcc';
        ctx.fill();
      }
      if (p.independent) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 3, 0, 2 * Math.PI);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = p.color;
        ctx.stroke();
      }
      if (p.end) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5, 0, 2 * Math.PI);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#fff';
        ctx.stroke();
      } else if (p.focus) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, 2 * Math.PI);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    const mark = (p) => {
      if (orbs) return orb(p);
      ctx.globalAlpha = p.alpha;
      const circle = (r) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
      };
      ctx.strokeStyle = p.color;
      ctx.fillStyle = p.color;
      if (p.important || (p.count && !reading)) {
        ctx.shadowBlur = p.focus ? ratio * 8 : 0;
        ctx.shadowColor = p.color;
      }
      circle(p.radius);
      if (p.count && !p.applied && !p.independent) {
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#0b131d';
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      if (p.independent) {
        circle(p.radius + 3);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = p.color;
        ctx.stroke();
      }
      if (p.focus) {
        circle(p.radius + 7);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    for (const p of projected) if (!p.count && !p.important && !p.member) mark(p);
    for (const p of projected) if ((p.count || p.important || p.member) && !p.focus) mark(p);
    for (const p of projected) if (p.focus) mark(p);
    if (globeMode && !orbs) rim(ctx, circle);
    const size = width < 540 ? 13 : 15;
    ctx.font = '500 ' + size + 'px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    // In the game, an end on the far side is named at the edge nearest to it.
    const beyond = [];
    for (const id of game?.ends || []) {
      const { x, y, color } = view.get(id);
      if (!globeMode || byId.has(id)) continue;
      const d = Math.hypot(x, y) || 1;
      const p = { id, name: nodes.get(id).name, x: circle.x + (x / d) * circle.r, z: 0, color };
      Object.assign(p, { y: circle.y + (y / d) * circle.r, radius: 5, important: true });
      beyond.push({ ...p, end: true, priority: 9e5 });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const turnTo = Math.atan2(y, x);
      for (const [side, out] of [
        [-1, 0],
        [0, 7],
        [1, 0],
      ])
        ctx.lineTo(
          p.x + Math.cos(turnTo) * out - Math.sin(turnTo) * side * 7,
          p.y + Math.sin(turnTo) * out + Math.cos(turnTo) * side * 7,
        );
      ctx.stroke();
    }
    labels = placeLabels(
      [...projected, ...beyond],
      width,
      height,
      (s) => ctx.measureText(s).width,
      zoom,
      panel?.(),
      Boolean(game),
    );
    for (const { p, l, t, w, h } of labels) {
      ctx.globalAlpha = p.important ? 1 : active ? 0.59 : 0.96;
      ctx.strokeStyle = '#05070b';
      ctx.lineWidth = 5;
      ctx.strokeText(p.name, l + w / 2, t + h / 2, w - 8);
      ctx.fillStyle = p.focus ? '#fff' : p.important || p.count ? '#e7edf7' : '#bfcfe4';
      ctx.fillText(p.name, l + w / 2, t + h / 2, w - 8);
    }
  }
  function hit(x, y) {
    const label = labels.find((b) => x >= b.l && x <= b.l + b.w && y >= b.t && y <= b.t + b.h);
    if (label) return label.p.id;
    let result = null,
      min = Infinity;
    for (const p of projected) {
      if (group && !group.has(p.id)) continue;
      if ((focus || game) && !p.important) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < Math.max(10, p.radius + 4) && d < min) {
        min = d;
        result = p.id;
      }
    }
    return result || connectionAt(lines, x, y);
  }
  function highlight(id) {
    if ((hover === id && !link) || (link && link[0] === id?.[0] && link[1] === id?.[1])) return;
    link = Array.isArray(id) ? id : null;
    hover = link ? null : id;
    canvas.style.cursor = id ? 'pointer' : 'grab';
    describe(id);
    schedule();
  }
  function scale(f, x, y) {
    const selected = projected.find((p) => p.id === focus);
    x ??= selected?.x ?? canvas.clientWidth / 2;
    y ??= selected?.y ?? canvas.clientHeight / 2;
    const next = Math.max(0.5, Math.min(16, camera.zoom * f));
    const step = next / camera.zoom;
    camera.panX += (x - canvas.clientWidth / 2 - camera.panX) * (1 - step);
    camera.panY += (y - canvas.clientHeight / 2 - camera.panY) * (1 - step);
    camera.zoom = next;
    schedule();
  }
  function rotate(x, y) {
    if (globeMode) {
      view = turn(view, x, y);
    } else {
      camera.yaw += x;
      camera.pitch += y;
    }
  }
  function home() {
    stopTurning();
    camera = homeCamera();
    view = globe;
    highlight(null);
    schedule();
  }
  function pinch() {
    const [a, b] = [...pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  canvas.onwheel = (e) => {
    if (e.metaKey) return;
    e.preventDefault();
    stopTurning();
    highlight(null);
    scale(Math.exp(-e.deltaY * 0.0018), e.offsetX, e.offsetY);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    stopTurning();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {
      x: e.offsetX,
      y: e.offsetY,
      startX: e.offsetX,
      startY: e.offsetY,
      target: hit(e.offsetX, e.offsetY),
      pan: e.shiftKey || e.button !== 0,
    });
    if (pointers.size > 1) for (const p of pointers.values()) p.moved = true;
  };
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId);
    const x = e.offsetX,
      y = e.offsetY;
    if (!p) {
      if (!pointers.size && e.pointerType !== 'touch') highlight(hit(x, y));
      return;
    }
    if (!p.moved && Math.hypot(x - p.startX, y - p.startY) < 4) return;
    p.moved = true;
    highlight(null);
    if (pointers.size === 2) {
      const old = pinch();
      p.x = x;
      p.y = y;
      const now = pinch();
      scale(now.d / Math.max(1, old.d), old.x, old.y);
      camera.panX += now.x - old.x;
      camera.panY += now.y - old.y;
    } else if (p.pan) {
      camera.panX += x - p.x;
      camera.panY += y - p.y;
    } else if (globeMode) {
      view = dragGlobe(view, disk(canvas.clientWidth, canvas.clientHeight, camera), p, { x, y });
    } else {
      const step = 0.007 / camera.zoom;
      rotate((x - p.x) * step, (p.y - y) * step);
    }
    p.x = x;
    p.y = y;
    schedule();
  };
  canvas.onpointerup = (e) => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (p && !p.moved) {
      highlight(null);
      if (Array.isArray(p.target)) explain(...p.target);
      else select(p.target);
    }
  };
  canvas.onpointerleave = () => highlight(null);
  canvas.onlostpointercapture = canvas.onpointercancel = (e) => pointers.delete(e.pointerId);
  canvas.onkeydown = (e) => {
    const delta = {
      ArrowLeft: [-0.15, 0],
      ArrowRight: [0.15, 0],
      ArrowUp: [0, 0.15],
      ArrowDown: [0, -0.15],
    }[e.key];
    if (delta) {
      e.preventDefault();
      stopTurning();
      rotate(...delta);
      schedule();
    }
    if (e.key === '+' || e.key === '=') scale(1.3);
    if (e.key === '-') scale(1 / 1.3);
    if (e.key === 'Home') home();
  };
  new ResizeObserver(schedule).observe(canvas);
  document.fonts?.ready.then(schedule);
  return {
    home,
    scale,
    mode(useGlobe) {
      if (globeMode === useGlobe) return;
      globeMode = useGlobe;
      home();
    },
    // The path game's view: the two ends ringed, the trail so far, the idea you're on
    // with its links, and at the finish the shortest path. Null hands the globe back.
    play(state) {
      game = state && { trail: [], ...state };
      focus = state?.at ?? null;
      route = state?.best ?? [];
      group = null;
      highlight(null);
      stopTurning();
      // Close neighbors would overlap at full size, so the view leans in to spread them.
      if (state?.look) bring(state.look, centered, closeUp(view, state.look));
      else camera = homeCamera();
      schedule();
    },
    // Selection is a highlight when the concept is in view. One on the far side
    // is turned to the front first. Dock details away from where the point ends up.
    set(id, trail = [], members = null) {
      group = members;
      focus = id;
      route = trail;
      highlight(null);
      stopTurning();
      const turned = bring(id ? [id] : members || []);
      schedule();
      if (turned && id) return { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 };
      return projected.find((p) => p.id === id);
    },
  };
}
