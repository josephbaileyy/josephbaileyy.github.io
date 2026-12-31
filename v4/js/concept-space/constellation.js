import {
  arrange,
  surface,
  face,
  hemisphere,
  towards,
  disk,
  dragGlobe,
  turn,
  shade,
  graticule,
  orientation,
  stars,
  bow,
  lens,
  horizon,
  facing,
  between,
  grab,
  toMiddle,
} from './globe.js';
import { GROUND, SUBJECTS, firmness, subjectOf } from './subjects.js';
import { createPlanet, terrain } from './planet.js';
import { SHORE, bead, pin, places, writePlace } from './marks.js';
import { planGrowth, flight, beatAt, quarterOf, edgeKey, partial, glow, smooth } from './growth.js';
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
export function placeLabels(points, width, height, measure, zoom, avoid = [], share = 1) {
  const boxes = [],
    labels = [];
  const ordered = points
    .filter((p) => p.priority > 0 && p.x > 0 && p.x < width && p.y > 0 && p.y < height)
    .sort((a, b) => b.priority - a.priority || b.z - a.z);
  const obstacles = ordered.filter((p) => p.count || p.important);
  const max = Math.max(1, Math.round((width * height * Math.sqrt(zoom) * share) / 65000));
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
      // The page's own controls sit in the corners.
      if (
        (t < 90 && l < 180) ||
        (t < 45 && l < 390) ||
        (t + h > height - 70 && (l < 320 || l + w > width - 160))
      )
        continue;
      // Leave out names that would run under an open panel.
      if (avoid.some((a) => l < a.r && l + w > a.l && t < a.b && t + h > a.t)) continue;
      if (boxes.some((b) => b.l < l + w + 6 && b.r > l - 6 && b.t < t + h + 5 && b.b > t - 5))
        continue;
      if (
        !p.focus &&
        !p.lead &&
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

// How the globe is seen: from 3.6 radii away, so the front stands nearer than the edge.
const LENS = { eye: 3.6, fit: 0.985 };
// How high a link between two subjects climbs, for each radian it spans.
const LIFT = 0.2;
const LIGHT = (() => {
  const v = [-0.45, -0.55, 0.7];
  const d = Math.hypot(...v);
  return v.map((x) => x / d);
})();

// A turn takes this many radians a second, so once around is about a minute and a half.
const DRIFT = 0.07;
// Closer than this, the map is for ideas. Further out it is for whole lands.
const CLOSE = 1.6;

export function createMap(
  canvas,
  nodes,
  points,
  select,
  describe,
  explain,
  locate,
  panel,
  visit = () => {},
) {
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
  const sphere = (w, h, cam) => disk(w, h, cam, LENS);
  // The globe's ground: which subject holds which place. The canvas for it sits just
  // under this one. Without WebGL 2 a plain shaded sphere stands in.
  const groups = new Map([...nodes].map(([id, n]) => [id, subjectOf(n)]));
  const soil = new Map([...nodes.keys()].map((id) => [id, firmness(nodes, id)]));
  const raise = terrain(
    [...globe].map(([id, p]) => ({ id, x: p.x, y: p.y, z: p.z, group: groups.get(id) })),
    GROUND,
  );
  const field = raise(({ id }) => soil.get(id));
  const names3d = places(field, globe, nodes);
  // The game asks for a subject, so there every one has its name on the globe.
  let signs = null;
  const under = canvas.cloneNode();
  for (const name of ['id', 'tabindex', 'aria-label']) under.removeAttribute(name);
  under.setAttribute('aria-hidden', 'true');
  let planet = createPlanet(under),
    ground = null,
    quiet = 0;
  if (planet) canvas.before(under);
  // A phone can take the graphics away while the page is in the background.
  under.addEventListener('webglcontextlost', (e) => e.preventDefault());
  under.addEventListener('webglcontextrestored', () => {
    planet = createPlanet(under);
    ground = null;
    schedule();
  });
  let globeMode = true,
    view = globe,
    lines = [],
    link = null;
  let lastLand = 0,
    tapped = null;
  let camera = homeCamera(),
    hover = null,
    focus = null,
    route = [],
    group = null,
    // The game: who hears the next tap, the ideas shown so far and the pin just dropped.
    game = null,
    projected = [],
    labels = [],
    frame = 0,
    turning = 0,
    painted = false,
    growth = null,
    // The last moment of a replay cut short, fading out over the full map.
    parting = null,
    // 0 to 1: how much of the names is showing.
    names = 1,
    // The land that is open, the one under the mouse, and how far the others have dimmed.
    land = null,
    over = null,
    dimmed = 0,
    touched = null,
    // The planet turns by itself until someone takes hold of it.
    free = true,
    spinning = 0,
    spun = 0;
  const pointers = new Map();
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  const whole = () =>
    globeMode && !focus && !group && !game && !growth && !route.length && camera.zoom < CLOSE;
  // Turning slowly shows every land in time, with nothing to press. Taking hold of the
  // planet stops it. Closing a card or pressing reset lets it go again.
  function drift() {
    if (spinning || calm()) return;
    let last = null;
    const step = (now) => {
      spinning = 0;
      if (!free || turning || !whole() || spun > 4 * Math.PI) return;
      const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
      last = now;
      if (over === null && !document.hidden) {
        view = turn(view, DRIFT * dt, 0);
        spun += DRIFT * dt;
        schedule();
      }
      spinning = requestAnimationFrame(step);
    };
    spinning = requestAnimationFrame(step);
  }
  function hold() {
    free = false;
    stopTurning();
  }
  // Glide to a turn, a zoom and a place on screen, all together.
  function fly([yaw, pitch], to, then) {
    stopTurning();
    const start = view,
      from = { ...camera },
      began = globalThis.performance.now(),
      still = !painted || calm();
    const step = (now) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - began) / 900));
      const k = t * t * (3 - 2 * t);
      view = turn(start, yaw * k, pitch * k);
      for (const key of ['panX', 'panY', 'zoom'])
        camera[key] = from[key] + (to[key] - from[key]) * k;
      turning = t < 1 ? requestAnimationFrame(step) : 0;
      schedule();
      if (t === 1) then?.();
    };
    step(began);
  }
  const cellAt = (p) => {
    const col = Math.floor((Math.atan2(p.x, p.z) / (2 * Math.PI) + 0.5) * field.wide),
      row = Math.floor((Math.asin(Math.max(-1, Math.min(1, p.y))) / Math.PI + 0.5) * field.tall);
    return Math.min(field.tall - 1, row) * field.wide + (col % field.wide);
  };
  const heightAt = (p, g) => {
    const i = cellAt(p);
    return field.owner[i] === g ? field.pixels[4 * i + 3] : 0;
  };
  // Which land is at a place on screen. A finger is wide, so look a little around it too.
  function landAt(x, y) {
    touched = null;
    const name = names3d.find(({ box }) => box && x > box.l && x < box.r && y > box.t && y < box.b);
    if (name) {
      touched = name.at;
      return name.group;
    }
    const circle = sphere(canvas.clientWidth, canvas.clientHeight, camera);
    const back = orientation(view, globe, reference);
    for (const [dx, dy] of [
      [0, 0],
      [12, 0],
      [-12, 0],
      [0, 12],
      [0, -12],
    ]) {
      if (Math.hypot(x + dx - circle.x, y + dy - circle.y) > circle.r) continue;
      const p = back(grab({ x: x + dx, y: y + dy }, circle));
      const i = cellAt(p);
      if (field.pixels[4 * i + 3] <= SHORE) continue;
      touched = p;
      return field.owner[i];
    }
    return null;
  }
  // Bring picked concepts round from the far side. The turn is gradual, so it reads
  // as the same globe, but instant on load and with reduced motion.
  const outOfView = (from, ids) => towards(from, ids, horizon(LENS) + 0.15);
  function bring(ids, angles = globeMode && outOfView(view, ids)) {
    if (!angles) return false;
    const start = view,
      { panX, panY } = camera,
      began = globalThis.performance.now(),
      still =
        !painted || (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true);
    const step = (now) => {
      const t = still ? 1 : Math.min(1, Math.max(0, (now - began) / 700));
      const k = t * t * (3 - 2 * t);
      view = turn(start, angles[0] * k, angles[1] * k);
      camera.panX = panX * (1 - k);
      camera.panY = panY * (1 - k);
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
  // What the replay shows of a concept now: nothing yet, or how far it has arrived.
  function arrival(id, now) {
    const b = growth.plan.born.get(id);
    const age = now.t - b.at;
    if (age <= 0) return null;
    const lit = smooth(age / 0.3);
    // A quick swell past full size, then rest.
    const swell = lit * (1 + 0.9 * Math.exp(-age * 5) * Math.min(1, age * 8));
    return { age, lit, swell, flash: Math.exp(-age * 2.6) };
  }
  // Marks grow with the work recorded up to that quarter.
  function evidenceThen(id, now) {
    const steps = growth.marks.get(id);
    if (!steps) return metrics.get(id);
    const last = steps[now.beat],
      before = steps[Math.max(0, now.beat - 1)];
    const k = smooth((now.t - growth.plan.beats[now.beat].start - 0.4) / 0.7);
    return k < 1
      ? { ...(k > 0.5 ? last : before), radius: before.radius + (last.radius - before.radius) * k }
      : last;
  }
  function growthNow() {
    const { plan, t } = growth,
      { trace } = plan,
      beat = beatAt(plan, t);
    const tracing = trace && t >= trace.start && beat === plan.beats.length - 1;
    const back = smooth((t - plan.settle) / 1.6);
    return {
      t,
      beat,
      back,
      brief: plan.brief,
      // A few dots need to be larger to hold the screen than many do.
      size: 1 + 0.75 * (1 - smooth(t / (0.72 * plan.settle))),
      dim: tracing ? smooth((t - trace.start) / 0.7) * (1 - back) : 0,
      reach: (d) => smooth((t - trace.start - 0.7 - d * 0.55) / 0.55),
      tracing,
      born: (id) => t > plan.born.get(id).at,
    };
  }
  // The globe itself. Its ground is worked out once, and again as a replay adds to it.
  function body(circle, { width, height, ratio, now, still }) {
    // Ease toward the quieter globe that sits behind an open concept.
    const target = still ? 1 : 0;
    const instant = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    quiet = instant || Math.abs(target - quiet) < 0.02 ? target : quiet + (target - quiet) * 0.16;
    if (now) quiet = now.dim;
    else if (quiet !== target) schedule();
    if (!planet) {
      shade(ctx, circle);
      graticule(ctx, circle, orientation(globe, view, reference));
      return;
    }
    // An open land keeps its color while the others fall back.
    const wanted = land === null ? 0 : 1;
    if (dimmed !== wanted) {
      dimmed = calm() ? wanted : wanted ? Math.min(1, dimmed + 0.125) : Math.max(0, dimmed - 0.125);
      schedule();
    }
    if (land !== null) lastLand = land;
    const key = now
      ? Math.floor(now.t * (now.brief ? 14 : 8))
      : dimmed
        ? lastLand + ':' + dimmed
        : 'all';
    if (ground !== key) {
      ground = key;
      const { born } = growth?.plan ?? {};
      const come = (id) => (now ? smooth((now.t - born.get(id).at) / 1.2) : 1);
      let { pixels } = raise(({ id }) => soil.get(id) * come(id));
      if (!now && dimmed) {
        pixels = pixels.slice();
        for (let i = 0; i < field.owner.length; i++)
          if (field.owner[i] !== lastLand)
            for (let c = 0; c < 3; c++) pixels[4 * i + c] *= 1 - 0.82 * dimmed;
      }
      planet.ground(pixels);
    }
    const axes = [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ].map(orientation(globe, view, reference));
    const rest = ['x', 'y', 'z'].flatMap((k) => axes.map((a) => a[k]));
    planet.draw({ width, height, ratio, circle, rest, quiet });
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
    const reading = focus || group;
    const active = reading ? focus : hover || focus;
    lines = [];
    const highlightGroup = group && !active;
    // Seen whole, the planet only names its lands. Ideas are named once you go closer.
    const overview = whole() && !hover;
    const path = new Set(route);
    const nearby = new Set(nodes.get(active)?.edges.keys());
    const shared = nodes.get(active)?.together;

    const circle = sphere(width, height, camera);
    stars(ctx, width, height);
    const now = growth && growthNow();
    if (globeMode) {
      // The globe stands in front of the stars.
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(circle.x, circle.y, circle.r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
      body(circle, {
        width,
        height,
        ratio,
        now,
        still: Boolean((reading && land === null) || link),
      });
    } else planet?.clear();
    const all = globeMode ? hemisphere(view, circle) : project(points, width, height, camera);
    const byId = new Map(all.map((p) => [p.id, p]));
    const zoom = camera.zoom;
    const center = byId.get(focus);
    if (locate && reading) {
      const target = view.get(focus);
      let hint = '';
      if (focus && globeMode && target.z < horizon(circle)) {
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
      const come = now && arrival(p.id, now);
      if (now && !come) continue;
      const m = now ? evidenceThen(p.id, now) : metrics.get(p.id);
      const n = nodes.get(p.id);
      Object.assign(p, m);
      p.name = n.name;
      p.focus = p.id === active || p.id === focus;
      // The concept with the most recorded work is the biggest mark, so it is always named.
      p.lead = p.id === anchor && !active && !group && !route.length && !overview;
      p.important =
        p.focus || path.has(p.id) || (!route.length && (nearby.has(p.id) || shared?.has(p.id)));
      p.radius = Math.max(
        p.focus ? 6 : p.important ? 4 : 1,
        m.radius * (m.count ? 1 : Math.pow(zoom, 0.2) * p.scale),
      );
      if (globeMode)
        p.radius = Math.max(
          p.focus ? 5 : p.important ? 3 : 0.8,
          p.radius * Math.min(1, Math.max(0.48, circle.r / 360)) * 0.82 * p.k,
        );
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
          ? 1e5
          : p.count
            ? (p.lead ? 1000 : 100 * (1 + Number(p.applied || p.independent))) + Math.log1p(p.count)
            : !showWork || detail > 1
              ? 1 + Math.log1p(n.edges.size)
              : 0;
      if (highlightGroup) {
        p.priority += 10;
        p.member = true;
        p.strong = land !== null;
        p.radius = Math.max(4, p.radius);
      }
      if (game) p.priority = 0;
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
      if (overview) p.priority = 0;
      if (hover === p.id && reading) {
        p.priority = 3e6;
        p.alpha = 1;
      }
      if (link && link.includes(p.id)) {
        p.important = true;
        p.priority = 2e6;
        p.alpha = 1;
      }
      if (now) {
        p.come = come;
        p.alpha *= come.lit;
        if (growth.fine.has(p.id)) p.alpha *= 1 - 0.45 * (1 - now.back);
        if (growth.crowded?.has(p.id)) p.alpha *= 1 - now.back;
        const d = now.dim && growth.plan.trace.depth.get(p.id);
        if (now.dim) p.alpha *= d === undefined ? 1 - 0.8 * now.dim : 1;
        if (d !== undefined && now.dim) {
          p.chain = d ? now.reach(d - 1) : 1;
          p.alpha = Math.max(p.alpha, p.chain * now.dim * Math.min(1, 0.2 + 3 * p.z));
          p.radius = Math.max(p.radius, 4.5 * p.chain * now.dim);
        }
      }
      projected.push(p);
    }
    if (game) {
      const age = game.pin && calm() ? 9 : (performance.now() - game.began) / 1000;
      for (const p of projected) {
        const shown = game.shown.has(p.id) && (!game.pin || age > 1);
        if (!shown) {
          p.alpha *= 0.45;
          continue;
        }
        const name = game.shown.get(p.id);
        Object.assign(p, { name, important: true, lead: true, priority: 1e5, alpha: 1 });
        p.radius = Math.max(6, p.radius);
      }
    }
    if (!now) projected = resolveDetail(projected);
    if (globeMode)
      for (const place of game ? signs : names3d)
        writePlace(ctx, place, orientation(globe, view, reference), circle, {
          ratio,
          alpha: now
            ? now.back
            : names * (1 - 0.8 * quiet) * (land === null ? 1 : place.group === land ? 0.6 : 0.22),
          size: overview || now ? 1.25 : 1,
          bright: place.group === over,
        });
    const across = (a, b) =>
      !globeMode
        ? [a, b]
        : // Links between subjects rise a little off the ground.
          bow(a, b, circle, groups.get(a.id) === groups.get(b.id) ? 0 : LIFT);
    const sparks = [];
    const trail = (path) => {
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.stroke();
    };
    const stroke = (a, b, bright, dashed = false) => {
      if (!a || !b || (!bright && (reading || a.hidden || b.hidden))) return;
      const traced = link && link.includes(a.id) && link.includes(b.id);
      let path = across(a, b);
      let heat = 0;
      if (now) {
        const j = growth.plan.joined.get(edgeKey(a.id, b.id));
        const share = (now.t - j.start) / (j.end - j.start);
        if (share <= 0) return;
        if (j.from !== a.id) path = [...path].reverse();
        if (share < 1) path = partial(path, smooth(share));
        const named = growth.plan.beats[now.beat].pair;
        const held = named && named.includes(a.id) && named.includes(b.id) && !now.tracing;
        // New lines arrive bright and cool down. Those from an earlier quarter stay lit longest.
        heat = held
          ? 1 -
            smooth(
              (now.t -
                growth.plan.beats[now.beat].start -
                growth.plan.beats[now.beat].length +
                0.5) /
                0.5,
            )
          : (j.old ? 0.95 : 0.6) * Math.min(1, Math.exp((j.end - now.t) * (j.old ? 0.9 : 1.8)));
        if (share < 1 && !growth.still) {
          const tip = path.at(-1);
          sparks.push([tip.x, tip.y, j.old || held ? 9 : 5, a.color, Math.min(a.alpha, 0.9)]);
        }
      }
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
      if (now?.dim) ctx.globalAlpha *= 1 - 0.85 * now.dim;
      if (heat > 0.02) {
        // Fade toward the horizon like everything else.
        const rim = Math.min(1, 0.15 + Math.min(a.z, b.z) * 2.5);
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, a.color);
        grad.addColorStop(1, b.color);
        ctx.strokeStyle = grad;
        ctx.globalAlpha = Math.max(
          ctx.globalAlpha * 0.55,
          0.95 * heat * rim * (1 - 0.85 * now.dim),
        );
        ctx.lineWidth = 0.7 + 1.5 * heat;
        trail(path);
        return;
      }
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
      const far = globeMode && !bright && groups.get(a.id) !== groups.get(b.id);
      if (globeMode && !bright) ctx.globalAlpha = Math.min(1, ctx.globalAlpha * (far ? 2.1 : 1.15));
      // A whole land or a long course has many links, so each one is finer.
      const many = land !== null || (group?.size ?? 0) > 40;
      if (many && bright && !traced) ctx.globalAlpha = 0.5;
      ctx.lineWidth = traced
        ? 2.5
        : bright && many
          ? 0.9
          : bright
            ? 1.6
            : globeMode
              ? 0.55 + 0.45 * Math.min(a.z, b.z)
              : 0.7;
      if (far) ctx.lineWidth = 1.1;
      if (dashed) ctx.setLineDash([4, 5]);
      trail(path);
      if (dashed) ctx.setLineDash([]);
    };
    // The game shows the subjects alone, so the lines step aside.
    for (const [a, b] of game ? [] : edges)
      stroke(byId.get(a), byId.get(b), highlightGroup && group.has(a) && group.has(b));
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
    // Lambert light for a mark on the globe's surface: 1 facing the light, 0 in shadow.
    const lit = (p) =>
      globeMode
        ? Math.max(
            0,
            ((p.x - circle.x) / circle.r) * LIGHT[0] +
              ((p.y - circle.y) / circle.r) * LIGHT[1] +
              p.z * LIGHT[2],
          )
        : 0.85;
    const orb = (p) => {
      const light = lit(p);
      let r = Math.max(p.radius, globeMode ? 1.6 + 2.4 * p.z : 1.8);
      if (p.come) {
        r *= now.size;
        if (growth.fine.has(p.id) && !p.chain) r *= 0.62 + 0.38 * now.back;
        const flash = growth.still ? 0 : p.come.flash * (growth.fine.has(p.id) ? 0.35 : 1);
        glow(ctx, p.x, p.y, r * (2.5 + 4 * p.come.lit), p.color, p.alpha * flash);
        if (p.chain) glow(ctx, p.x, p.y, r * 3.4, p.color, 0.6 * p.chain * now.dim * p.alpha);
        r *= p.come.swell;
      }
      if (globeMode) {
        bead(ctx, p, r, { light, reading });
        return rings(p, r);
      }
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
      rings(p, r);
    };
    const rings = (p, r) => {
      ctx.globalAlpha = p.alpha;
      if (p.independent) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 3, 0, 2 * Math.PI);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = p.color;
        ctx.stroke();
      }
      if (p.focus) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, 2 * Math.PI);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#fff';
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    if (now?.dim) {
      // Walk back through what the last idea needed, one step at a time.
      for (const [later, earlier, d] of growth.plan.trace.links) {
        const a = byId.get(later),
          b = byId.get(earlier),
          share = now.reach(d);
        if (!a || !b || share <= 0) continue;
        const path = partial(across(a, b), share);
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, a.color);
        grad.addColorStop(1, b.color);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.95 * now.dim * Math.min(1, 0.2 + Math.min(a.z, b.z) * 3);
        trail(path);
        const tip = path.at(-1);
        if (share < 1 && !growth.still) sparks.push([tip.x, tip.y, 11, a.color, now.dim]);
      }
    }
    for (const [x, y, r, color, alpha] of sparks) {
      glow(ctx, x, y, r * 1.6, color, alpha);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, r / 5, 0, 2 * Math.PI);
      ctx.fill();
    }
    for (const p of projected) if (!p.count && !p.important && !p.member) orb(p);
    for (const p of projected) if ((p.count || p.important || p.member) && !p.focus) orb(p);
    for (const p of projected) if (p.focus) orb(p);
    if (game?.pin) drop(circle);
    const size = width < 540 ? 13 : 15;
    ctx.font = '500 ' + size + 'px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (now) {
      labels = [];
      captions(now, byId, width, height, size);
      const left = growth.still ? 0 : 1 - now.t / 0.7;
      if (left > 0) {
        ctx.globalAlpha = left;
        ctx.drawImage(growth.ghost, 0, 0, width, height);
      }
      return;
    }
    labels = placeLabels(
      projected,
      width,
      height,
      (s) => ctx.measureText(s).width,
      zoom,
      [panel?.(), ...(globeMode ? (game ? signs : names3d).map((n) => n.box) : [])].filter(Boolean),
      // Subject names take some of the room, so fewer concepts are named beside them.
      globeMode ? 0.5 : 1,
    );
    for (const { p, l, t, w, h } of labels) {
      ctx.globalAlpha = (p.important ? 1 : active ? 0.59 : 0.96) * names;
      ctx.strokeStyle = globeMode ? 'rgba(4,9,17,.72)' : '#05070b';
      ctx.lineWidth = globeMode ? 4 : 5;
      ctx.strokeText(p.name, l + w / 2, t + h / 2, w - 8);
      ctx.fillStyle = p.focus ? '#fff' : p.important || p.count ? '#e7edf7' : '#bfcfe4';
      ctx.fillText(p.name, l + w / 2, t + h / 2, w - 8);
    }
    if (parting) {
      const left = 1 - (performance.now() - parting.began) / 600;
      if (left > 0) {
        ctx.globalAlpha = smooth(left);
        ctx.drawImage(parting.image, 0, 0, width, height);
        schedule();
      } else parting = null;
    }
  }
  // Names during the replay. Each keeps its side of the dot for the whole quarter, so
  // the words travel with the globe and never hop.
  function captions(now, byId, width, height, size) {
    const { plan } = growth,
      b = plan.beats[now.beat];
    if (plan.brief) return;
    const phone = width < 540;
    const write = (id, alpha, below, sub = '') => {
      const p = byId.get(id);
      if (!p || !p.come) return;
      alpha *= p.come.lit * smooth((p.z - 0.12) / 0.2);
      if (alpha < 0.02) return;
      const name = nodes.get(id).name;
      const lines = sub ? [name, sub] : [name];
      const w = Math.max(...lines.map((s) => ctx.measureText(s).width)) / 2 + 8;
      const x = Math.max(w, Math.min(width - w, p.x));
      const gap = Math.max(p.radius, 4) + 13;
      for (const [i, text] of lines.entries()) {
        const y = below
          ? p.y + gap + i * (size + 3)
          : p.y - gap - (lines.length - 1 - i) * (size + 3);
        ctx.globalAlpha = alpha * (i ? 0.75 : 1);
        ctx.strokeStyle = '#05070b';
        ctx.lineWidth = 5;
        ctx.strokeText(text, x, y);
        ctx.fillStyle = i ? '#a5b4c6' : '#fff';
        ctx.fillText(text, x, y);
      }
    };
    if (now.tracing) {
      const { trace } = plan;
      const on = now.dim;
      write(trace.id, on, true);
      // Name where the trail meets each earlier quarter.
      for (const id of trace.stops) {
        const sub = plan.beats.find((x) => x.q === plan.seen.get(id)).name;
        write(id, on * now.reach(trace.depth.get(id) - 1), growth.below(id, trace.id), sub);
      }
      return;
    }
    const out = 1 - smooth((now.t - b.start - b.length + 0.45) / 0.45);
    if (b.pair) {
      const [later, earlier] = b.pair;
      const low = growth.below(later, earlier);
      write(earlier, out * smooth((now.t - b.start - 0.05) / 0.35), !low);
      write(later, out, low);
    } else for (const id of b.ids.slice(0, 2)) write(id, out, growth.below(id, b.ids.at(-1)));
    if (!phone && !growth.grabbed)
      for (const id of growth.extras(now.beat)) write(id, out * 0.8, true);
  }
  // Replay the record from its first quarter. `tell` hears the time on every frame and
  // `done` runs once, when the replay ends or something else takes over the map.
  function grow(tell, done, brief = 0) {
    const plan = planGrowth(nodes, brief);
    if (!plan) return null;
    stopGrowth();
    stopTurning();
    // Keep a picture of the full globe to fade out as the replay starts.
    const ghost = picture();
    globeMode = true;
    names = 1;
    highlight(null);
    focus = group = land = null;
    route = [];
    // The opening is one calm turn that slows to the planet's own pace.
    const path = brief
      ? (t) => [-(DRIFT * (plan.total - t) + 0.014 * (plan.total - t) ** 2), 0]
      : flight(plan, globe);
    const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    const marks = new Map();
    for (const [id, n] of nodes)
      if (n.entries.length)
        marks.set(
          id,
          plan.beats.map((b) =>
            evidence({ entries: n.entries.filter((e) => !(quarterOf(e.when) > b.q)) }),
          ),
        );
    // Fit the globe between the heading and the controls, then ease back to full size.
    const frameFor = (k) => {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      // On a phone the heading sits above the globe instead of beside it.
      const top = w <= 610 ? 124 : 26;
      const full = 0.465 * Math.min(w, h),
        room = Math.max(60, (h - top - 96) / 2);
      const zoom = Math.min(1, room / full);
      const shift = zoom < 1 ? top + room - h / 2 : Math.max(0, top + full - h / 2);
      return { ...homeCamera(), zoom: zoom + (1 - zoom) * k, panY: shift * (1 - k) };
    };
    const look = (t) => {
      if (!growth.grabbed) view = turn(globe, ...path(t));
      if (!growth.zoomed) camera = frameFor(smooth((t - plan.settle) / (plan.total - plan.settle)));
    };
    const cache = new Map();
    const middle = (i) => plan.beats[i].start + plan.beats[i].length * 0.55;
    growth = {
      plan,
      marks,
      still,
      fine: new Set(plan.beats.flatMap((b) => [...b.fine])),
      crowded: null,
      t: 0,
      ghost,
      // The visitor has turned the globe, or zoomed it. Leave that part to them.
      grabbed: false,
      zoomed: false,
      playing: true,
      done,
      // Whether the first concept sits lower on screen than the second in its quarter.
      below(a, b) {
        const key = a + b;
        if (!cache.has(key)) {
          const t =
            plan.trace?.depth.has(a) && plan.trace.id === b
              ? plan.trace.start + 3
              : middle(beatAt(plan, plan.born.get(a).at));
          const v = turn(globe, ...path(t));
          cache.set(key, v.get(a).y >= v.get(b).y);
        }
        return cache.get(key);
      },
      // A few more arrivals worth naming, chosen where they won't touch another name.
      extras(i) {
        const key = i + ':' + canvas.clientWidth;
        if (cache.has(key)) return cache.get(key);
        const b = plan.beats[i],
          circle = sphere(canvas.clientWidth, canvas.clientHeight, frameFor(0));
        const views = [0.45, 0.7, 0.95].map((k) => turn(globe, ...path(b.start + b.length * k)));
        const boxes = (id, below) =>
          views.map((v) => {
            const p = v.get(id),
              w = ctx.measureText(nodes.get(id).name).width / 2 + 14,
              r = circle.r * lens(circle, p.z);
            const x = circle.x + p.x * r,
              y = circle.y + p.y * r + (below ? 20 : -20);
            return { l: x - w, r: x + w, t: y - 26, b: y + 14, z: p.z };
          });
        const taken = b.pair
          ? [boxes(b.pair[0], this.below(...b.pair)), boxes(b.pair[1], !this.below(...b.pair))]
          : [];
        const chosen = [];
        const size = (id) => nodes.get(id).edges.size + 4 * nodes.get(id).entries.length;
        for (const id of [...b.ids].sort((x, y) => size(y) - size(x) || x.localeCompare(y))) {
          if (chosen.length >= 4 || b.pair?.includes(id) || !b.pair || b.fine.has(id)) continue;
          const mine = boxes(id, true);
          if (mine.some((m) => m.z < 0.45)) continue;
          if (
            taken.some((other) =>
              other.some(
                (o, k) => o.l < mine[k].r && o.r > mine[k].l && o.t < mine[k].b && o.b > mine[k].t,
              ),
            )
          )
            continue;
          taken.push(mine);
          chosen.push(id);
        }
        cache.set(key, chosen);
        return chosen;
      },
    };
    // The ordinary view leaves out marks that sit on top of each other. Fade those same
    // ones as the replay hands over, so nothing blinks out.
    growth.crowded = crowdedAtRest();
    const run = growth;
    let last = null;
    const show = () => {
      look(run.t);
      tell(run.t, beatAt(plan, run.t), run);
      schedule();
    };
    // With reduced motion each quarter is a still picture that waits, then changes.
    const stills = [
      ...plan.beats.map((b) => b.start + b.length * 0.86),
      ...(plan.trace ? [plan.settle - 0.5] : []),
    ];
    const step = (time) => {
      if (growth !== run) return;
      run.frame = requestAnimationFrame(step);
      if (last === null) last = time;
      const dt = Math.min(0.1, (time - last) / 1000);
      if (still) {
        if (!run.playing) last = time;
        else if (time - last > 3000) {
          last = time;
          const next = stills.find((s) => s > run.t + 0.01);
          if (!next) return stopGrowth();
          run.t = next;
          show();
        }
        return;
      }
      last = time;
      if (!run.playing) return;
      run.t += dt;
      if (run.t >= plan.total) return stopGrowth(true);
      show();
    };
    if (still) run.t = stills[0];
    show();
    run.frame = requestAnimationFrame(step);
    return {
      plan,
      get time() {
        return run.t;
      },
      get playing() {
        return run.playing;
      },
      play(on) {
        run.playing = on;
        schedule();
      },
      seek(t) {
        run.t = still
          ? stills.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a))
          : Math.max(0, Math.min(plan.total - 0.01, t));
        run.grabbed = run.zoomed = false;
        show();
      },
      // Cut short, it fades to the view the page opens with.
      stop: () => stopGrowth(false, true),
    };
  }
  function crowdedAtRest() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    const all = hemisphere(globe, sphere(width, height, homeCamera()));
    for (const p of all) Object.assign(p, metrics.get(p.id));
    const kept = new Set(resolveDetail(all).map((p) => p.id));
    return new Set(all.filter((p) => !kept.has(p.id)).map((p) => p.id));
  }
  function picture() {
    const copy = canvas.cloneNode();
    if (canvas.width && canvas.height) copy.getContext('2d').drawImage(canvas, 0, 0);
    return copy;
  }
  function stopGrowth(finished = false, reset = finished) {
    if (!growth) return;
    const { done, frame: ticking, grabbed, zoomed, still } = growth;
    if (!finished && !still) parting = { image: picture(), began: performance.now() };
    // A tap that ends the replay shouldn't also open the dot that was under it.
    projected = [];
    labels = [];
    lines = [];
    cancelAnimationFrame(ticking);
    growth = null;
    if (!zoomed) camera = homeCamera();
    if (reset && !grabbed) view = globe;
    // Names come back gently after the replay.
    names = finished ? 0 : 1;
    const began = performance.now();
    const fade = (time) => {
      if (growth || names >= 1) return;
      names = Math.min(1, Math.max(0, (time - began) / 600));
      schedule();
      if (names < 1) requestAnimationFrame(fade);
    };
    if (finished) requestAnimationFrame(fade);
    schedule();
    done(finished);
    drift();
  }
  function hit(x, y) {
    if (game) return null;
    if (whole() || land !== null) {
      const g = landAt(x, y);
      if (g !== null && g !== land) return 'land:' + g;
      // Inside an open land the nearest idea answers. A miss does nothing, so a finger
      // that lands beside a dot doesn't close the land.
      if (g !== null) {
        const [near] = projected
          .filter((p) => group.has(p.id) && Math.hypot(x - p.x, y - p.y) < 24)
          .sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y));
        const label = labels.find((b) => x >= b.l && x <= b.l + b.w && y >= b.t && y <= b.t + b.h);
        return label?.p.id ?? near?.id ?? 'ground';
      }
    }
    const label = labels.find((b) => x >= b.l && x <= b.l + b.w && y >= b.t && y <= b.t + b.h);
    if (label) return label.p.id;
    let result = null,
      min = Infinity;
    for (const p of projected) {
      if (group && !group.has(p.id)) continue;
      if (focus && !p.important) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < Math.max(10, p.radius + 4) && d < min) {
        min = d;
        result = p.id;
      }
    }
    return result || connectionAt(lines, x, y);
  }
  // A place kept on the globe, as it now faces the viewer.
  const place = (at) => orientation(globe, view, reference)(at);
  // Which subject holds the ground under a tap: the same sum that colors the land.
  function guess(x, y) {
    const at = grab({ x, y }, sphere(canvas.clientWidth, canvas.clientHeight, camera));
    if (!game.hear || at.outside) return;
    const sums = GROUND.map(() => 0);
    for (const [id, p] of view)
      sums[groups.get(id)] +=
        soil.get(id) * Math.exp((at.x * p.x + at.y * p.y + at.z * p.z - 1) / 0.01);
    game.pin = orientation(view, globe, reference)(at);
    game.hear(sums.indexOf(Math.max(...sums)));
  }
  function drop(circle) {
    const age = calm() ? 9 : (performance.now() - game.began) / 1000;
    const spot = (u) => {
      const k = circle.r * lens(circle, u.z);
      return { u, x: circle.x + u.x * k, y: circle.y + u.y * k, z: facing(circle, u.z) };
    };
    const [id] = game.shown.keys();
    const from = spot(place(game.pin)),
      to = spot(view.get(id));
    const run = smooth((age - 0.35) / 0.75);
    const color = SUBJECTS[groups.get(id)].color;
    if (run > 0) {
      // A line from the far side comes in over the edge.
      const path = partial(bow(from, to, circle, 0.16), run);
      path.at(-1).z ??= path.at(-2).z;
      const front = ({ x, y, z }) =>
        z > horizon(circle) && Math.hypot(x - circle.x, y - circle.y) <= circle.r;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (const [i, p] of path.entries())
        if (i && front(p) && front(path[i - 1])) {
          ctx.moveTo(path[i - 1].x, path[i - 1].y);
          ctx.lineTo(p.x, p.y);
        }
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.lineCap = 'butt';
      if (run < 1 && front(path.at(-1))) glow(ctx, path.at(-1).x, path.at(-1).y, 22, color, 1);
    }
    // A ring spreads from the idea as the line lands.
    const ring = (age - 1) / 0.7;
    if (ring > 0 && ring < 1 && to.z > 0) {
      ctx.globalAlpha = 1 - ring;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3 * (1 - ring) + 0.5;
      ctx.beginPath();
      ctx.arc(to.x, to.y, 8 + 46 * smooth(ring), 0, 2 * Math.PI);
      ctx.stroke();
    }
    if (from.z > 0) pin(ctx, from.x, from.y, { fall: 1 - smooth(age / 0.28), right: game.right });
  }
  function highlight(id) {
    const g = String(id).startsWith('land:') ? Number(id.slice(5)) : null;
    if (g !== null || id === 'ground') id = null;
    if (over !== g) {
      over = g;
      schedule();
    }
    canvas.style.cursor = id || g !== null || game?.hear ? 'pointer' : 'grab';
    if ((hover === id && !link) || (link && link[0] === id?.[0] && link[1] === id?.[1])) return;
    link = Array.isArray(id) ? id : null;
    hover = link ? null : id;
    describe(id);
    schedule();
  }
  function scale(f, x, y) {
    const selected = projected.find((p) => p.id === focus);
    x ??= selected?.x ?? canvas.clientWidth / 2;
    y ??= selected?.y ?? canvas.clientHeight / 2;
    if (growth) growth.zoomed = true;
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
    stopGrowth();
    stopTurning();
    camera = homeCamera();
    view = globe;
    free = true;
    spun = 0;
    highlight(null);
    schedule();
    drift();
  }
  function pinch() {
    const [a, b] = [...pointers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }
  canvas.onwheel = (e) => {
    if (e.metaKey) return;
    e.preventDefault();
    hold();
    highlight(null);
    scale(Math.exp(-e.deltaY * 0.0018), e.offsetX, e.offsetY);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    hold();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, {
      x: e.offsetX,
      y: e.offsetY,
      startX: e.offsetX,
      startY: e.offsetY,
      target: hit(e.offsetX, e.offsetY),
      spot: touched,
      pan: e.shiftKey || e.button !== 0,
    });
    if (pointers.size > 1) for (const p of pointers.values()) p.moved = p.pinched = true;
  };
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId);
    const x = e.offsetX,
      y = e.offsetY;
    if (!p) {
      if (!pointers.size && !growth && e.pointerType !== 'touch') highlight(hit(x, y));
      return;
    }
    if (!p.moved && Math.hypot(x - p.startX, y - p.startY) < 4) return;
    p.moved = true;
    if (growth) growth[p.pan ? 'zoomed' : 'grabbed'] = true;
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
      view = dragGlobe(view, sphere(canvas.clientWidth, canvas.clientHeight, camera), p, { x, y });
    } else {
      const step = 0.007 / camera.zoom;
      rotate((x - p.x) * step, (p.y - y) * step);
    }
    // How fast the hand moves, evened out, so letting go can carry the turn on.
    const since = Math.max(1, e.timeStamp - (p.time ?? e.timeStamp - 16));
    const share = Math.min(1, since / 60);
    p.vx = (p.vx ?? 0) * (1 - share) + ((x - p.x) / since) * share;
    p.vy = (p.vy ?? 0) * (1 - share) + ((y - p.y) / since) * share;
    p.time = e.timeStamp;
    p.x = x;
    p.y = y;
    schedule();
  };
  // A globe with weight keeps turning for a moment after a flick.
  function coast({ vx, vy }) {
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true) return;
    const { r } = sphere(canvas.clientWidth, canvas.clientHeight, camera);
    let last = globalThis.performance.now();
    const step = (now) => {
      const dt = Math.min(50, now - last);
      last = now;
      const slow = Math.exp(-dt / 420);
      vx *= slow;
      vy *= slow;
      view = turn(view, (vx * dt) / r, (-vy * dt) / r);
      turning = Math.hypot(vx, vy) > 0.012 ? requestAnimationFrame(step) : 0;
      schedule();
    };
    turning = requestAnimationFrame(step);
  }
  canvas.onpointerup = (e) => {
    const p = pointers.get(e.pointerId);
    pointers.delete(e.pointerId);
    if (p?.moved && globeMode && !p.pan && !pointers.size && !p.pinched)
      if (e.timeStamp - p.time < 70 && Math.hypot(p.vx, p.vy) > 0.12) coast(p);
    if (p && !p.moved) {
      highlight(null);
      if (game) guess(e.offsetX, e.offsetY);
      else if (Array.isArray(p.target)) explain(...p.target);
      else if (p.target === 'ground') return;
      else if (String(p.target).startsWith('land:')) {
        tapped = p.spot;
        visit(Number(p.target.slice(5)));
      } else select(p.target);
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
      hold();
      if (growth) growth.grabbed = true;
      rotate(...delta);
      schedule();
    }
    if (e.key === '+' || e.key === '=') scale(1.3);
    if (e.key === '-') scale(1 / 1.3);
    if (e.key === 'Home') home();
    // From the keyboard, the arrows turn the globe and Enter taps its middle.
    if (e.key === 'Enter' && game?.hear) {
      e.preventDefault();
      guess(canvas.clientWidth / 2, canvas.clientHeight / 2);
    }
  };
  new ResizeObserver(schedule).observe(canvas);
  document.fonts?.ready.then(schedule);
  drift();
  return {
    home,
    scale(f) {
      free = false;
      scale(f);
    },
    grow,
    // Go to a land: its nearest named stretch comes to the middle, clear of the card,
    // and its ideas light up. Null steps back out to the whole planet.
    land(g, members, room = { x: 0, y: 0 }) {
      stopGrowth();
      highlight(null);
      focus = null;
      route = [];
      group = members;
      land = g;
      // The stretch that was pressed, or the largest one. A subject with no stretch wide
      // enough for its name is met where most of its ideas sit together.
      const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
      const wide = names3d.filter((p) => p.group === g).sort((a, b) => b.area - a.area);
      let near = tapped ? wide.find((p) => dot(p.at, tapped) > 0.85) : wide[0];
      if (!near) {
        const own = [...members].map((id) => globe.get(id));
        const high = (p) => heightAt(p, g);
        near = { at: tapped ?? own.reduce((a, b) => (high(b) > high(a) ? b : a)), area: 0.12 };
      }
      tapped = null;
      const reach = Math.sqrt(near.area / Math.PI);
      fly(toMiddle(orientation(globe, view, reference)(near.at)), {
        zoom: Math.min(1.9, Math.max(1.2, 0.8 / reach)),
        panX: room.x,
        panY: room.y,
      });
    },
    mode(useGlobe) {
      stopGrowth();
      if (globeMode === useGlobe) return;
      globeMode = useGlobe;
      home();
    },
    // The game waits for a tap on the globe. Null hands the globe back.
    ask(hear) {
      signs ??= places(field, globe, nodes, { least: 0.06, crowd: 99, apart: 0.95 });
      game = hear && { hear, shown: new Map() };
      schedule();
      if (!hear) return stopTurning();
      focus = group = land = null;
      route = [];
      stopTurning();
      highlight(null);
      camera = homeCamera();
      schedule();
    },
    // Then a line runs from the pin to where the idea really is.
    reveal(id, word, right) {
      Object.assign(game, {
        hear: null,
        shown: new Map([[id, word]]),
        right,
        began: performance.now(),
      });
      stopTurning();

      // The pin lands first, then the globe turns along with the line.
      const turnTo = game;
      setTimeout(
        () => game === turnTo && bring([id], between(place(game.pin), view.get(id))),
        calm() ? 0 : 320,
      );
      const tick = () => {
        schedule();
        if (game?.pin && performance.now() - game.began < 1800) requestAnimationFrame(tick);
      };
      tick();
    },
    // At the end the globe turns by itself, past every idea from the round.
    finish(words) {
      game = { hear: null, shown: new Map(words) };
      highlight(null);
      schedule();
      if (calm()) return;
      let last = performance.now();
      const spin = (now) => {
        view = turn(view, Math.min(50, now - last) * 0.00025, 0);
        last = now;
        turning = game ? requestAnimationFrame(spin) : 0;
        schedule();
      };
      stopTurning();
      turning = requestAnimationFrame(spin);
    },
    // Selection is a highlight when the concept is in view. One on the far side
    // is turned to the front first. Dock details away from where the point ends up.
    set(id, trail = [], members = null) {
      stopGrowth();
      group = members;
      focus = id;
      route = trail;
      highlight(null);
      stopTurning();
      const leaving = land !== null && !id && !members;
      land = null;
      if (leaving) fly([0, 0], homeCamera(), drift);
      const turned = bring(id ? [id] : members || []);
      if (!id && !members) {
        free = true;
        spun = 0;
        drift();
      }
      schedule();
      if (turned && id) return { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 };
      return projected.find((p) => p.id === id);
    },
  };
}
