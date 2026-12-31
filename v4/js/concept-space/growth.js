// Replay the record in the order it happened: when each concept first shows up, and
// which earlier concept its line grows from. Everything here is a function of time in
// seconds, so the slider can run it forwards or backwards.
const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'];

// A quarter as a sortable number. Exact dates fall in the quarter they belong to on
// Stanford's calendar. A year alone can't be placed, so it gives null.
export function quarterOf(when) {
  const named = when.match(/^(\d{4})-(Winter|Spring|Summer|Autumn)$/);
  if (named) return 4 * Number(named[1]) + SEASONS.indexOf(named[2]);
  const day = when.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  if (!day) return null;
  const md = Number(day[2] + day[3]);
  return 4 * Number(day[1]) + (md < 325 ? 0 : md < 615 ? 1 : md < 920 ? 2 : 3);
}
export const quarterName = (q) => SEASONS[q % 4] + ' ' + Math.floor(q / 4);

// The first quarter with a course or a dated piece of work that covers the concept.
export function firstSeen(n) {
  const seen = [...n.offerings, ...n.entries].map((x) => quarterOf(x.when)).filter(Boolean);
  return seen.length ? Math.min(...seen) : null;
}

// One link per quarter gets named on screen: [the new concept, the one it grew from].
// A pair that leaves the record is replaced by the best-connected one that quarter has.
const NAMED = [
  ['simultaneity', 'special_relativity'],
  ['stokes_theorem', 'line_integral'],
  ['electric_field', 'gradient'],
  ['pca', 'eigenvalue'],
  ['heat_equation', 'fourier_series'],
  ['hydrogen_atom', 'separation_of_variables'],
  ['hadamard_gate', 'linear_map'],
  ['chaotic_dynamics', 'initial_value'],
  ['self_attention', 'matrix_product'],
  ['backpropagation', 'gradient'],
  ['lorentz_group', 'matrix_product'],
].map((pair) => pair.map((k) => 'concept:' + k));

// How the later concept (first) relates to the earlier one (second).
export function verb(e, later) {
  const forward = e.target === later;
  return (
    {
      prerequisite: forward && 'builds on',
      application: forward && 'uses',
      used_in_proof: forward && 'is proved with',
      generalizes: forward ? 'is a case of' : 'generalizes',
    }[e.type] || 'is linked to'
  );
}

const BEAT = 2.7,
  SHORT = 1.7,
  LAST = 5.2,
  TRACE = 7,
  SETTLE = 2.6;
export const edgeKey = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
// A fixed, even shuffle, so arrivals don't sweep through the alphabet.
const shuffle = (id) => {
  let h = 7;
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return (Math.imul(h, 2654435761) >>> 0) / 4294967296;
};

// `brief` squeezes the whole story into that many seconds, for the opening.
export function planGrowth(nodes, brief = 0) {
  const seen = new Map();
  for (const [id, n] of nodes) seen.set(id, firstSeen(n));
  const quarters = [...new Set(seen.values())].filter(Boolean).sort((a, b) => a - b);
  if (!quarters.length) return null;
  // Undated concepts have no place in the story. They join at the very end.
  for (const [id, q] of seen) if (!q) seen.set(id, quarters.at(-1));
  const born = new Map(),
    joined = new Map(),
    beats = [];
  let clock = 0.3;
  for (const [i, q] of quarters.entries()) {
    const ids = [...nodes.keys()].filter((id) => seen.get(id) === q);
    const length = i === quarters.length - 1 ? LAST : ids.length < 5 ? SHORT : BEAT;
    const beat = { q, name: quarterName(q), start: clock, length, ids, pair: null };
    beat.pair = namedPair(nodes, seen, q, ids);
    // A course recorded from its own files holds many more points than one known from the
    // catalog, for the same amount of study. Those with no work yet arrive as fine dust.
    beat.fine = new Set(
      ids.filter((id) => {
        const n = nodes.get(id);
        const first = n.offerings.filter((o) => quarterOf(o.when) === q);
        return (
          !n.entries.length &&
          !beat.pair?.includes(id) &&
          first.length &&
          first.every((o) => ['atlas', 'materials'].includes(o.source))
        );
      }),
    );
    arrive(nodes, seen, beat, born);
    beats.push(beat);
    clock += length;
  }
  // Links appear with the later of their two concepts, or just after it when that
  // concept already grew from another one.
  for (const [id, n] of nodes)
    for (const other of n.edges.keys()) {
      if (id > other) continue;
      const a = born.get(id),
        b = born.get(other);
      const [from, to] = b.at > a.at || b.from === id ? [id, other] : [other, id];
      const late = born.get(to);
      const parent = late.from === from;
      const start = parent ? late.at - late.travel : late.at + 0.15;
      joined.set(edgeKey(id, other), {
        from,
        to,
        start,
        end: parent ? late.at : start + 0.55,
        old: seen.get(from) < seen.get(to),
      });
    }
  if (brief) {
    const k = brief / clock;
    for (const b of born.values()) for (const key of ['at', 'travel']) b[key] *= k;
    for (const j of joined.values()) for (const key of ['start', 'end']) j[key] *= k;
    for (const b of beats) for (const key of ['start', 'length']) b[key] *= k;
    return { beats, born, joined, trace: null, settle: brief, total: brief + SETTLE, seen, brief };
  }
  const trace = longestReach(nodes, seen, beats.at(-1).ids);
  let settle = clock;
  if (trace) {
    trace.start = clock;
    trace.name = quarterName(seen.get(trace.oldest));
    settle += TRACE;
  }
  return { beats, born, joined, trace, settle, total: settle + SETTLE, seen };
}

