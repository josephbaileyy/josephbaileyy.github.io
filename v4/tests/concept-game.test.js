import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newLinks, lookalikes } from '../content/concept-game.js';
import { indexRecord, pathBetween } from '../js/concept-space/record.js';
import { makeRound, near, pairKey, pathsFrom, remember, waysOn } from '../js/concept-space/pairs.js';

const { nodes } = indexRecord(
  JSON.parse(readFileSync('v4/public/learning/data/record.public.json')),
);
const now = Date.parse('2026-12-27');
const DAY = 864e5;
const seeded = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('path game', () => {
  it('names only concepts in the record, each pair once', () => {
    const all = [...newLinks, ...lookalikes];
    for (const [a, b, why] of all) {
      expect(nodes.has('concept:' + a)).toBe(true);
      expect(nodes.has('concept:' + b)).toBe(true);
      expect(why.length).toBeLessThan(150);
    }
    expect(new Set(all.map(([a, b]) => pairKey(a, b))).size).toBe(all.length);
  });
  it('asks for shortest paths between different subjects', () => {
    for (const path of pathsFrom(nodes, 'concept:normal_distribution')) {
      expect(path.length).toBe(pathBetween(nodes, path[0], path.at(-1)).length);
      expect(nodes.get(path[0]).domain === nodes.get(path.at(-1)).domain).toBe(false);
      for (let i = 1; i < path.length; i++)
        expect(nodes.get(path[i - 1]).edges.has(path[i])).toBe(true);
    }
  });
  it('offers at most five next steps, one of them on a shortest way there', () => {
    for (const goal of ['concept:heat_equation', 'concept:black_hole'])
      for (const n of nodes.values()) {
        const route = pathBetween(nodes, n.id, goal);
        if (route.length < 2) continue;
        const ways = waysOn(nodes, n.id, goal);
        expect(ways.length).toBeLessThan(6);
        expect(ways.some((id) => pathBetween(nodes, id, goal).length === route.length - 1)).toBe(
          true,
        );
      }
  });
  it('deals five separate pairs, and never says the map lacks a link it has', () => {
    const random = seeded(7);
    for (let i = 0; i < 60; i++) {
      const round = makeRound(nodes, {}, now, random);
      expect(round.length).toBe(5);
      expect(new Set(round.flatMap((p) => [p.a, p.b])).size).toBe(10);
      for (const p of round) if (!p.best) expect(near(nodes, p.a, p.b)).toBe(false);
    }
  });
  it('brings a forgotten pair back the next day and rests a remembered one', () => {
    const [a, b] = ['concept:sigma_algebra', 'concept:measure'];
    const asked = (memory, when) => {
      const random = seeded(3);
      let count = 0;
      for (let i = 0; i < 80; i++)
        for (const p of makeRound(nodes, memory, when, random))
          if (pairKey(p.a, p.b) === pairKey(a, b)) count++;
      return count;
    };
    const forgot = { [pairKey(a, b)]: remember(undefined, false, now) };
    expect(asked(forgot, now)).toBe(0);
    expect(asked(forgot, now + DAY)).toBeGreaterThan(70);
    const knew = { [pairKey(a, b)]: remember(undefined, true, now) };
    expect(asked(knew, now + DAY)).toBe(0);
    expect(remember(knew[pairKey(a, b)], true, now)[1]).toBeGreaterThan(now + 17 * DAY);
  });
});
