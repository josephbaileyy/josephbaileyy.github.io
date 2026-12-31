import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { indexRecord, matches } from '../js/concept-space/record.js';
import {
  evidence,
  homeCamera,
  resolveDetail,
  placeLabels,
} from '../js/concept-space/constellation.js';
import { arrange, disk, hemisphere } from '../js/concept-space/globe.js';
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
const data = read('../public/learning/data/record.public.json'),
  legacy = read('./fixtures/archived-concepts.json');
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
  it('describes concepts the ledger leaves blank without replacing its summaries', () => {
    const written = read('../content/concept-descriptions.json');
    for (const [id, text] of Object.entries(written)) {
      expect(nodes.has(id)).toBe(true);
      expect(data.concepts[id].summary).toBeTruthy();
      expect(text.length).toBeLessThanOrEqual(150);
    }
  });
  it('keeps the direction of a reviewed link and finds a concept by its other names', () => {
    expect(nodes.get(other).edges.get(start)[0].source).toBe(start);
    expect(matches(nodes.get(start), 'Fourier integral')).toBe(true);
    expect(matches(nodes.get(start), 'physics330')).toBe(true);
    expect(matches(nodes.get('concept:levy_inversion'), 'levy')).toBe(true);
  });
  it('keeps repeat courses distinct without manufacturing evidence, edges or layout changes', () => {
    const offering = {
      code: 'MUSIC 181',
      title: 'Jazz combos',
      source: 'title',
      topics: [start, other],
      work: [],
    };
    const indexed = indexRecord({
      ...data,
      links: [],
      entries: [],
      offerings: [
        { ...offering, when: '2023-Autumn' },
        { ...offering, when: '2024-Winter' },
      ],
    });
    const n = indexed.nodes.get(start);
    expect(n.offerings.map((o) => o.when)).toEqual(['2024-Winter', '2023-Autumn']);
    expect(matches(n, 'music181')).toBe(true);
    expect(n.entries).toEqual([]);
    expect(n.together.size).toBe(0);
    const bare = indexRecord({ ...data, links: [], entries: [], offerings: [] });
    expect(arrange(indexed.nodes)).toEqual(arrange(bare.nodes));
  });
  it('keeps co-use distinct, supports isolated topics and rejects proposed relations', () => {
    const fixture = {
      ...data,
      links: [],
      offerings: [],
      entries: [{ concepts: [start, other], kind: 'applied', when: '2026', title: 'Example' }],
    };
    const index = indexRecord(fixture).nodes;
    expect(index.get(start).together.has(other)).toBe(true);
    expect(index.get(start).edges.size).toBe(0);
    expect(() =>
      indexRecord({ ...fixture, links: [{ ...data.links[0], status: 'proposed' }] }),
    ).toThrow();
  });
  it('derives positions from links and courses, not from order or subject', () => {
    const points = arrange(nodes);
    const changed = new Map(
      [...nodes].reverse().map(([k, v]) => [k, { ...v, domain: 'new subject', courses: [] }]),
    );
    expect(arrange(changed)).toEqual(points);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const mean = (arr) => arr.reduce((sum, n) => sum + n, 0) / arr.length;
    const all = [...points.values()];
    const linked = data.links.map((e) => dist(points.get(e.source), points.get(e.target)));
    expect(mean(linked)).toBeLessThan(mean(all.map((p, i) => dist(p, all[(i + 73) % all.length]))));
    for (const [w, h] of [
      [390, 490],
      [1120, 720],
    ]) {
      const shown = hemisphere(points, disk(w, h, homeCamera())).map((p) => ({
        ...p,
        priority: 1,
        radius: 4,
        name: nodes.get(p.id).name,
      }));
      const labels = placeLabels(shown, w, h, (s) => s.length * 8, 1);
      expect(labels.length).toBeGreaterThan(0);
      for (const [i, a] of labels.entries())
        for (const b of labels.slice(i + 1)) {
          expect(a.l + a.w <= b.l || b.l + b.w <= a.l || a.t + a.h <= b.t || b.t + b.h <= a.t).toBe(
            true,
          );
        }
    }
  });
  it('resolves distant marks as they separate and preserves dated work and selected paths', () => {
    const group = [
      { x: 1, y: 1 },
      { x: 1.5, y: 1 },
      { x: 2, y: 1, count: 1 },
      { x: 3, y: 1, important: true },
    ];
    expect(resolveDetail(group)).toEqual(group.slice(2));
    expect(resolveDetail(group.map((p) => ({ ...p, x: p.x * 20 })))).toHaveLength(4);
    expect(evidence({ entries: [{ kind: 'applied' }] }).independent).toBe(false);
    expect(evidence({ entries: [{ kind: 'retained' }] }).independent).toBe(true);
    expect(
      evidence({ entries: [{ kind: 'applied' }, { kind: 'encountered' }] }).radius,
    ).toBeGreaterThan(evidence({ entries: [{ kind: 'applied' }] }).radius);
  });
});
