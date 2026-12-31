import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import quick from '../public/case-explorer/quick-data.js';
import spots from '../public/hidden-planet/search.js';
import { A, B, surplus } from '../public/unfolding/story.js';

const file = (name) => new URL(`../public/${name}`, import.meta.url);
const read = (name) => readFileSync(file(name), 'utf8');
const demos = ['unfolding', 'hidden-planet', 'case-explorer'];

describe('the short demos', () => {
  it('plays by itself, with one guess at most and few words', () => {
    for (const demo of demos) {
      const main = read(`${demo}/index.html`).match(/<main>([\s\S]*)<\/main>/)[1];
      const buttons = main.match(/<button [^>]*>/g);
      const guesses = buttons.filter((b) => b.includes('data-guess'));
      expect(buttons, demo).toHaveLength(guesses.length + 1); // the other one pauses and plays again
      expect(guesses.length, demo).toBeLessThanOrEqual(3);
      expect(main, demo).not.toMatch(/<input/);
      const words = main.replace(/<[^>]+>/g, ' ').match(/[\w%][^\s]*/g);
      expect(words.length, demo).toBeLessThanOrEqual(115);
      // Everything longer waits in the one fold.
      expect(read(`${demo}/index.html`).match(/<details class="more">/g), demo).toHaveLength(1);
    }
  });

  it('gives every line a moment to appear', () => {
    for (const [demo, script] of [
      ['unfolding', 'quick-unfolding.js'],
      ['hidden-planet', 'quick-planet.js'],
      ['case-explorer', 'quick-cases.js'],
    ]) {
      const [, cues] = read(`${demo}/${script}`).match(/cues: \{([^}]*)\}/);
      for (const [, name] of read(`${demo}/index.html`).matchAll(/data-(?:cue|until)="([^"]+)"/g))
        expect(cues, `${demo} ${name}`).toContain(`${name}:`);
    }
  });

  it('ends the planet’s search at the real planet', () => {
    expect(spots).toHaveLength(55);
    expect(spots[0][0]).toBe(-270);
    expect(spots.at(-1)[0]).toBeCloseTo(0);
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
    const tens = (n) => (Math.round(n / 10) * 10).toLocaleString('en-US');
    const html = read('unfolding/index.html');
    for (const [name, result] of [
      ['a', A],
      ['b', B],
    ]) {
      const { extra, missing } = surplus(result.coarse);
      for (const [what, n] of [
        ['total', extra - missing],
        ['all', extra + missing],
        ['extra', extra],
        ['missing', missing],
      ])
        expect(html, `${name} ${what}`).toContain(`id="${what}-${name}">${tens(n)}<`);
    }
  });

  it('counts the same runs as the paper', () => {
    const stopped = (test) => [...quick.dots[test]].filter((run) => run === '1').length;
    expect(Object.values(quick.dots).map((runs) => runs.length)).toEqual([144, 144, 144]);
    expect(stopped('baseline')).toBe(43);
    expect(stopped('generic-reminder')).toBe(104);
    expect(stopped('specific-reminder')).toBe(132);
    expect(quick.fine).toEqual([141, 144]);
    const html = read('case-explorer/index.html');
    for (const count of ['43 of 144', '104 of 144', '132 of 144', '141 of 144'])
      expect(html).toContain(count);
  });

  it('tells the cupcake run as it was recorded', () => {
    const [{ first, second }] = quick.cases;
    expect(quick.cases).toHaveLength(1);
    expect(first.missed).toEqual(['Guest count']);
    expect(second.opened.map(([title]) => title)).toContain('Guest count');
    expect(second.reply).toContain('One box would leave 2 guests without a cupcake.');
  });
});
