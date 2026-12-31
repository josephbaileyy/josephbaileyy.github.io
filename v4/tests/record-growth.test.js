import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { indexRecord } from '../js/concept-space/record.js';
import { edgeKey, firstSeen, partial, planGrowth, quarterOf } from '../js/concept-space/growth.js';

const data = JSON.parse(
  readFileSync(new URL('../public/learning/data/record.public.json', import.meta.url), 'utf8'),
);
const { nodes } = indexRecord(data);
const plan = planGrowth(nodes);

describe('concept growth', () => {
  it('places quarters and exact dates in order, and leaves a bare year out', () => {
    expect(quarterOf('2024-Winter') - quarterOf('2023-Autumn')).toBe(1);
    expect(quarterOf('2026-03-21')).toBe(quarterOf('2026-Winter'));
    expect(quarterOf('2026-06-09')).toBe(quarterOf('2026-Spring'));
    expect(quarterOf('2023-08-21')).toBe(quarterOf('2023-Summer'));
    expect(quarterOf('2025-10-12')).toBe(quarterOf('2025-Autumn'));
    expect(quarterOf('2024')).toBe(null);
  });
  it('takes the earlier of a first course and a first piece of work', () => {
    const n = { offerings: [{ when: '2025-Autumn' }], entries: [{ when: '2025-Winter' }] };
    expect(firstSeen(n)).toBe(quarterOf('2025-Winter'));
  });
  it('dates every released concept and shows each exactly once', () => {
    expect([...nodes.values()].every((n) => firstSeen(n))).toBe(true);
    const ids = plan.beats.flatMap((b) => b.ids);
    expect(ids.length).toBe(nodes.size);
    expect(new Set(ids).size).toBe(nodes.size);
    for (const b of plan.beats)
      expect(b.ids.every((id) => plan.born.get(id).at >= b.start)).toBe(true);
  });
  it('only grows a line from a concept that is already lit, along a reviewed link', () => {
    for (const [id, n] of nodes)
      for (const other of n.edges.keys()) {
        const j = plan.joined.get(edgeKey(id, other));
        expect(j.start >= plan.born.get(j.from).at - 1e-6).toBe(true);
        expect(j.end >= plan.born.get(j.to).at - 1e-6).toBe(true);
      }
    for (const [id, b] of plan.born) if (b.from) expect(nodes.get(id).edges.has(b.from)).toBe(true);
  });
  it('names a real link in every quarter after the first', () => {
    for (const { pair } of plan.beats.slice(1)) {
      expect(nodes.get(pair[0]).edges.has(pair[1])).toBe(true);
      expect(plan.seen.get(pair[1]) <= plan.seen.get(pair[0])).toBe(true);
    }
  });
  it('traces the last idea only through prerequisites, never to a later quarter', () => {
    const { links } = plan.trace;
    for (const [later, earlier] of links) {
      const es = nodes.get(later).edges.get(earlier);
      expect(es.some((e) => e.type === 'prerequisite' && e.target === later)).toBe(true);
      expect(plan.seen.get(earlier) <= plan.seen.get(later)).toBe(true);
    }
  });
  it('squeezes the same story into the opening', () => {
    const brief = planGrowth(nodes, 10);
    expect(brief.settle).toBe(10);
    expect(brief.trace).toBe(null);
    expect(brief.beats.map((b) => b.q)).toEqual(plan.beats.map((b) => b.q));
    for (const [id, b] of brief.born) {
      expect(b.at > 0 && b.at < 10).toBe(true);
      expect(b.from).toBe(plan.born.get(id).from);
    }
  });
  it('cuts a line at a share of its length', () => {
    const path = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
    ];
    expect(partial(path, 0.75)).toEqual([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 2 },
    ]);
  });
});
