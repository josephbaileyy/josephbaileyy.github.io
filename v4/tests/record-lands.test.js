import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { indexRecord } from '../js/concept-space/record.js';
import { GROUND, SUBJECTS, landKey, subjectOf } from '../js/concept-space/subjects.js';
import { arrange, rooms, unpack } from '../js/concept-space/globe.js';
import { places } from '../js/concept-space/marks.js';
import { DRAWINGS } from '../js/concept-space/pictures.js';
import { terrain } from '../js/concept-space/planet.js';
import { works } from '../js/concept-space/works.js';
import { projectPages } from '../content/project-pages.js';

const data = JSON.parse(
  readFileSync(new URL('../public/learning/data/record.public.json', import.meta.url), 'utf8'),
);
const { nodes, entries, offerings } = indexRecord(data);
unpack(
  nodes,
  JSON.parse(readFileSync(new URL('../public/learning/data/places.json', import.meta.url), 'utf8')),
);

it('ties every project on a land to the record, a picture and a page', () => {
  for (const { entry, concept, title, href, picture, draw } of works) {
    if (entry) expect(entries.some((e) => e.id === entry)).toBe(true);
    else expect(nodes.has('concept:' + concept)).toBe(true);
    expect(title.length).toBeLessThanOrEqual(28);
    if (draw) expect(DRAWINGS[draw]).toBeTypeOf('function');
    else expect(existsSync(new URL('../public/img/' + picture, import.meta.url))).toBe(true);
    if (entry) expect(projectPages.some((page) => '/' + page.path + '/' === href)).toBe(true);
  }
});
it('gives every land an address of its own', () => {
  const keys = SUBJECTS.map(landKey);
  expect(new Set(keys).size).toBe(SUBJECTS.length);
  expect(keys.every((key) => /^[a-z]+(-[a-z]+)*$/.test(key))).toBe(true);
});
it('gives a course the same ground however finely it was written down', () => {
  const room = rooms(nodes);
  for (const { members } of offerings.values()) {
    const own = [...members].filter((id) => nodes.get(id).offerings.length === 1);
    expect(own.reduce((sum, id) => sum + room.get(id) ** 2, 0)).toBeLessThanOrEqual(28.001);
  }
});
it('names every subject somewhere on the planet', () => {
  const globe = arrange(nodes),
    room = rooms(nodes);
  const raise = terrain(
    [...globe].map(([id, p]) => ({ id, ...p, group: subjectOf(nodes.get(id)) })),
    GROUND,
  );
  const names = places(
    raise(({ id }) => room.get(id) ** 2),
    globe,
    nodes,
  );
  expect(new Set(names.map((n) => n.group)).size).toBe(SUBJECTS.length);
});
