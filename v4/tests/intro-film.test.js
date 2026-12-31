import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { code, lastNote, lines, music, notes as noteFile, pace } from '../content/intro-film.js';
import { DURATION, createFilm } from '../js/film/film.js';

const file = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));

// A canvas that draws nothing but keeps the words it was asked to write.
function fakeContext(words = []) {
  const known = {
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createPattern: () => 'pattern',
    measureText: (text) => ({ width: text.length * 20 }),
    fillText: (text) => words.push(text),
  };
  return new Proxy(known, { get: (target, key) => target[key] ?? (() => {}), set: () => true });
}

describe('the 30-second film', () => {
  beforeAll(() => {
    vi.stubGlobal('Path2D', class {});
    vi.stubGlobal('document', {
      createElement: () => ({ width: 0, height: 0, getContext: () => fakeContext() }),
    });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('shows its lines one after another, each long enough to read', () => {
    const all = Object.values(lines);
    all.forEach(([from, to, text], i) => {
      expect(to).toBeGreaterThan(from);
      if (i) expect(from).toBeGreaterThanOrEqual(all[i - 1][1]);
      expect(text.length / (to - from)).toBeLessThan(26); // characters a second
    });
    expect(all.at(-1)[1]).toBeLessThan(DURATION);
    expect(code.length).toBeGreaterThanOrEqual(5);
    expect(existsSync(file(music))).toBe(true);
  });

  it('keeps its scenes in order and ends on the last note of the music', () => {
    pace.slice(1).forEach(([film, picture], i) => {
      expect(film).toBeGreaterThan(pace[i][0]);
      expect(picture).toBeGreaterThan(pace[i][1]);
    });
    const { notes } = JSON.parse(readFileSync(file(noteFile), 'utf8'));
    const [last] = pace.find(([, picture]) => picture === 30.12);
    expect(notes.some(([s, , p]) => p === lastNote && Math.abs(s / 1000 - last) < 0.02)).toBe(true);
  });

  it('draws every moment on wide and tall screens', () => {
    const { notes } = JSON.parse(readFileSync(file(noteFile), 'utf8'));
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const words = [];
      const title = { x: 100, y: 200, size: 60, width: 400, weight: '700' };
      const film = createFilm(fakeContext(words), {
        width,
        height,
        notes,
        title,
        lastTitle: title,
        person: width * 0.75,
      });
      for (let t = 0; t < film.duration; t += 0.05) film.render(t);
      for (const [, , text] of Object.values(lines))
        for (const word of text.split(' ').slice(2)) expect(words.join(' ')).toContain(word);
    }
  });
});
