import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { indexRecord, matches, pathBetween } from '../js/concept-space/record.js';
import { neighborhood, drawChart } from '../js/concept-space/constellation.js';
const read = (name) =>
  JSON.parse(
    readFileSync(new URL('../public/learning/data/' + name + '.public.json', import.meta.url)),
  );
const data = read('record'),
  legacy = read('concepts');
const { nodes } = indexRecord(data);
const start = 'concept:fourier_transform',
  other = 'concept:characteristic_function';
describe('public knowledge record', () => {
  it('preserves the archived concepts and reviewed directions', () => {
    const key = (r) => [r.source, r.type, r.target].join('/');
    const links = new Set(data.links.map(key));
    for (const n of legacy.concepts) expect(nodes.has(n.id)).toBe(true);
    for (const r of legacy.relations) expect(links.has(key(r))).toBe(true);
    expect(data.scope).toBe('public');
    expect(JSON.stringify(data)).not.toMatch(
      /sessions\/|history\/|\/Users\/|scores":|next_probe|evidence_refs|ledger_topics|private_learning_evidence|\.tex\b/,
    );
    for (const entry of data.entries)
      expect(
        Object.keys(entry).every((k) =>
          ['id', 'concepts', 'when', 'kind', 'note', 'title', 'url'].includes(k),
        ),
      ).toBe(true);
  });
  it('finds shortest reviewed paths in either direction without changing the statement', () => {
    expect(pathBetween(nodes, other, start)).toEqual([other, start]);
    expect(nodes.get(other).edges.get(start)[0].source).toBe(start);
    expect(matches(nodes.get(start), 'Fourier integral')).toBe(true);
    expect(matches(nodes.get(start), 'physics330')).toBe(true);
    expect(matches(nodes.get('concept:levy_inversion'), 'levy')).toBe(true);
  });
  it('keeps co-use distinct, supports isolated topics and rejects proposed relations', () => {
    const fixture = {
      ...data,
      links: [],
      entries: [{ concepts: [start, other], kind: 'applied', when: '2026', title: 'Example' }],
    };
    const index = indexRecord(fixture).nodes;
    expect(index.get(start).together.has(other)).toBe(true);
    expect(pathBetween(index, start, other)).toEqual([]);
    expect(neighborhood(index, 'concept:group', true).size).toBe(1);
    expect(() =>
      indexRecord({ ...fixture, links: [{ ...data.links[0], status: 'proposed' }] }),
    ).toThrow();
  });
  it('computes finite coordinates for all centers and draws desktop and phone labels', () => {
    for (const key of nodes.keys()) {
      for (const p of neighborhood(nodes, key, false).values())
        if (!Number.isFinite(p.x + p.y)) throw Error(key);
    }
    for (const [clientWidth, clientHeight] of [
      [390, 490],
      [940, 720],
    ]) {
      const host = { clientWidth, clientHeight };
      drawChart(host, nodes, start, String, 1, { x: 0, y: 0 });
      expect(host.innerHTML).toContain('Characteristic function');
      expect(host.innerHTML).not.toMatch(/NaN|undefined/);
    }
  });
});
