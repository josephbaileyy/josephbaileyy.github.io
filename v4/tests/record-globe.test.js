import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { indexRecord } from '../js/concept-space/record.js';
import {
  ROOM,
  connectionAt,
  homeCamera,
  hush,
  ranks,
  shown,
} from '../js/concept-space/constellation.js';
import {
  surface,
  turn,
  disk,
  hemisphere,
  dragGlobe,
  bow,
  face,
  towards,
  unpack,
  arrange,
} from '../js/concept-space/globe.js';

import { crossings, untangle } from '../js/concept-space/untangle.js';
import { SUBJECTS, subjectOf } from '../js/concept-space/subjects.js';

const data = JSON.parse(readFileSync('v4/public/learning/data/record.public.json'));
const { nodes, offerings } = indexRecord(data);
const color = (n) => SUBJECTS[subjectOf(n)].color;
const globe = surface(nodes, color);
const circle = disk(1220, 690, homeCamera());

it('separates graph positions on a stable sphere, independent of input order', () => {
  expect(surface(new Map([...nodes].reverse()), color)).toEqual(globe);
  for (const [id, p] of globe) {
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 10);
    expect(p.color).toBe(color(nodes.get(id)));
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const points = [...globe.values()];
  const mean = (a) => a.reduce((s, n) => s + n, 0) / a.length;
  expect(mean(data.links.map((l) => dist(globe.get(l.source), globe.get(l.target))))).toBeLessThan(
    mean(points.map((p, i) => dist(p, points[(i + 65) % points.length]))),
  );
});
it('never strands a link across the globe', () => {
  const angle = (a, b) => Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const spans = data.links
    .map((l) => angle(globe.get(l.source), globe.get(l.target)))
    .sort((a, b) => a - b);
  expect(spans[Math.floor(spans.length * 0.9)]).toBeLessThan(0.4);
  expect(spans.at(-1)).toBeLessThan(0.9);
});
it('hides the reverse hemisphere and lets every point rotate to the front', () => {
  const front = hemisphere(globe, circle);
  const back = hemisphere(turn(globe, Math.PI, 0), circle);
  expect(front.length + back.length).toBe(globe.size);
  for (const p of front) {
    expect(p.z).toBeGreaterThanOrEqual(0);
    expect(Math.hypot(p.x - circle.x, p.y - circle.y)).toBeLessThanOrEqual(circle.r);
  }
  for (const id of globe.keys()) expect(face(globe, id).get(id).z).toBeCloseTo(1);
});
it('turns only for concepts out of view, and brings those to the front', () => {
  const shown = (points, ids) => [...ids].filter((id) => points.get(id).z >= 0.25).length;
  for (const [id, p] of globe) {
    const angles = towards(globe, [id]);
    if (p.z >= 0.25) expect(angles).toBeNull();
    else expect(turn(globe, ...angles).get(id).z).toBeCloseTo(1);
  }
  for (const { members } of offerings.values()) {
    const angles = towards(globe, members);
    if (angles)
      expect(shown(turn(globe, ...angles), members)).toBeGreaterThan(shown(globe, members));
    expect(shown(angles ? turn(globe, ...angles) : globe, members)).toBeGreaterThan(0);
  }
  expect(towards(globe, [])).toBeNull();
});
it('projects onto a solid sphere and keeps the grabbed point under the cursor', () => {
  const c = { x: 330, y: 290, r: 240 };
  const from = { x: 474, y: 290 },
    to = { x: 308, y: 482 };
  const sphere = new Map([
    ['p', { x: 0.6, y: 0, z: 0.8 }],
    ['q', { x: 0, y: 1, z: 0 }],
  ]);
  expect(hemisphere(sphere, c).find((p) => p.id === 'p').x).toBe(from.x);
  const moved = dragGlobe(sphere, c, from, to);
  const p = hemisphere(moved, c).find((p) => p.id === 'p');
  expect(p.x).toBeCloseTo(to.x, 9);
  expect(p.y).toBeCloseTo(to.y, 9);
  const q = moved.get('q'),
    v = moved.get('p');
  expect(q.x * v.x + q.y * v.y + q.z * v.z).toBeCloseTo(0, 10);
});
it('draws and hits the surface arc instead of a chord', () => {
  const a = { id: 'a', u: { x: -0.8, y: 0.6, z: 0 } },
    b = { id: 'b', u: { x: 0.8, y: 0.6, z: 0 } };
  const path = bow(a, b, { x: 100, y: 100, r: 100 });
  expect(path.length).toBeGreaterThan(2);
  for (const p of path) expect(Math.hypot(p.x - 100, p.y - 100)).toBeCloseTo(100);
  const segments = path.slice(1).map((p, i) => [path[i], p, a.id, b.id]);
  expect(connectionAt(segments, 100, 200)).toEqual(['a', 'b']);
  // A raised link clears the outline in between and still lands on both ends.
  const high = bow(a, b, { x: 100, y: 100, r: 100 }, 0.2);
  const out = high.map((p) => Math.hypot(p.x - 100, p.y - 100));
  expect(out[0]).toBeCloseTo(100);
  expect(out.at(-1)).toBeCloseTo(100);
  expect(Math.max(...out)).toBeGreaterThan(120);
  expect(connectionAt(segments, 100, 160)).toBeNull();
});
it('hits the closest drawn segment only within its endpoints', () => {
  const a = { id: 'a', x: 20, y: 50 },
    b = { id: 'b', x: 80, y: 50 },
    c = { id: 'c', x: 20, y: 55 },
    d = { id: 'd', x: 80, y: 55 };
  const lines = [
    [a, b],
    [c, d],
  ];
  expect(connectionAt(lines, 49, 53)).toEqual(['c', 'd']);
  expect(connectionAt(lines, 37, 51)).toEqual(['a', 'b']);
  expect(connectionAt(lines, 90, 50)).toBeNull();
  expect(connectionAt(lines, 50, 35)).toBeNull();
});
it('sees the globe through a lens without moving its outline, and still drags exactly', () => {
  const c = { x: 330, y: 290, r: 240, eye: 3 };
  const front = hemisphere(globe, c);
  for (const p of front) expect(Math.hypot(p.x - c.x, p.y - c.y)).toBeLessThanOrEqual(c.r + 1e-9);
  const from = front.at(-1),
    to = { x: from.x - 90, y: from.y + 60 };
  const p = hemisphere(dragGlobe(globe, c, from, to), c).find((q) => q.id === from.id);
  expect(p.x).toBeCloseTo(to.x, 6);
  expect(p.y).toBeCloseTo(to.y, 6);
});
it('lists a subject for every label in the record', () => {
  const listed = new Set(SUBJECTS.flatMap((s) => s.of.split(' ')));
  for (const n of nodes.values()) expect(listed.has(n.domain.toLowerCase())).toBe(true);
});

