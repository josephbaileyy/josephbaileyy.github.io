import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { easy, tricky } from '../content/where-words.js';
import { indexRecord } from '../js/concept-space/record.js';
import { subjectOf } from '../js/concept-space/subjects.js';
import { makeRound, ROUND } from '../js/concept-space/game.js';

const { nodes } = indexRecord(
  JSON.parse(readFileSync(new URL('../public/learning/data/record.public.json', import.meta.url))),
);

describe('Where does it live?', () => {
  it('only asks about concepts on the map, in a glance of words', () => {
    for (const [key, word, means] of [...easy, ...tricky]) {
      expect(nodes.has('concept:' + key), key).toBe(true);
      expect(word.length).toBeLessThan(18);
      expect(means.length, word).toBeLessThan(90);
    }
  });
  it('starts easy, never asks for one subject twice and saves used words for later', () => {
    const used = new Set();
    for (let i = 0; i < 40; i++) {
      const before = new Set(used);
      const round = makeRound(nodes, used);
      expect(round).toHaveLength(ROUND);
      expect(easy.map(([key]) => 'concept:' + key)).toContain(round[0].id);
      expect(new Set(round.map(({ home }) => home)).size).toBe(ROUND);
      for (const { id, home } of round) expect(home).toBe(subjectOf(nodes.get(id)));
      if (!before.size) continue;
      const fresh = round.filter(({ id }) => !before.has(id));
      expect(fresh.length).toBeGreaterThan(0);
    }
  });
});
