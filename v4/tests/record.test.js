import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { indexRecord, matches, pathBetween } from '../js/concept-space/record.js';
import {
  embed,
  evidence,
  project,
  homeCamera,
  resolveDetail,
  placeLabels,
} from '../js/concept-space/constellation.js';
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
  it('finds shortest reviewed paths in either direction without changing the statement', () => {
    expect(pathBetween(nodes, other, start)).toEqual([other, start]);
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
    expect(pathBetween(indexed.nodes, start, other)).toEqual([]);
    expect(embed(indexed.nodes)).toEqual(embed(indexRecord({ ...data, links: [] }).nodes));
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
    expect(pathBetween(index, start, other)).toEqual([]);
    expect(embed(index).get('concept:group').color).toBe('#b8c5d6');
    expect(() =>
      indexRecord({ ...fixture, links: [{ ...data.links[0], status: 'proposed' }] }),
    ).toThrow();
  });
  it('derives positions and color from links alone and preserves them on rotation', () => {
    const points = embed(nodes);
    const changed = new Map(
      [...nodes]
        .reverse()
        .map(([k, v]) => [k, { ...v, domain: 'new subject', courses: [], entries: [] }]),
    );
    expect(embed(changed)).toEqual(points);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const mean = (arr) => arr.reduce((sum, n) => sum + n, 0) / arr.length;
    const all = [...points.values()];
    const linked = data.links.map((e) => dist(points.get(e.source), points.get(e.target)));
    expect(mean(linked)).toBeLessThan(mean(all.map((p, i) => dist(p, all[(i + 73) % all.length]))));
    const camera = homeCamera();
    for (const [w, h] of [
      [390, 490],
      [1120, 720],
    ]) {
      const before = project(points, w, h, camera);
      const after = project(points, w, h, { ...camera, yaw: 0.8 });
      for (const p of before) {
        expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
        expect(after.find((q) => q.id === p.id).color).toBe(p.color);
      }
      expect(after[0].id).not.toBe(before[0].id);
      const labelPoints = before.map((p) => ({
        ...p,
        priority: 1,
        radius: 4,
        name: nodes.get(p.id).name,
      }));
      const labels = placeLabels(labelPoints, w, h, (s) => s.length * 8, 1);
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
