import {
  surface,
  rooms,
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
import { SPREAD, createPlanet, terrain } from './planet.js';
import { SHORE, bead, pin, places, writePlace } from './marks.js';
import { planGrowth, flight, beatAt, quarterOf, edgeKey, partial, glow, smooth } from './growth.js';
export function evidence(n) {
  const count = n.entries.length;
  const independent = n.entries.some((e) => e.kind === 'demonstrated' || e.kind === 'retained');
  const applied = n.entries.some((e) => e.kind === 'applied');
  return { count, independent, applied, radius: Math.sqrt(6 + 33 * count) };
}

export const homeCamera = () => ({ zoom: 1, panX: 0, panY: 0 });

// The nearest mark wins a crowded screen cell. Keep all documented,
// selected and directly highlighted points, even when superimposed.
// Panning and zooming only change the projection, never the embedding.
// The whole planet shows the ideas with the most work and links, and more come up as you
// zoom in. Each subject gives the same share of its ideas, so none is thinned out for
// being small. Rank 0 comes first; with a small record every idea fits and nothing waits.
export const ROOM = 260;
export function ranks(nodes, groups) {
  const bySubject = new Map();
  for (const id of nodes.keys())
    bySubject.set(groups.get(id), [...(bySubject.get(groups.get(id)) ?? []), id]);
  const weight = (id) => 3 * nodes.get(id).entries.length + nodes.get(id).edges.size;
  const share = new Map();
  for (const ids of bySubject.values())
    ids
      .sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1))
      .forEach((id, i) => share.set(id, i / ids.length));
  return new Map([...share].sort((a, b) => a[1] - b[1]).map(([id], i) => [id, i]));
}
// 1 when an idea has its place at this zoom, 0 when it waits for a closer look.
export function shown(rank, zoom, width = 1280, room = ROOM) {
  room *= width < 540 ? 0.7 : 1;
  const limit = room * Math.pow(Math.max(1, zoom), 1.6);
  return Math.min(1, Math.max(0, 1 + (4 * (limit - rank)) / limit));
}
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
// While the map grows, a longer line is a fainter one, so the few that run over many others
// stay quiet. Up to PLAIN radians a line keeps its full strength.
const PLAIN = 0.2;
export function hush(a, b) {
  const angle = Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  return angle <= PLAIN ? 1 : (PLAIN / angle) ** 1.5;
}
const LIGHT = (() => {
  const v = [-0.45, -0.55, 0.7];
  const d = Math.hypot(...v);
  return v.map((x) => x / d);
})();

// A turn takes this many radians a second, so once around is about three minutes.
const DRIFT = 0.035;
// The light rests this long on one idea, in seconds, and the last part of it is fading out.
const STAY = 7;
const LEAVE = 0.9;
// Left alone this long, in seconds, the planet and its light come to rest.
const REST = 90;
// Closer than this, the map is for ideas. Further out it is for whole lands.
const CLOSE = 1.6;

