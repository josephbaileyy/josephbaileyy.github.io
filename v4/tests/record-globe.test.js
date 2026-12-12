import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { indexRecord, pathBetween } from '../js/concept-space/record.js';
import { embed, connectionAt, homeCamera } from '../js/concept-space/constellation.js';
import { surface, turn, disk, hemisphere, inspect, face } from '../js/concept-space/globe.js';

const data = JSON.parse(readFileSync('v4/public/learning/data/record.public.json'));
const { nodes } = indexRecord(data);
const base = embed(nodes);
const globe = surface(nodes, base);
const circle = disk(1220, 690, homeCamera());
const Fourier = 'concept:fourier_transform';

it('separates graph positions on a stable sphere, independent of input order', () => {
  expect(surface(nodes, new Map([...base].reverse()))).toEqual(globe);
  for (const [id, p] of globe) {
    expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(1, 10);
    expect(p.color).toBe(base.get(id).color);
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const points = [...globe.values()];
  const mean = (a) => a.reduce((s, n) => s + n, 0) / a.length;
  expect(mean(data.links.map((l) => dist(globe.get(l.source), globe.get(l.target))))).toBeLessThan(
    mean(points.map((p, i) => dist(p, points[(i + 65) % points.length]))),
  );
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
it('keeps every neighbor and route step in the near hemisphere on selection without changing the base map', () => {
  const original = structuredClone(globe);
  const members = new Set(nodes.keys());
  expect(hemisphere(inspect(globe, nodes, null, [], members), circle)).toHaveLength(nodes.size);
  for (const id of [Fourier, 'concept:expectation']) {
    const neighbors = [...nodes.get(id).edges.keys()];
    const focus = inspect(globe, nodes, id, [], null);
    expect(focus.get(id).z).toBeCloseTo(1);
    const azimuths = new Set();
    for (const n of neighbors) {
      const p = focus.get(n);
      expect(p.z).toBeGreaterThan(0);
      azimuths.add(Math.atan2(p.y, p.x));
    }
    expect(azimuths.size).toBe(neighbors.length);
  }
  const route = pathBetween(nodes, Fourier, 'concept:expectation');
  expect(route.length).toBeGreaterThan(1);
  const view = inspect(globe, nodes, Fourier, route, null);
  expect(route.every((id) => view.get(id).z > 0)).toBe(true);
  expect(original).toEqual(globe);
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
