// Fewer lines crossing. Every idea has one score: how many other lines its own lines cross,
// plus how long they are, plus how much it crowds its neighbors. Each idea in turn tries a
// few spots nearby and moves only if its score drops, so no line is dropped to get there.
// It takes a few seconds, so only scripts/arrange-record.mjs runs it, never a visitor.
import { rooms } from './globe.js';

const PASSES = 8; // how often every idea gets its turn
const TRIES = 16; // how many spots it tries each time
const [FAR, NEAR] = [0.2, 0.03]; // how far off those spots are, in the first pass and the last
// A line this long, in radians, costs as much as LENGTH crossings. Twice as long costs four times.
const SPAN = 0.24;
const LENGTH = 4;
// Two ideas in one spot cost as much as CROWD crossings, and nothing once they are far enough
// apart: ROOMY times the ground they own.
const CROWD = 10;
const ROOMY = 1.5;

function tangle(nodes, places) {
  const ids = [...nodes.keys()].sort();
  const index = new Map(ids.map((id, i) => [id, i]));
  const at = Float64Array.from(ids.flatMap((id) => ['x', 'y', 'z'].map((k) => places.get(id)[k])));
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

export function untangle(nodes, places) {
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
  let seed = 73;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;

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
    for (const e of own[i]) sum += LENGTH * (angle(e) / SPAN) ** 2;
    for (const e of own[i]) for (const f of near) if (sum < limit && cross(e, f)) sum++;
    return sum;
  }

  for (let pass = 0; pass < PASSES; pass++) {
    const far = FAR * (NEAR / FAR) ** (pass / (PASSES - 1));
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
  return new Map(ids.map((id, i) => [id, { x: at[3 * i], y: at[3 * i + 1], z: at[3 * i + 2] }]));
}