function namedPair(nodes, seen, q, ids) {
  const chosen = NAMED.find(
    ([later, earlier]) =>
      seen.get(later) === q && seen.get(earlier) <= q && nodes.get(later).edges.has(earlier),
  );
  if (chosen) return chosen;
  let best = null,
    most = 0;
  for (const id of ids)
    for (const [other, es] of nodes.get(id).edges) {
      if (seen.get(other) >= q || es[0].type !== 'prerequisite' || es[0].target !== id) continue;
      const size = nodes.get(id).edges.size + nodes.get(other).edges.size;
      if (size > most) [best, most] = [[id, other], size];
    }
  return best;
}

// Order one quarter's arrivals. Concepts linked to something already lit come first,
// each growing out of that link, then their own neighbors, and so on outwards.
function arrive(nodes, seen, beat, born) {
  const { ids, q, start, length, pair } = beat;
  const fresh = new Set(ids);
  const from = new Map(),
    depth = new Map();
  const strength = (id) => nodes.get(id).edges.size + 3 * nodes.get(id).entries.length;
  let wave = [];
  const add = (id, parent, d) => {
    if (depth.has(id)) return;
    from.set(id, parent);
    depth.set(id, d);
    wave.push(id);
  };
  if (pair) {
    if (fresh.has(pair[1])) add(pair[1], null, 0);
    add(pair[0], pair[1], fresh.has(pair[1]) ? 1 : 0);
  }
  for (const id of ids) {
    const older = [...nodes.get(id).edges.keys()].filter((k) => seen.get(k) < q);
    older.sort((a, b) => strength(b) - strength(a) || a.localeCompare(b));
    if (older.length) add(id, older[0], 0);
  }
  const spread = () => {
    while (wave.length) {
      const now = wave;
      wave = [];
      for (const id of now)
        for (const k of [...nodes.get(id).edges.keys()].sort())
          if (fresh.has(k)) add(k, id, depth.get(id) + 1);
    }
  };
  spread();
  // Groups with no earlier neighbor start from their best-connected concept.
  for (const id of [...ids].sort((a, b) => strength(b) - strength(a) || a.localeCompare(b)))
    if (!depth.has(id)) {
      add(id, null, 0);
      spread();
    }
  const deepest = Math.max(1, ...depth.values());
  const last = length * 0.72;
  const travel = Math.min(0.55, (last - 0.35) / (deepest + 1));
  const order = [...ids].sort(
    (a, b) =>
      beat.fine.has(a) - beat.fine.has(b) || depth.get(a) - depth.get(b) || shuffle(a) - shuffle(b),
  );
  order.sort((a, b) => depth.get(a) - depth.get(b));
  for (const [i, id] of order.entries()) {
    const parent = from.get(id);
    const spreadAt = start + 0.35 + (last - 0.35) * ((i + shuffle(id)) / (order.length + 1));
    const earliest = fresh.has(parent) ? born.get(parent).at + travel : start + travel;
    born.set(id, { at: Math.max(spreadAt, earliest), from: parent, travel });
  }
  if (pair) {
    // The named link draws first and slowly enough to follow.
    const inside = fresh.has(pair[1]);
    if (inside) born.set(pair[1], { ...born.get(pair[1]), at: start + 0.25 });
    born.set(pair[0], { at: start + 1.15, from: pair[1], travel: inside ? 0.85 : 0.9 });
    for (const id of order)
      // Whatever grows out of the pair waits for it, and so on down the line.
      if (!pair.includes(id) && fresh.has(from.get(id))) {
        const b = born.get(id);
        b.at = Math.max(b.at, born.get(from.get(id)).at + travel);
      }
  }
}

// The concept from the last quarter whose prerequisites reach back through the most
// quarters, with the shortest trail when several tie.
export function longestReach(nodes, seen, ids) {
  let best = null;
  for (const id of ids) {
    const depth = new Map([[id, 0]]),
      links = [];
    for (const [k, d] of depth)
      for (const [other, es] of nodes.get(k).edges)
        if (
          seen.get(other) <= seen.get(k) &&
          es.some((e) => e.type === 'prerequisite' && e.target === k)
        ) {
          links.push([k, other, d]);
          if (!depth.has(other)) depth.set(other, d + 1);
        }
    const spans = new Set([...depth.keys()].map((k) => seen.get(k))).size;
    if (spans < 3) continue;
    if (!best || spans > best.spans || (spans === best.spans && depth.size < best.depth.size)) {
      const oldest = [...depth.keys()].reduce((a, b) => (seen.get(b) < seen.get(a) ? b : a));
      // The first concept the trail meets in each earlier quarter.
      const stops = [];
      const quarters = new Set([seen.get(id)]);
      for (const k of depth.keys())
        if (!quarters.has(seen.get(k))) {
          quarters.add(seen.get(k));
          stops.push(k);
        }
      best = { id, depth, links, spans, oldest, stops };
    }
  }
  return best;
}

