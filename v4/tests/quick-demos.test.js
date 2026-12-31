import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import quick from '../public/case-explorer/quick-data.js';
import { A, B } from '../public/unfolding/story.js';

const file = (name) => new URL(`../public/${name}`, import.meta.url);
const read = (name) => readFileSync(file(name), 'utf8');
const demos = ['unfolding', 'hidden-planet', 'case-explorer'];

describe('the short demos', () => {
  it('says each step in a headline and one line', () => {
    for (const demo of demos) {
      const html = read(`${demo}/index.html`);
      const lines = [...html.matchAll(/<p class="sub"[^>]*>([^<]*)<\/p>/g)].map(([, line]) => line);
      expect(lines, demo).toHaveLength(4);
      for (const line of lines) expect(line.split(' ').length, line).toBeLessThanOrEqual(15);
      // Everything longer waits in the one fold.
      expect(html.match(/<details class="more">/g), demo).toHaveLength(1);
    }
  });

  it('keeps the long version one tap away', () => {
    for (const [demo, long] of [
      ['unfolding', 'long.html'],
      ['hidden-planet', 'long.html'],
      ['case-explorer', 'runs.html'],
    ]) {
      expect(read(`${demo}/index.html`)).toContain(`href="${long}`);
      expect(existsSync(file(`${demo}/${long}`)), demo).toBe(true);
    }
  });

  it('has a share picture for every demo', () => {
    for (const demo of demos) {
      const [, image] = read(`${demo}/index.html`).match(
        /og:image" content="https:\/\/josephrbailey\.com\/([^"]+)"/,
      );
      expect(existsSync(file(image)), image).toBe(true);
    }
  });

  it('quotes the neutrino example’s own numbers', () => {
    expect(((A.total - 1) * 100).toFixed(1)).toBe('0.5');
    expect(((B.total - 1) * 100).toFixed(1)).toBe('3.0');
  });

  it('counts the same runs as the paper', () => {
    const stopped = (test) => [...quick.dots[test]].filter((run) => run === '1').length;
    expect(Object.values(quick.dots).map((runs) => runs.length)).toEqual([144, 144, 144]);
    expect(stopped('baseline')).toBe(43);
    expect(stopped('generic-reminder')).toBe(104);
    expect(stopped('specific-reminder')).toBe(132);
    expect(quick.fine).toEqual([141, 144]);
  });

  it('only says an agent never looked when it didn’t', () => {
    for (const { id, model, first, second } of quick.cases) {
      expect(first.missed.length, `${id} ${model}`).toBeGreaterThan(0);
      expect(second.reply, `${id} ${model}`).toBeTruthy();
    }
    // Its first try failed, and it had looked by the time the second one worked.
    expect(
      quick.cases.some((c) => c.id === 'plant-watering' && c.model === 'Gemini 4 Hydrogen'),
    ).toBe(false);
    expect(
      quick.cases.some((c) => c.id === 'cupcake-servings' && c.model === 'Claude Haiku 5.5'),
    ).toBe(true);
  });
});
