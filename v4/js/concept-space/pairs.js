// Which pairs of ideas the path game asks about, and when each one comes back.
// Everything here is plain data in, plain data out; game.js draws it.
import { newLinks, lookalikes } from '../../content/concept-game.js';

export const ROUND = 5;
const DAY = 864e5;
const REACH = 4;
const forward = new Set(['prerequisite', 'application', 'used_in_proof', 'implies']);
export const pairKey = (a, b) => [a, b].sort().join('|');

// The way a link runs from a to b: 1 when a leads to b, -1 when b leads to a and 0 for
// links with no direction, such as two ideas that share a structure.
function heading(nodes, a, b) {
  const ways = nodes
    .get(a)
    .edges.get(b)
    .map((e) => (forward.has(e.type) ? (e.source === a ? 1 : -1) : 0));
  return ways.includes(1) ? 1 : ways.includes(-1) ? -1 : 0;
}
function distances(nodes, start, reach) {
  const seen = new Map([[start, 0]]);
  for (const [id, d] of seen) {
    if (d === reach) break;
    for (const next of nodes.get(id).edges.keys()) if (!seen.has(next)) seen.set(next, d + 1);
  }
  return seen;
}
export function near(nodes, a, b, reach = REACH) {
  return distances(nodes, a, reach).has(b);
}

// Almost any two linked concepts have some path, so a path alone proves little. A pair
// counts as a real connection when one of its shortest paths keeps one direction the
// whole way, so the first idea leads to the last, and the two are different subjects.
export function pathsFrom(nodes, start) {
  const far = distances(nodes, start, REACH);
  const found = [];
  for (const way of [1, -1]) {
    let layer = new Map([[start, { steps: 0, path: [start] }]]);
    for (let length = 1; length <= REACH; length++) {
      const next = new Map();
      for (const [id, { steps, path }] of layer)
        for (const to of nodes.get(id).edges.keys()) {
          const turn = far.get(to) === length ? heading(nodes, id, to) * way : -1;
          if (turn < 0 || steps + turn <= (next.get(to)?.steps ?? -1)) continue;
          next.set(to, { steps: steps + turn, path: [...path, to] });
        }
      layer = next;
      for (const [to, { steps, path }] of layer)
        if (length > 1 && steps && nodes.get(to).domain !== nodes.get(start).domain)
          found.push(way > 0 ? path : path.toReversed());
    }
  }
  return found;
}

// The next steps offered on the way to an idea: at most five. One is always on a shortest
// way there and the rest are the nearest misses, so a hub with a dozen links stays readable.
export function waysOn(nodes, at, goal, from) {
  const left = distances(nodes, goal, Infinity);
  return [...nodes.get(at).edges.keys()]
    .filter((id) => id !== from)
    .sort((a, b) => left.get(a) - left.get(b) || a.localeCompare(b))
    .slice(0, 5)
    .sort((a, b) => nodes.get(a).name.localeCompare(nodes.get(b).name));
}

// Years since a concept last came up in a course or dated work.
export function yearsSince(n, now) {
  const dates = [...n.entries, ...n.offerings].map(({ when }) => {
    const [year, part = '06'] = when.split('-');
    const month = { Winter: 2, Spring: 5, Summer: 8, Autumn: 11 }[part] ?? Number(part);
    return Date.UTC(year, month - 1, 15);
  });
  return dates.length ? Math.max(0, now - Math.max(...dates)) / (365 * DAY) : 1;
}

// What you remember stays away longer each time. What you forgot, or had to look up, is
// back the next day. A pair you've just answered never repeats within the day.
export function remember(past, ok, now) {
  const streak = ok ? (past?.[0] ?? 0) + 1 : 0;
  return [streak, now + (streak ? 6 * 3 ** (streak - 1) : 0.8) * DAY];
}

export function makeRound(nodes, memory, now, random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const used = new Set();
  const free = (a, b) => !used.has(a) && !used.has(b);
  const resting = (a, b) => (memory[pairKey(a, b)]?.[1] ?? 0) > now;
  const linked = [...nodes.values()].filter((n) => n.edges.size);
  // Older ideas come up more often: four years ago is sixteen times likelier than one.
  const weights = linked.map((n) => Math.max(0.15, yearsSince(n, now) ** 2));
  const total = weights.reduce((a, b) => a + b, 0);
  function concept() {
    let x = random() * total;
    return linked[weights.findIndex((w) => (x -= w) <= 0)] ?? linked.at(-1);
  }
  const extra = (kind, list) =>
    list
      .map(([a, b, why]) => ({ kind, a: 'concept:' + a, b: 'concept:' + b, why }))
      .filter(({ a, b }) => nodes.has(a) && nodes.has(b) && !near(nodes, a, b));
  const written = { new: extra('new', newLinks), not: extra('not', lookalikes) };

  const make = {
    link() {
      const a = concept().id;
      const b = pick([...nodes.get(a).edges.keys()]);
      return { kind: 'link', a, b, best: [a, b] };
    },
    path() {
      const start = concept().id;
      const x = random();
      const length = x < 0.5 ? 2 : x < 0.85 ? 3 : 4;
      const paths = pathsFrom(nodes, start);
      const right = paths.filter((p) => p.length === length + 1);
      const best = pick(right.length ? right : paths);
      return best && { kind: 'path', a: best[0], b: best.at(-1), best };
    },
    new: () => pick(written.new),
    not: () => pick(written.not),
  };
  // Pairs due again, longest overdue first. A pair whose links have changed is left out.
  const due = Object.entries(memory)
    .filter(([, [, back]]) => back <= now)
    .sort((x, y) => x[1][1] - y[1][1])
    .map(([key]) => {
      const [a, b] = key.split('|');
      if (!nodes.has(a) || !nodes.has(b)) return null;
      if (nodes.get(a).edges.has(b)) return { kind: 'link', a, b, best: [a, b] };
      const best = pathsFrom(nodes, a).find((p) => p.includes(b));
      if (best) return { kind: 'path', a: best[0], b: best.at(-1), best };
      return [...written.new, ...written.not].find((p) => pairKey(p.a, p.b) === key) ?? null;
    })
    .filter(Boolean);

  const kinds = ['link', 'path', pick(['link', 'path'])];
  while (kinds.length < ROUND) kinds.push(random() < 0.6 ? 'not' : 'new');
  let back = 2;
  const round = shuffle(kinds).map((kind) => {
    const again = back && due.find((p) => p.kind === kind && free(p.a, p.b));
    if (again) back--;
    let pair = again;
    for (let tries = 0; !pair && tries < 80; tries++) {
      const next = make[tries < 60 ? kind : 'link']();
      if (next && free(next.a, next.b) && (tries > 50 || !resting(next.a, next.b))) pair = next;
    }
    if (!pair) return null;
    used.add(pair.a).add(pair.b);
    // Swap the order now and then, so the first name isn't always the simpler idea.
    if (pair.best && random() < 0.5)
      return { ...pair, a: pair.b, b: pair.a, best: pair.best.toReversed() };
    return pair;
  });
  return round.filter(Boolean);
}