const sent = JSON.parse(readFileSync('v4/public/learning/data/places.json'));
const given = (list) => {
  const { nodes: again } = indexRecord(data);
  unpack(again, list);
  return arrange(again);
};
it('is sent places that fit the record, and works them out when they do not', () => {
  // Working them out again takes a minute, so what makes a good map is checked below instead.
  // Out of date? Run node scripts/arrange-record.mjs.
  expect(sent).toHaveLength(3 * nodes.size);
  expect(given(sent.slice(3))).toEqual(arrange(nodes));
});
it('puts linked ideas side by side without stranding a link', () => {
  const places = given(sent);
  const angle = (a, b) => Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const linked = [...nodes].filter(([, n]) => n.edges.size);
  const beside = linked.filter(([id, n]) => {
    let [best, near] = [Infinity, null];
    for (const [k, p] of places) {
      const d = k === id ? Infinity : angle(places.get(id), p);
      if (d < best) [best, near] = [d, k];
    }
    return n.edges.has(near);
  });
  expect(beside.length / linked.length).toBeGreaterThan(0.6);
  expect(crossings(nodes, places)).toBeLessThan(0.45 * crossings(nodes, arrange(nodes)));
  const spans = data.links
    .map(({ source, target }) => angle(places.get(source), places.get(target)))
    .sort((a, b) => a - b);
  expect(spans[Math.floor(spans.length * 0.9)]).toBeLessThan(0.4);
  expect(spans.at(-1)).toBeLessThan(1);
});
it('works the places out the same way every time, links pulling ideas together', () => {
  // Two rings of ideas with one link between them.
  const ids = Array.from({ length: 24 }, (_, i) => 'n' + i);
  const pairs = ids
    .map((_, i) => [i, i < 12 ? (i + 1) % 12 : 12 + ((i + 1) % 12)])
    .concat([[0, 12]]);
  const small = () =>
    new Map(
      ids.map((id, i) => [
        id,
        {
          entries: [],
          offerings: [],
          edges: new Map(
            pairs.filter((p) => p.includes(i)).map(([a, b]) => [ids[a === i ? b : a], []]),
          ),
        },
      ]),
    );
  const places = untangle(small(), { trades: 2e4 });
  expect(untangle(small(), { trades: 2e4 })).toEqual(places);
  const angle = (a, b) => Math.acos(Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z));
  const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const every = ids.flatMap((a, i) =>
    ids.slice(i + 1).map((b) => angle(places.get(a), places.get(b))),
  );
  expect(mean(pairs.map(([a, b]) => angle(places.get(ids[a]), places.get(ids[b]))))).toBeLessThan(
    0.7 * mean(every),
  );
});
it('counts a crossing where two lines meet, and none at a shared idea', () => {
  const spot = (x, y) => ({ x, y, z: Math.sqrt(1 - x * x - y * y) });
  const places = new Map([
    ['a', spot(-0.2, 0)],
    ['b', spot(0.2, 0)],
    ['c', spot(0, -0.2)],
    ['d', spot(0, 0.2)],
  ]);
  const linked = (pairs) =>
    new Map(
      [...places.keys()].map((id) => [
        id,
        {
          edges: new Map(
            pairs.filter((p) => p.includes(id)).map((p) => [p.find((k) => k !== id), []]),
          ),
        },
      ]),
    );
  expect(crossings(linked(['ab', 'cd'].map((p) => [...p])), places)).toBe(1);
  expect(crossings(linked(['ab', 'bc', 'ad'].map((p) => [...p])), places)).toBe(0);
});
it('draws a long line fainter than a short one', () => {
  const at = (angle) => ({ x: Math.sin(angle), y: 0, z: Math.cos(angle) });
  const strength = [0.05, 0.2, 0.4, 0.8].map((angle) => hush(at(0), at(angle)));
  expect(strength[0]).toBe(1);
  expect(strength[1]).toBeCloseTo(1, 5);
  expect(strength[2]).toBeLessThan(0.5);
  expect(strength[3]).toBeLessThan(strength[2]);
  expect(strength[3]).toBeGreaterThan(0);
});

it('shows the best-connected ideas of every subject first, and all of them up close', () => {
  const groups = new Map([...nodes].map(([id, n]) => [id, subjectOf(n)]));
  const rank = ranks(nodes, groups);
  expect(new Set(rank.values()).size).toBe(nodes.size);
  const first = [...nodes.keys()].filter((id) => shown(rank.get(id), 1));
  expect(first.length).toBeLessThanOrEqual(ROOM * 1.25 + 1);
  for (const g of SUBJECTS.keys()) {
    const all = [...groups.values()].filter((s) => s === g).length;
    const early = first.filter((id) => groups.get(id) === g).length;
    expect(Math.abs(early / all - first.length / nodes.size)).toBeLessThan(0.02);
  }
  expect([...nodes.keys()].every((id) => shown(rank.get(id), 4) === 1)).toBe(true);
});
