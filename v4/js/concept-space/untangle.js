// Where each idea sits. The goal is short lines: whatever an idea links to should be beside it.
// Three steps, from coarse to fine. First every two ideas push each other away while linked
// ones pull together. Then ideas trade places whenever that makes their lines shorter. Last,
// each idea tries a few spots nearby and moves only if its score drops: how many other lines
// its own lines cross, how long they are, and how much it crowds its neighbors. The last two
// steps take turns, and no link is dropped to get there.
// It takes about a minute, so only scripts/arrange-record.mjs runs it, never a visitor.
import { arrange, rooms } from './globe.js';

// Distances are in gaps: how far apart ideas would sit if the globe were shared out evenly.
// A long line costs more than several short ones of the same length together.
const cost = (d) => d + 0.02 * d ** 3;
const TURNS = 4; // how often trading and nudging take turns
const TRADES = 4e7; // how many trades are tried each time
const PULL = 9; // how hard a link pulls against all the pushing
const PASSES = 6; // how often every idea gets its turn to move
const TRIES = 16; // how many spots it tries each time
const LENGTH = 5; // a line one gap long costs about as much as LENGTH crossings
// Two ideas in one spot cost as much as CROWD crossings, and nothing once they are far enough
// apart: ROOMY times the ground they own.
const CROWD = 10;
const ROOMY = 1.3;

