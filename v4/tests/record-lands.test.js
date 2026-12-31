import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { indexRecord } from '../js/concept-space/record.js';
import { SUBJECTS, landKey } from '../js/concept-space/subjects.js';
import { works } from '../js/concept-space/works.js';
import { projectPages } from '../content/project-pages.js';

const data = JSON.parse(
  readFileSync(new URL('../public/learning/data/record.public.json', import.meta.url), 'utf8'),
);
const { nodes, entries } = indexRecord(data);

it('ties every project on a land to the record, a picture and a page', () => {
  for (const { entry, concept, title, href, picture } of works) {
    if (entry) expect(entries.some((e) => e.id === entry)).toBe(true);
    else expect(nodes.has('concept:' + concept)).toBe(true);
    expect(title.length).toBeLessThanOrEqual(28);
    expect(existsSync(new URL('../public/img/' + picture, import.meta.url))).toBe(true);
    if (entry) expect(projectPages.some((page) => '/' + page.path + '/' === href)).toBe(true);
  }
});
it('gives every land an address of its own', () => {
  const keys = SUBJECTS.map(landKey);
  expect(new Set(keys).size).toBe(SUBJECTS.length);
  expect(keys.every((key) => /^[a-z]+(-[a-z]+)*$/.test(key))).toBe(true);
});