const clamp = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => {
  const k = clamp(x);
  return k * k * (3 - 2 * k);
};

export function beatAt(plan, t) {
  let i = plan.beats.length - 1;
  while (i > 0 && t < plan.beats[i].start) i--;
  return i;
}

// Glide the camera so each named link comes round to the front in its own quarter, and
// finish on the view the page opens with.
export function flight(plan, globe) {
  const middle = (ids) => {
    const sum = { x: 0, y: 0, z: 0 };
    for (const id of ids) for (const k of ['x', 'y', 'z']) sum[k] += globe.get(id)[k];
    return [Math.atan2(-sum.x, sum.z), Math.atan2(sum.y, Math.hypot(sum.x, sum.z))];
  };
  const keys = [];
  const add = (t, [yaw, pitch], give = 0) => {
    // Turn the short way round.
    const last = keys.at(-1);
    if (last) yaw += 2 * Math.PI * Math.round((last.yaw - yaw) / (2 * Math.PI));
    pitch = Math.max(-0.95, Math.min(0.95, pitch));
    keys.push({ t, yaw, pitch, aim: { yaw, pitch }, give });
  };
  for (const b of plan.beats) {
    const at = middle(b.pair || b.ids);
    if (!keys.length) add(0, [at[0] - 0.4, at[1]]);
    add(b.start + b.length * 0.5, at, 0.6);
  }
  if (plan.trace) {
    const at = middle(plan.trace.depth.keys());
    add(plan.trace.start + 1.4, at);
    add(plan.settle - 0.4, [at[0] + 0.12, at[1]]);
  }
  add(plan.total, [0, 0]);
  // A link only has to be in view, not dead center. Use that slack to even out the turns.
  for (let pass = 0; pass < 30; pass++)
    for (let i = 1; i < keys.length - 1; i++) {
      const k = keys[i];
      const share = (k.t - keys[i - 1].t) / (keys[i + 1].t - keys[i - 1].t);
      for (const way of ['yaw', 'pitch']) {
        const even = keys[i - 1][way] + (keys[i + 1][way] - keys[i - 1][way]) * share;
        const give = way === 'yaw' ? k.give : k.give / 2;
        k[way] = Math.max(k.aim[way] - give, Math.min(k.aim[way] + give, even));
      }
    }
  const slope = keys.map((k, i) => {
    const a = keys[i - 1],
      b = keys[i + 1];
    if (!a || !b) return { yaw: 0, pitch: 0 };
    return {
      yaw: (b.yaw - a.yaw) / (b.t - a.t),
      pitch: (b.pitch - a.pitch) / (b.t - a.t),
    };
  });
  return (t) => {
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i],
      b = keys[i + 1],
      h = b.t - a.t,
      s = clamp((t - a.t) / h);
    const ease = (k) =>
      a[k] * (1 + 2 * s) * (1 - s) ** 2 +
      slope[i][k] * h * s * (1 - s) ** 2 +
      b[k] * s * s * (3 - 2 * s) +
      slope[i + 1][k] * h * s * s * (s - 1);
    return [ease('yaw'), ease('pitch')];
  };
}

// The first part of a line of points, up to the given share of its length.
export function partial(path, share) {
  if (share >= 1) return path;
  const lengths = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y));
  let left = share * lengths.reduce((a, b) => a + b, 0);
  const out = [path[0]];
  for (const [i, d] of lengths.entries()) {
    if (left <= d) {
      const k = d ? left / d : 0;
      out.push({
        x: path[i].x + (path[i + 1].x - path[i].x) * k,
        y: path[i].y + (path[i + 1].y - path[i].y) * k,
      });
      return out;
    }
    left -= d;
    out.push(path[i + 1]);
  }
  return out;
}

// A soft light around a point.
export function glow(ctx, x, y, r, color, alpha) {
  if (alpha <= 0.01 || r <= 0) return;
  // The same color at falling opacity. Fading to plain transparent would pass through gray.
  const at = (k) =>
    color.startsWith('#')
      ? color +
        Math.round(255 * k)
          .toString(16)
          .padStart(2, '0')
      : color.replace(')', ' / ' + k + ')');
  // It falls off faster than a straight line, which reads as light instead of a disk.
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  for (const [stop, k] of [
    [0, 1],
    [0.2, 0.56],
    [0.4, 0.26],
    [0.6, 0.09],
    [0.8, 0.02],
    [1, 0],
  ])
    g.addColorStop(stop, at(k));
  ctx.fillStyle = g;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
}