// The same numbers every time, so the map is the same every time.
function dice(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
function unit(at) {
  for (let a = 0; a < at.length; a += 3) {
    const d = Math.hypot(at[a], at[a + 1], at[a + 2]) || 1;
    at[a] /= d;
    at[a + 1] /= d;
    at[a + 2] /= d;
  }
  return at;
}
// The record as plain lists: each idea's links and the ground it owns.
function lists(nodes) {
  const ids = [...nodes.keys()];
  const index = new Map(ids.map((id, i) => [id, i]));
  const next = ids.map((id) => [...nodes.get(id).edges.keys()].map((k) => index.get(k)));
  const links = next.flatMap((near, i) => near.filter((j) => i < j).map((j) => [i, j]));
  const room = rooms(nodes);
  const wide = ids.map((id) => room.get(id));
  const gap = Math.sqrt((4 * Math.PI) / wide.reduce((sum, w) => sum + w * w, 0));
  return { ids, next, links, wide, gap };
}
const flat = (ids, places) =>
  Float64Array.from(ids.flatMap((id) => ['x', 'y', 'z'].map((k) => places.get(id)[k])));
const spots = (ids, at) =>
  new Map(ids.map((id, i) => [id, { x: at[3 * i], y: at[3 * i + 1], z: at[3 * i + 2] }]));

// Every two ideas push each other away, more the closer they are, and linked ones pull.
// Steps get smaller until it rests. Then ideas that still overlap move apart.
function gather({ next, links, wide, gap }, at) {
  const n = next.length;
  const force = new Float64Array(3 * n);
  const ground = wide.map((w) => (w * w * gap * gap) / (4 * Math.PI));
  const rounds = 300,
    [hot, cold] = [0.3, 0.002];
  for (let t = 0; t < rounds; t++) {
    force.fill(0);
    for (let i = 0; i < n; i++) {
      const a = 3 * i;
      let [fx, fy, fz] = [0, 0, 0];
      for (let j = i + 1; j < n; j++) {
        const b = 3 * j,
          x = at[a] - at[b],
          y = at[a + 1] - at[b + 1],
          z = at[a + 2] - at[b + 2],
          k = 1 / (x * x + y * y + z * z + 1e-6),
          u = k * ground[j],
          v = k * ground[i];
        fx += u * x;
        fy += u * y;
        fz += u * z;
        force[b] -= v * x;
        force[b + 1] -= v * y;
        force[b + 2] -= v * z;
      }
      force[a] += fx;
      force[a + 1] += fy;
      force[a + 2] += fz;
    }
    // Many links at once would throw a hub about, so each of its links pulls less.
    const pull = (i) => PULL / Math.max(1, next[i].length / 8);
    for (const [i, j] of links)
      for (let c = 0; c < 3; c++) {
        const d = at[3 * i + c] - at[3 * j + c];
        force[3 * i + c] -= pull(i) * d;
        force[3 * j + c] += pull(j) * d;
      }
    const step = hot * (cold / hot) ** (t / (rounds - 1));
    for (let a = 0; a < 3 * n; a += 3) {
      const d = Math.hypot(force[a], force[a + 1], force[a + 2]) || 1,
        k = Math.min(step, d * 0.5) / d;
      for (let c = 0; c < 3; c++) at[a + c] += force[a + c] * k;
    }
    unit(at);
  }
  return loosen({ next, links, wide, gap }, at);
}
function loosen({ next, links, wide, gap }, at) {
  const n = next.length;
  const force = new Float64Array(3 * n);
  const rounds = 150,
    cell = 0.12;
  const key = (x, y, z) => ((x + 20) * 64 + (y + 20)) * 64 + z + 20;
  for (let t = 0; t < rounds; t++) {
    force.fill(0);
    // Only ideas in the same small cube or the ones around it can touch.
    const cubes = new Map();
    const cube = (i) => [0, 1, 2].map((c) => Math.floor(at[3 * i + c] / cell));
    for (let i = 0; i < n; i++) {
      const k = key(...cube(i));
      if (!cubes.has(k)) cubes.set(k, []);
      cubes.get(k).push(i);
    }
    for (let i = 0; i < n; i++) {
      const [x, y, z] = cube(i);
      for (let u = -1; u < 2; u++)
        for (let v = -1; v < 2; v++)
          for (let w = -1; w < 2; w++)
            for (const j of cubes.get(key(x + u, y + v, z + w)) ?? []) {
              if (j <= i) continue;
              const [a, b] = [3 * i, 3 * j];
              const [dx, dy, dz] = [0, 1, 2].map((c) => at[a + c] - at[b + c]);
              const d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-7,
                own = (gap * (wide[i] + wide[j])) / 2;
              if (d >= own) continue;
              const k = Math.min(0.31 * (own / d - 1) * d, 0.05) / d;
              for (const [c, off] of [dx, dy, dz].entries()) {
                force[a + c] += k * off;
                force[b + c] -= k * off;
              }
            }
    }
    const pull = 0.05 * (1 - t / rounds);
    for (const [i, j] of links) {
      const [a, b] = [3 * i, 3 * j];
      const off = [0, 1, 2].map((c) => at[a + c] - at[b + c]);
      const d = Math.sqrt(off[0] * off[0] + off[1] * off[1] + off[2] * off[2]) + 1e-7,
        own = (gap * (wide[i] + wide[j])) / 2;
      if (d < own) continue;
      const k = pull * (1 - own / d);
      for (let c = 0; c < 3; c++) {
        force[a + c] -= (k / Math.max(1, next[i].length / 6)) * off[c];
        force[b + c] += (k / Math.max(1, next[j].length / 6)) * off[c];
      }
    }
    for (let a = 0; a < 3 * n; a++) at[a] += force[a];
    unit(at);
  }
  return at;
}

// Ideas trade places when that makes their lines cost less. Early on a worse trade passes now
// and then too, so nobody is stuck where they started. Each idea looks at the spots around
// one it links to, and only trades with an idea that owns about as much ground.
function trade({ next, wide, gap }, at, { trades, warm }) {
  const n = next.length,
    random = dice(5),
    cool = 0.03,
    AROUND = 14;
  const spot = Uint32Array.from({ length: n }, (_, i) => i),
    who = Uint32Array.from(spot);
  const near = Array.from({ length: n }, (_, i) => {
    const all = [];
    for (let j = 0; j < n; j++)
      if (j !== i)
        all.push([
          -(at[3 * i] * at[3 * j] + at[3 * i + 1] * at[3 * j + 1] + at[3 * i + 2] * at[3 * j + 2]),
          j,
        ]);
    return Uint32Array.from(all.sort((a, b) => a[0] - b[0]).slice(0, AROUND), ([, j]) => j);
  });
  // The cost of every length, looked up by how far apart two spots are.
  const Q = 65536;
  const costs = Float64Array.from({ length: Q + 1 }, (_, k) => cost((2 * Math.sqrt(k / Q)) / gap));
  const between = (a, b) => {
    const x = at[3 * a] - at[3 * b],
      y = at[3 * a + 1] - at[3 * b + 1],
      z = at[3 * a + 2] - at[3 * b + 2];
    return costs[Math.min(Q, (((x * x + y * y + z * z) / 4) * Q + 0.5) | 0)];
  };
  for (let m = 0; m < trades; m++) {
    const heat = warm * (cool / warm) ** (m / trades);
    const i = (random() * n) | 0,
      mine = next[i];
    if (!mine.length) continue;
    const beside = near[spot[mine[(random() * mine.length) | 0]]];
    const to = beside[(random() * AROUND) | 0],
      j = who[to],
      from = spot[i];
    if (j === i || Math.abs(wide[i] - wide[j]) > 0.4) continue;
    let more = 0;
    for (const q of mine) if (q !== j) more += between(to, spot[q]) - between(from, spot[q]);
    for (const q of next[j]) if (q !== i) more += between(from, spot[q]) - between(to, spot[q]);
    if (more <= 0 || random() < Math.exp(-more / heat)) {
      spot[i] = to;
      spot[j] = from;
      who[to] = i;
      who[from] = j;
    }
  }
  return Float64Array.from({ length: 3 * n }, (_, k) => at[3 * spot[(k / 3) | 0] + (k % 3)]);
}

function tangle(nodes, places) {
  const ids = [...nodes.keys()].sort();
  const index = new Map(ids.map((id, i) => [id, i]));
  const at = flat(ids, places);
  const ends = ids.flatMap((id, i) =>
    [...nodes.get(id).edges.keys()]
      .map((k) => index.get(k))
      .filter((j) => i < j)
      .sort((a, b) => a - b)
      .map((j) => [i, j]),
  );
  const A = Uint32Array.from(ends, ([a]) => 3 * a),
    B = Uint32Array.from(ends, ([, b]) => 3 * b);
  // The middle of each line, how far it reaches from there, and the plane it lies in.
  const mid = new Float64Array(3 * ends.length),
    reach = new Float64Array(ends.length),
    plane = new Float64Array(3 * ends.length);
  function draw(e) {
    const a = A[e],
      b = B[e],
      m = 3 * e;
    const x = at[a] + at[b],
      y = at[a + 1] + at[b + 1],
      z = at[a + 2] + at[b + 2];
    const d = Math.sqrt(x * x + y * y + z * z) || 1;
    mid[m] = x / d;
    mid[m + 1] = y / d;
    mid[m + 2] = z / d;
    reach[e] = Math.sqrt(
      (at[a] - x / d) ** 2 + (at[a + 1] - y / d) ** 2 + (at[a + 2] - z / d) ** 2,
    );
    plane[m] = at[a + 1] * at[b + 2] - at[a + 2] * at[b + 1];
    plane[m + 1] = at[a + 2] * at[b] - at[a] * at[b + 2];
    plane[m + 2] = at[a] * at[b + 1] - at[a + 1] * at[b];
  }
  for (let e = 0; e < ends.length; e++) draw(e);
  const side = (e, p) =>
    plane[3 * e] * at[p] + plane[3 * e + 1] * at[p + 1] + plane[3 * e + 2] * at[p + 2];
  // Two lines cross when each has its ends on either side of the other. Lines that share an
  // idea only meet there.
  function cross(e, f) {
    const x = mid[3 * e] - mid[3 * f],
      y = mid[3 * e + 1] - mid[3 * f + 1],
      z = mid[3 * e + 2] - mid[3 * f + 2],
      both = reach[e] + reach[f];
    if (x * x + y * y + z * z >= both * both) return false;
    const a = A[e],
      b = B[e],
      c = A[f],
      d = B[f];
    if (a === c || a === d || b === c || b === d) return false;
    return side(e, c) * side(e, d) < 0 && side(f, a) * side(f, b) < 0;
  }
  const angle = (e) => {
    const a = A[e],
      b = B[e];
    const chord = Math.hypot(at[a] - at[b], at[a + 1] - at[b + 1], at[a + 2] - at[b + 2]);
    return 2 * Math.asin(Math.min(1, chord / 2));
  };
  return { ids, at, A, B, mid, reach, draw, cross, angle, count: ends.length };
}

// How many times the lines cross, counted along the ground.
export function crossings(nodes, places) {
  const { cross, count } = tangle(nodes, places);
  let total = 0;
  for (let e = 0; e < count; e++) for (let f = e + 1; f < count; f++) total += cross(e, f);
  return total;
}

// Each idea in turn tries spots up to `widest` away, then closer ones in every pass.
function nudge(nodes, places, widest) {
  const { ids, at, A, B, mid, reach, draw, cross, angle, count } = tangle(nodes, places);
  const n = ids.length;
  const own = ids.map(() => []);
  for (let e = 0; e < count; e++) {
    own[A[e] / 3].push(e);
    own[B[e] / 3].push(e);
  }
  const room = rooms(nodes);
  const wide = ids.map((id) => room.get(id));
  const gap = Math.sqrt((4 * Math.PI) / wide.reduce((sum, w) => sum + w * w, 0));
  const random = dice(73);

  // Stops as soon as the score passes `limit`, since that spot is no use.
  function score(i, near, beside, limit) {
    const p = 3 * i;
    let sum = 0;
    for (const q of beside) {
      const x = at[p] - at[q],
        y = at[p + 1] - at[q + 1],
        z = at[p + 2] - at[q + 2],
        d = x * x + y * y + z * z,
        clear = (ROOMY * gap * (wide[i] + wide[q / 3])) / 2;
      if (d < clear * clear) sum += CROWD * (1 - Math.sqrt(d) / clear) ** 2;
    }
    for (const e of own[i]) sum += LENGTH * cost(angle(e) / gap);
    for (const e of own[i]) for (const f of near) if (sum < limit && cross(e, f)) sum++;
    return sum;
  }

  for (let pass = 0; pass < PASSES; pass++) {
    const far = widest * (0.02 / widest) ** (pass / (PASSES - 1));
    for (let i = 0; i < n; i++) {
      if (!own[i].length) continue;
      const p = 3 * i;
      const linked = own[i].map((e) => (A[e] === p ? B[e] : A[e]));
      // Everything it could try lies within `round` of the middle of its neighborhood, so
      // only the lines and ideas that come that close can matter.
      let x = at[p],
        y = at[p + 1],
        z = at[p + 2];
      for (const q of linked) {
        x += at[q];
        y += at[q + 1];
        z += at[q + 2];
      }
      const size = Math.sqrt(x * x + y * y + z * z) || 1;
      const off = (list, q) =>
        Math.sqrt(
          (list[q] - x / size) ** 2 + (list[q + 1] - y / size) ** 2 + (list[q + 2] - z / size) ** 2,
        );
      const round = Math.max(off(at, p), ...linked.map((q) => off(at, q))) + far;
      const near = [],
        beside = [];
      for (let f = 0; f < count; f++) if (off(mid, 3 * f) < round + reach[f]) near.push(f);
      for (let q = 0; q < 3 * n; q += 3)
        if (q !== p && off(at, q) < round + ROOMY * gap) beside.push(q);

      const move = (spot) => {
        at.set(spot, p);
        for (const e of own[i]) draw(e);
      };
      const home = [at[p], at[p + 1], at[p + 2]];
      let best = home,
        least = score(i, near, beside, Infinity);
      for (let k = 0; k < TRIES; k++) {
        // Around where it is, around one idea it links to, or amid all of them.
        const from =
          k % 3 === 0
            ? home
            : k % 3 === 1
              ? at.subarray(linked[Math.floor(random() * linked.length)])
              : [0, 1, 2].map((a) => linked.reduce((sum, q) => sum + at[q + a], 0));
        const scale = Math.hypot(from[0], from[1], from[2]) || 1;
        const step = [random() - 0.5, random() - 0.5, random() - 0.5];
        const push = (far * Math.sqrt(random())) / (Math.hypot(...step) || 1);
        const spot = step.map((v, a) => from[a] / scale + v * push);
        const d = Math.hypot(...spot) || 1;
        move(spot.map((v) => v / d));
        const now = score(i, near, beside, least);
        if (now < least) [best, least] = [[at[p], at[p + 1], at[p + 2]], now];
      }
      move(best);
    }
  }
  return spots(ids, at);
}

// The whole map, from nothing but the record.
export function untangle(nodes, { trades = TRADES } = {}) {
  const all = lists(nodes);
  let at = gather(all, flat(all.ids, arrange(nodes)));
  for (let turn = 0; turn < TURNS; turn++) {
    at = trade(all, at, { trades, warm: turn ? 0.5 : 3 });
    at = flat(all.ids, nudge(nodes, spots(all.ids, at), turn ? 0.06 : 0.12));
  }
  return spots(all.ids, at);
}