export function createMap(
  canvas,
  nodes,
  color,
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
  const globe = face(surface(nodes, color), anchor);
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
  const own = rooms(nodes);
  const rank = ranks(nodes, groups);
  const inLand = new Map();
  for (const g of SUBJECTS.keys())
    [...rank.keys()]
      .filter((id) => groups.get(id) === g)
      .sort((a, b) => rank.get(a) - rank.get(b))
      .forEach((id, i) => inLand.set(id, i));
  const soil = new Map([...nodes.keys()].map((id) => [id, firmness(nodes, id) * own.get(id) ** 2]));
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
  let view = globe,
    lines = [],
    link = null;
  let lastLand = 0,
    tapped = null;
  let camera = homeCamera(),
    hover = null,
    focus = null,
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
    // When someone last touched the page.
    stirred = performance.now(),
    // The idea whose connections are lit while nothing is picked, and the one opened before.
    lit = null,
    waited = 0,
    last = null;
  const pointers = new Map();
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
  const whole = () => !focus && !group && !game && !growth && camera.zoom < CLOSE;
  const resting = () => performance.now() - stirred > 1000 * REST;
  // Turning slowly shows every land in time, with nothing to press, and one idea after the
  // other lights up. Taking hold of the planet stops the turning but not the light. Closing a
  // card or pressing reset lets it go again. Nothing moves while the page is out of sight, or
  // once it has been left alone for a while. Phones get half the pictures a second.
  function drift() {
    if (spinning || calm()) return;
    const pace = globalThis.matchMedia?.('(pointer: coarse)').matches ? 30 : 12;
    let last = null;
    const step = (now) => {
      spinning = 0;
      if (turning || !whole() || calm() || document.hidden) return;
      const idle = resting();
      if (idle && steady()) {
        lit.asleep = true;
        return;
      }
      if (last === null || now - last >= pace) {
        const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
        last = now;
        if (free && !idle && over === null) view = turn(view, DRIFT * dt, 0);
        // Asked for before the next step, so that both come round in every frame.
        schedule();
      }
      spinning = requestAnimationFrame(step);
    };
    spinning = requestAnimationFrame(step);
  }
  // Any sign of a visitor wakes the planet where it stopped.
  function stir() {
    const slept = resting() && !document.hidden;
    stirred = performance.now();
    if (slept) schedule();
  }
  for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel'])
    globalThis.addEventListener(type, stir, { passive: true });
  document.addEventListener('visibilitychange', () => {
    stirred = performance.now();
    if (document.hidden) return;
    if (lit) lit.ends = Math.max(lit.ends, stirred + 3000);
    schedule();
  });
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
  // Where a place on the globe shows on screen.
  const onScreen = (u, circle) => {
    const k = circle.r * lens(circle, u.z);
    return { u, x: circle.x + u.x * k, y: circle.y + u.y * k, z: facing(circle, u.z) };
  };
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
  const font = (size, weight = 500) => `${weight} ${size}px Outfit, sans-serif`;
  // One idea at a time: the light rests on it, draws its links to a few others, names them
  // all, then goes along one of those links to the next. Everything is chosen when the light
  // arrives, so no name hops or blinks while it stays.
  const steady = () => {
    const now = performance.now();
    return lit && now - lit.began > 2200 && now < lit.ends - 1000 * LEAVE;
  };
  const meets = (a, b, air = 0) =>
    a.l < b.r + air && a.r > b.l - air && a.t < b.b + air && a.b > b.t - air;
  // Long names take two rows, split as evenly as the words allow.
  function rowsOf(name) {
    const words = name.split(' ');
    if (name.length < 17 || words.length < 2) return [name];
    const ways = words
      .slice(1)
      .map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
    const long = (rows) => Math.max(...rows.map((row) => row.length));
    return ways.reduce((a, b) => (long(b) < long(a) ? b : a));
  }
  // The sides of a dot its name can take: how much of its width and height to shift by.
  const SIDES = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [0.8, 0.9],
    [-0.8, 0.9],
    [0.8, -0.9],
    [-0.8, -0.9],
  ];
  function nameBox(p, name, side) {
    const air = 11;
    const x = p.x + side[0] * (name.w / 2 + air),
      y = p.y + side[1] * (name.h / 2 + air);
    return { l: x - name.w / 2, r: x + name.w / 2, t: y - name.h / 2, b: y + name.h / 2 };
  }
  // The heading and the buttons sit in the corners.
  const fits = (b, width, height) =>
    b.l > 8 &&
    b.r < width - 8 &&
    b.t > (width < 540 ? 110 : 48) &&
    b.b < height - 12 &&
    !(b.t < 100 && b.l < 160) &&
    !(b.b > height - 74 && (b.l < 180 || b.r > width - 170));
  // Where an idea shows now and at the end of a stay, since the planet turns on meanwhile.
  const course = (u, circle) =>
    (free && !calm() ? [0, DRIFT * (STAY - LEAVE)] : [0]).map((a) =>
      onScreen(turn(new Map([['', u]]), a, 0).get(''), circle),
    );
  function begin(id, { from = null, side = null, ahead = true, ...seat }) {
    const { seen, circle, width, height, dots, grounds } = seat;
    const phone = width < 540;
    ctx.font = font((phone ? 13 : 15) + 2, 600);
    const size = (k) => {
      const rows = rowsOf(nodes.get(k).name);
      return {
        rows,
        w: Math.max(...rows.map((row) => ctx.measureText(row).width)) + 8,
        h: rows.length * (phone ? 18 : 21),
      };
    };
    const later = (k) => course(view.get(k), circle);
    const taken = [];
    // How much a name would cover from here: dots, names on the ground and lit lines.
    const cover = (k, at, name, where, lines) => {
      let sum = 0;
      for (const [t, p] of at.entries()) {
        const box = nameBox(p, name, where);
        if (!fits(box, width, height)) return Infinity;
        for (const other of taken) {
          if (meets(box, other.boxes[t], 8)) return Infinity;
          const q = other.at[t];
          if (meets(box, { l: q.x, r: q.x, t: q.y, b: q.y }, 9)) return Infinity;
        }
        for (const [d, spots] of dots)
          if (
            d !== k &&
            meets(box, { l: spots[t].x, r: spots[t].x, t: spots[t].y, b: spots[t].y }, 5)
          )
            sum += 1;
        for (const ground of grounds) if (meets(box, ground[t])) sum += 4;
        for (const line of lines)
          for (let i = 1; i < 12; i++) {
            const x = line[0][t].x + ((line[1][t].x - line[0][t].x) * i) / 12,
              y = line[0][t].y + ((line[1][t].y - line[0][t].y) * i) / 12;
            if (meets(box, { l: x, r: x, t: y, b: y }, 3)) sum += 1;
          }
      }
      return sum / at.length;
    };
    const seatAt = (k, at, name, sides, lines) => {
      const costs = sides.map((where) => cover(k, at, name, where, lines));
      const least = Math.min(...costs);
      const where = sides[costs.indexOf(least)];
      return { id: k, at, name, side: where, least, boxes: at.map((p) => nameBox(p, name, where)) };
    };
    const reaches = (k) => Number(groups.get(k) !== groups.get(id));
    const near = [...nodes.get(id).edges.keys()]
      .filter((k) => k !== from && view.get(k).z > 0.5)
      .map((k) => ({ k, at: later(k), name: size(k) }))
      .sort(
        (a, b) =>
          Number(seen.has(a.k)) - Number(seen.has(b.k)) ||
          reaches(b.k) - reaches(a.k) ||
          rank.get(a.k) - rank.get(b.k),
      );
    const home = { at: later(id), name: size(id) };
    // Try the idea's own name on every side, and keep the one that leaves most room for the
    // names around it.
    let best = null;
    for (const where of side ? [side] : SIDES) {
      taken.length = 0;
      const own = seatAt(id, home.at, home.name, [where], []);
      if (own.least === Infinity) continue;
      taken.push(own);
      const lines = [];
      let score = -own.least;
      for (const { k, at, name } of near) {
        if (taken.length > (phone ? 2 : 3)) break;
        // Ends that sit almost on top of the idea can't be told from it.
        if (Math.hypot(at[0].x - home.at[0].x, at[0].y - home.at[0].y) < (phone ? 24 : 34))
          continue;
        const line = [home.at, at];
        // The line to it may not run through a name that is already there.
        const through = taken.some((other) =>
          at.some((_, t) =>
            Array.from({ length: 11 }, (_, i) => (i + 1) / 12).some((f) => {
              const x = home.at[t].x + (at[t].x - home.at[t].x) * f,
                y = home.at[t].y + (at[t].y - home.at[t].y) * f;
              return meets(other.boxes[t], { l: x, r: x, t: y, b: y }, 2);
            }),
          ),
        );
        if (through) continue;
        const end = seatAt(k, at, name, SIDES, [...lines, line]);
        if (end.least > 2) continue;
        taken.push(end);
        lines.push(line);
        score += 4 - end.least;
      }
      if (!best || score > best.score) best = { score, names: [...taken] };
    }
    if (!best) return null;
    const ends = best.names.slice(1).map((n) => n.id);
    // It goes on to an idea that will still face the viewer and has room for names of its own,
    // rather in another subject.
    const next =
      ahead &&
      ends
        .filter((k) => {
          const p = view.get(k);
          return nodes.get(k).edges.size > 3 && !seen.has(k) && p.z > 0.68 && (!free || p.x < 0.25);
        })
        .sort((a, b) => reaches(b) - reaches(a) || rank.get(a) - rank.get(b))
        .find((k) => {
          const side = best.names.find((n) => n.id === k).side;
          return (
            begin(k, { ...seat, from: id, side, ahead: false })?.names.length > (phone ? 1 : 2)
          );
        });
    if (ahead) seen.add(id);
    const began = performance.now();
    return {
      id,
      from,
      next,
      ends: began + 1000 * STAY,
      leave: 1000 * LEAVE,
      began,
      seen,
      names: best.names.map(({ id: k, name, side: where }) => ({ id: k, ...name, side: where })),
      show: new Map(),
      drawn: began,
      asleep: false,
    };
  }
  function light(circle, width, height) {
    const now = performance.now();
    const held = [...pointers.values()].some((p) => p.moved) || turning;
    const facesUs = (id) => view.get(id).z > 0.55;
    const inView = (id) => smooth((view.get(id).z - 0.15) / 0.25);
    if (lit?.asleep && !resting()) Object.assign(lit, { asleep: false, ends: now + 3000 });
    // Turned away, an idea goes out at once and the light finds one that faces the viewer.
    if (lit && !facesUs(lit.id) && lit.ends - now > 300)
      Object.assign(lit, { ends: now + 300, leave: 300, next: null, asleep: false });
    if (lit?.next && view.get(lit.next).z < 0.62 && now < lit.ends - lit.leave) lit.next = null;
    const over = lit && !lit.asleep && now > lit.ends && !(calm() && facesUs(lit.id));
    if (!lit || over) {
      const dark = { strength: new Map(), links: [], names: [] };
      if (held) return dark;
      const seen = lit && lit.seen.size < 60 ? lit.seen : new Set();
      const dots = [...rank]
        .filter(([id, r]) => shown(r, camera.zoom, width) && view.get(id).z > 0.25)
        .map(([id]) => [id, course(view.get(id), circle)]);
      const grounds = names3d
        .filter((n) => n.box)
        .map(({ at, box }) => {
          const way = course(place(at), circle);
          return way.map(({ x, y }) => {
            const [dx, dy] = [x - way[0].x, y - way[0].y];
            return { l: box.l + dx, r: box.r + dx, t: box.t + dy, b: box.b + dy };
          });
        });
      // The very first frame hasn't written the names on the ground yet.
      if (!grounds.length && waited++ < 3) {
        schedule();
        return dark;
      }
      waited = 0;
      const at = { seen, circle, width, height, dots, grounds };
      const next = lit?.next;
      lit =
        next &&
        begin(next, { ...at, from: lit.id, side: lit.names.find((n) => n.id === next)?.side });
      // Nowhere to go on to, so it starts somewhere new, near the middle and a little to the
      // left of it, since the planet turns to the right.
      if (!lit) {
        const score = (id) => {
          const p = view.get(id);
          return (
            3 * p.z -
            (free ? 4 * Math.max(0, p.x) : 0) +
            0.5 *
              Math.min(
                4,
                [...nodes.get(id).edges.keys()].filter((k) => groups.get(k) !== groups.get(id))
                  .length,
              ) +
            0.1 * Math.min(8, nodes.get(id).edges.size)
          );
        };
        const few = [...nodes.keys()]
          .filter((id) => nodes.get(id).edges.size > 3 && !seen.has(id) && view.get(id).z > 0.75)
          .sort((a, b) => score(b) - score(a))
          .slice(0, 60);
        for (const id of few) {
          const other = begin(id, at);
          if (other && !(lit?.names.length >= other.names.length)) lit = other;
          if (lit?.names.length > 2) break;
        }
      }
      if (!lit) return dark;
    }
    const age = calm() ? 9 : (now - lit.began) / 1000;
    const out = calm() || lit.asleep ? 1 : 1 - smooth(1 - (lit.ends - now) / lit.leave);
    const come = lit.from ? 1 : smooth(age / 0.7);
    const strength = new Map([[lit.id, come * (lit.next ? 1 : out) * inView(lit.id)]]),
      links = [],
      names = [];
    for (const [i, { id }] of lit.names.entries()) {
      if (!i) continue;
      const stays = (id === lit.next ? 1 : out) * inView(id);
      strength.set(id, stays * smooth((age - 0.7) / 0.7));
      links.push([lit.id, id, smooth(age / 1.2), stays * come]);
    }
    if (lit.from && age < 1) {
      const left = 1 - smooth(age);
      strength.set(lit.from, left);
      links.push([lit.from, lit.id, 1, left]);
    }
    // Every name keeps its side. If the visitor turns the planet so that it would leave the
    // screen or run into another, it fades.
    const ease = calm() ? 1 : Math.min(1, (now - lit.drawn) / 250);
    lit.drawn = now;
    for (const name of lit.names) {
      const box = nameBox(onScreen(view.get(name.id), circle), name, name.side);
      const clear = fits(box, width, height) && !names.some((n) => meets(box, n.box, 2));
      const was = lit.show.get(name.id) ?? 1;
      const show = was + Math.max(-ease, Math.min(ease, Number(clear) - was));
      lit.show.set(name.id, show);
      const own = name.id === lit.id ? come * out * inView(lit.id) : strength.get(name.id);
      names.push({ id: name.id, rows: name.rows, box, strength: show * own });
    }
    return { strength, links, names, id: lit.id, swell: lit.from ? smooth(age / 0.6) : 1 };
  }
  // Bring picked concepts round from the far side. The turn is gradual, so it reads
  // as the same globe, but instant on load and with reduced motion.
  const outOfView = (from, ids) => towards(from, ids, horizon(LENS) + 0.15);
  function bring(angles) {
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
    const active = reading ? focus || hover : hover || focus;
    lines = [];
    const highlightGroup = group && !active;
    // Seen whole, the planet only names its lands. Ideas are named once you go closer.
    const overview = whole() && !hover;
    const nearby = new Set(nodes.get(active)?.edges.keys());

    const circle = sphere(width, height, camera);
    stars(ctx, width, height);
    const now = growth && growthNow();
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
    const all = hemisphere(view, circle);
    const byId = new Map(all.map((p) => [p.id, p]));
    const zoom = camera.zoom;
    const center = byId.get(focus);
    // Names on the globe come in one size, a little larger for the few that are lit.
    const phone = width < 540,
      size = phone ? 13 : 15;
    const shine = whole() && !hover ? light(circle, width, height) : null;
    if (shine) drift();
    // After a look elsewhere it starts again at an idea that faces the viewer.
    else if (!hover) lit = null;
    // Marks step aside for the names on the ground and the ones beside the lit ideas.
    const boxes = [
      ...(!now && (!reading || land !== null) ? names3d : [])
        .filter((n) => n.box)
        .map((n) => ({ ...n.box, hide: 0.88 })),
      ...(shine?.names ?? []).map((n) => ({ ...n.box, hide: 0.92 * n.strength })),
    ];
    const aside = (p) =>
      boxes.reduce((least, b) => {
        const d = Math.hypot(Math.max(b.l - p.x, 0, p.x - b.r), Math.max(b.t - p.y, 0, p.y - b.b));
        return Math.min(least, 1 - b.hide * (1 - smooth((d - 3) / 9)));
      }, 1);
    if (locate && reading) {
      const target = view.get(focus);
      let hint = '';
      if (focus && target.z < horizon(circle)) {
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
      } else if (group && ![...group].some((id) => byId.has(id))) {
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
      p.lead = p.id === anchor && !active && !group && !overview;
      p.important = p.focus || nearby.has(p.id);
      p.radius = Math.max(
        p.focus ? 6 : p.important ? 4 : 1,
        m.radius * (m.count ? 1 : Math.pow(zoom, 0.2) * p.scale),
      );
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
        p.radius = Math.max(2.4, p.radius);
      }
      if (game) p.priority = 0;
      p.alpha =
        p.important || highlightGroup
          ? 1
          : active
            ? p.count
              ? 0.53
              : 0.19
            : p.count
              ? 0.99
              : Math.min(0.96, 0.63 + 0.28 * p.z + 0.12 * Math.log2(zoom));
      if (!p.important && !p.member) {
        p.alpha *= Math.min(1, 0.06 + 2.2 * p.z);
        if (p.z < 0.31) p.priority = 0;
        else if (p.priority) p.priority += p.z * 2;
        if (reading) {
          p.priority = 0;
          p.alpha *= group?.has(p.id) ? 0.6 : 0.34;
        }
      }
      if (reading && p.important && !p.focus && center)
        p.outward = [p.x - center.x, p.y - center.y];
      if (overview) p.priority = 0;
      if (!now && !p.important && !p.member && !game?.shown.has(p.id) && hover !== p.id) {
        const due = shown(rank.get(p.id), zoom, width);
        if (!reading) p.alpha *= smooth((p.z - 0.1) / 0.4);
        if (!due && !shine?.strength.has(p.id)) {
          p.hidden = true;
          continue;
        }
        p.alpha *= due * (reading ? 1 : aside(p));
        if (due < 1) p.priority = 0;
      }
      // An open land shows its main ideas first, and more as you come closer.
      if (land !== null && p.member && !now) {
        const due = shown(inLand.get(p.id), zoom / 1.3, width, phone ? 68 : 94) * aside(p);
        if (!due) {
          p.hidden = true;
          continue;
        }
        p.alpha *= due * smooth((p.z - 0.02) / 0.25);
        if (due < 1) p.priority = 0;
      }
      // The idea you came from keeps its name.
      if (p.id === last && p.important && !p.focus) p.priority = 5e5;
      if (shine) {
        const s = shine.strength.get(p.id) ?? 0;
        p.alpha = p.alpha * (1 - s) * 0.8 + s;
        p.strong = s > 0.5;
        if (s) p.radius = Math.max(p.radius, (p.id === shine.id ? 4.5 + 2 * shine.swell : 4.5) * s);
      }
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
    for (const place of game ? signs : names3d)
      writePlace(ctx, place, orientation(globe, view, reference), circle, {
        ratio,
        alpha: now
          ? now.back
          : names * (1 - 0.8 * quiet) * (land === null ? 1 : place.group === land ? 0.6 : 0.22),
        size: overview || now ? 1.25 : 1,
        bright: place.group === over,
      });
    ctx.font = font(size);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (!now && !shine)
      labels = placeLabels(
        projected,
        width,
        height,
        (s) => ctx.measureText(s).width,
        zoom,
        [panel?.(), ...(game ? signs : names3d).map((n) => n.box)].filter(Boolean),
        // Subject names take some of the room, so fewer concepts are named beside them.
        land === null ? 0.5 : 1,
      );
    const named = new Set(labels.map(({ p }) => p?.id));
    const across = (a, b) =>
      // Links between subjects rise a little off the ground.
      bow(a, b, circle, groups.get(a.id) === groups.get(b.id) ? 0 : LIFT);
    const sparks = [];
    const trail = (path) => {
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.stroke();
    };
    const tint = (a, b) => {
      const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
      grad.addColorStop(0, a.color);
      grad.addColorStop(1, b.color);
      return grad;
    };
    // There is no web of lines: one shows because an idea at its end is picked or pointed
    // at, or while the map grows.
    const stroke = (a, b, bright) => {
      if (!a || !b || (!bright && (a.hidden || b.hidden))) return;
      const traced = Boolean(link?.includes(a.id) && link.includes(b.id));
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
      if (bright && (!group || (group.has(a.id) && group.has(b.id)))) {
        for (let i = 1; i < path.length; i++) lines.push([path[i - 1], path[i], a.id, b.id]);
      }
      ctx.globalAlpha = bright
        ? 0.94
        : Math.min(0.67, 0.52 * Math.pow(zoom, 0.24)) *
          Math.min(1, 0.1 + Math.min(a.z, b.z) * 2.7) *
          hush(a.u, b.u);
      // A lit line without a name at its end stays behind the ones that have one.
      if (bright && !traced && (link || !named.has(b.id))) ctx.globalAlpha *= 0.4;
      // At the end of the replay the lines go, and the light takes over.
      if (now) ctx.globalAlpha *= (1 - 0.85 * now.dim) * (1 - now.back);
      if (heat > 0.02) {
        // Fade toward the horizon like everything else.
        const rim = Math.min(1, 0.15 + Math.min(a.z, b.z) * 2.5);
        ctx.strokeStyle = tint(a, b);
        ctx.globalAlpha = Math.max(
          ctx.globalAlpha * 0.55,
          0.95 * heat * rim * (1 - 0.85 * now.dim),
        );
        ctx.lineWidth = 0.7 + 1.5 * heat;
        trail(path);
        return;
      }
      // Links that stay back are thin; lit ones carry the colors of both their ideas.
      const far = groups.get(a.id) !== groups.get(b.id);
      ctx.strokeStyle = bright ? tint(a, b) : a.color;
      if (!bright) ctx.globalAlpha = Math.min(1, ctx.globalAlpha * (far ? 1.155 : 0.6325));
      ctx.lineWidth = traced ? 2.5 : bright ? 1.6 : far ? 1.1 : 0.55 + 0.45 * Math.min(a.z, b.z);
      trail(path);
    };
    for (const [from, to, share, strength] of shine?.links ?? []) {
      const a = byId.get(from),
        b = byId.get(to);
      if (!a || !b || strength < 0.02) continue;
      const path = partial(across(a, b), share);
      ctx.strokeStyle = tint(a, b);
      ctx.lineWidth = 1.9;
      ctx.globalAlpha = 0.95 * strength * Math.min(1, 0.15 + Math.min(a.z, b.z) * 3);
      trail(path);
      const tip = path.at(-1);
      if (share < 1) sparks.push([tip.x, tip.y, 10, b.color, strength]);
    }
    if (now) for (const [a, b] of edges) stroke(byId.get(a), byId.get(b), false);
    if (active) for (const id of nearby) stroke(byId.get(active), byId.get(id), true);
    // A line the mouse has moved onto stays, though it has left the dot.
    else if (link) stroke(byId.get(link[0]), byId.get(link[1]), true);
    // Lambert light for a mark on the globe's surface: 1 facing the light, 0 in shadow.
    const sunny = (p) =>
      Math.max(
        0,
        ((p.x - circle.x) / circle.r) * LIGHT[0] +
          ((p.y - circle.y) / circle.r) * LIGHT[1] +
          p.z * LIGHT[2],
      );
    const orb = (p) => {
      const light = sunny(p);
      let r = Math.max(p.radius, 1.6 + 2.4 * p.z);
      if (!p.important) r *= p.count ? 1 : Math.max(0.6, own.get(p.id));
      if (p.come) {
        r *= now.size;
        if (growth.fine.has(p.id) && !p.chain) r *= 0.62 + 0.38 * now.back;
        const flash = growth.still ? 0 : p.come.flash * (growth.fine.has(p.id) ? 0.35 : 1);
        glow(ctx, p.x, p.y, r * (2.5 + 4 * p.come.lit), p.color, p.alpha * flash);
        if (p.chain) glow(ctx, p.x, p.y, r * 3.4, p.color, 0.6 * p.chain * now.dim * p.alpha);
        r *= p.come.swell;
      }
      bead(ctx, p, r, { light, reading: reading && !p.member });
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
        ctx.strokeStyle = tint(a, b);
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
    if (shine) {
      ctx.font = font(size + 2, 600);
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(4,9,17,.8)';
      labels = [];
      for (const { id, rows, box, strength } of shine.names) {
        if (strength < 0.02) continue;
        ctx.globalAlpha = strength * names;
        const tall = (box.b - box.t) / rows.length;
        for (const [draw, color] of [
          ['strokeText', ''],
          ['fillText', id === shine.id ? '#fff' : '#d3deec'],
        ]) {
          if (color) ctx.fillStyle = color;
          for (const [i, row] of rows.entries())
            ctx[draw](row, (box.l + box.r) / 2, box.t + (i + 0.5) * tall);
        }
        if (strength > 0.4)
          labels.push({ id, l: box.l, t: box.t, w: box.r - box.l, h: box.b - box.t });
      }
      ctx.font = font(size);
    }
    for (const { p, l, t, w, h } of shine ? [] : labels) {
      ctx.globalAlpha = (p.important ? 1 : active ? 0.59 : 0.96) * names;
      ctx.strokeStyle = 'rgba(4,9,17,.72)';
      ctx.lineWidth = 4;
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
    names = 1;
    highlight(null);
    focus = group = land = null;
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
    const kept = new Set(
      resolveDetail(all.filter((p) => shown(rank.get(p.id), 1, width))).map((p) => p.id),
    );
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
      // The names and dots lit on the planet open their ideas.
      if (lit && whole()) {
        const name = labels.find((b) => x >= b.l && x <= b.l + b.w && y >= b.t && y <= b.t + b.h);
        const dot = projected.find((p) => p.strong && Math.hypot(x - p.x, y - p.y) < 14);
        const id = name?.id ?? name?.p.id ?? dot?.id;
        if (id) return id;
      }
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
        soil.get(id) * Math.exp((at.x * p.x + at.y * p.y + at.z * p.z - 1) / SPREAD ** 2);
    game.pin = orientation(view, globe, reference)(at);
    // A long name can run onto the land beside it. A tap on its letters means the name.
    const name = signs.find(({ box }) => box && x > box.l && x < box.r && y > box.t && y < box.b);
    game.hear(name?.group ?? sums.indexOf(Math.max(...sums)));
  }
  function drop(circle) {
    const age = calm() ? 9 : (performance.now() - game.began) / 1000;
    const [id] = game.shown.keys();
    const from = onScreen(place(game.pin), circle),
      to = onScreen(view.get(id), circle);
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
    view = turn(view, x, y);
  }
  function home() {
    stopGrowth();
    stopTurning();
    camera = homeCamera();
    view = globe;
    free = true;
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
    } else {
      view = dragGlobe(view, sphere(canvas.clientWidth, canvas.clientHeight, camera), p, { x, y });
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
    if (p?.moved && !p.pan && !pointers.size && !p.pinched)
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
      group = members;
      land = g;
      // The stretch that was pressed, or the one with the most ideas around it. A subject with no stretch wide
      // enough for its name is met where most of its ideas sit together.
      const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
      const around = ({ at }) => [...members].filter((id) => dot(globe.get(id), at) > 0.7).length;
      const wide = names3d
        .filter((p) => p.group === g)
        .map((p) => [p, around(p)])
        .sort((a, b) => b[1] - a[1])
        .map(([p]) => p);
      let near = tapped ? wide.find((p) => dot(p.at, tapped) > 0.85) : wide[0];
      if (!near) {
        const own = [...members].map((id) => globe.get(id));
        const high = (p) => heightAt(p, g);
        near = { at: tapped ?? own.reduce((a, b) => (high(b) > high(a) ? b : a)), area: 0.12 };
      }
      // Its name sits where there is room for it, away from the crowd. Look halfway between
      // the name and the busiest place around it, so both show.
      const own = [...members].map((id) => globe.get(id)).filter((p) => dot(p, near.at) > 0.5);
      const crowd = (p) => own.filter((q) => dot(p, q) > 0.9).length;
      const busy = tapped ? null : own.reduce((a, b) => (a && crowd(a) >= crowd(b) ? a : b), null);
      const aim = ['x', 'y', 'z'].map((k) => near.at[k] + (busy?.[k] ?? 0));
      const long = Math.hypot(...aim);
      const middle = { x: aim[0] / long, y: aim[1] / long, z: aim[2] / long };
      tapped = null;
      const reach = Math.sqrt(near.area / Math.PI);
      fly(toMiddle(orientation(globe, view, reference)(middle)), {
        zoom: Math.min(1.9, Math.max(1.2, 0.8 / reach)),
        panX: room.x,
        panY: room.y,
      });
    },
    // Whatever is picked comes to the middle of the open space, close enough for the ideas
    // around it to spread out.
    center(id) {
      if (!id) return;
      const { clientWidth: w, clientHeight: h } = canvas;
      const box = panel?.();
      const room = { l: 0, r: w, t: 0, b: h };
      if (box && box.r - box.l < w * 0.7) room.l = box.r;
      else if (box) room.b = box.t;
      const wide = room.r - room.l,
        tall = room.b - room.t;
      const at = view.get(id);
      const angles = [...nodes.get(id).edges.keys()]
        .map((k) => view.get(k))
        .map((p) => Math.acos(Math.min(1, p.x * at.x + p.y * at.y + p.z * at.z)))
        .filter((a) => a < 1)
        .sort((a, b) => a - b);
      const reach = Math.max(0.12, angles[Math.floor(0.85 * (angles.length - 1))] ?? 0.3);
      const one = sphere(w, h, homeCamera());
      const spread = one.r * Math.sin(reach) * lens(one, Math.cos(reach));
      const zoom = Math.min(2, Math.max(1, (0.36 * Math.min(wide, tall)) / spread));
      fly(toMiddle(at), {
        zoom,
        panX: (room.l + room.r - w) / 2,
        panY: (room.t + room.b - h) / 2,
      });
    },
    // The game waits for a tap on the globe. Null hands the globe back.
    ask(hear) {
      signs ??= places(field, globe, nodes, { least: 0.06, crowd: 99, apart: 0.95 });
      game = hear && { hear, shown: new Map() };
      schedule();
      if (!hear) return stopTurning();
      focus = group = land = null;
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
        () => game === turnTo && bring(between(place(game.pin), view.get(id))),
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
    // Light up an idea, or the members of a course, or nothing. Dock details away from the
    // place this returns. An idea then comes to the middle with `center`. A course only turns
    // when more of it shows from another side.
    set(id, members = null) {
      stopGrowth();
      stopTurning();
      highlight(null);
      last = id && id !== focus ? focus : id ? last : null;
      const leaving = !id && !members && (focus || land !== null);
      group = members;
      focus = id;
      land = null;
      if (!id && !members) free = true;
      if (leaving) fly([0, 0], homeCamera());
      if (members) fly(outOfView(view, members) ?? [0, 0], homeCamera());
      schedule();
      return id ? { x: canvas.clientWidth, y: 0 } : null;
    },
  };
}
