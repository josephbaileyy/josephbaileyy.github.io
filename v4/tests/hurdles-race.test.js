import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { FINISH_TIME, HURDLES, SPLITS, metersAt, placeAt } from '../content/hurdles-race.js';
import { cameraAt, flightAt } from '../js/components/hurdles-camera.js';

describe('the race on the 400-meter hurdles card', () => {
  it('uses the recorded splits, unchanged', () => {
    const csv = readFileSync(
      new URL('../public/data/acc-2025-400mh-splits.csv', import.meta.url),
      'utf8',
    );
    const recorded = csv
      .trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.split(',').slice(1).map(Number));
    expect(SPLITS.slice(1)).toEqual(recorded);
    expect(FINISH_TIME).toBe(52.17);
  });

  it('reaches every hurdle at its recorded time and never runs backward', () => {
    for (const [meters, seconds] of SPLITS) expect(metersAt(seconds)).toBeCloseTo(meters, 9);
    let last = 0;
    for (let s = 0.05; s < FINISH_TIME + 2; s += 0.05) {
      const { meters } = cameraAt(s);
      expect(meters).toBeGreaterThan(last);
      last = meters;
    }
  });

  it('ends every lane at the finish line, with outer lanes starting further round', () => {
    for (let lane = 0; lane < 8; lane++) {
      const finish = placeAt(400, lane);
      expect(finish.x).toBeCloseTo(84.39 / 2, 6);
      expect(finish.y).toBeLessThan(0);
      if (lane) expect(placeAt(0, lane).x).toBeGreaterThan(placeAt(0, lane - 1).x + 3);
    }
  });

  it('is in the air over every hurdle and on the ground between them', () => {
    HURDLES.forEach((at) => {
      expect(flightAt(at)).toBeGreaterThan(0.8);
      expect(flightAt(at + 17)).toBe(0);
    });
  });

  it('moves the view smoothly', () => {
    let before = cameraAt(0);
    for (let s = 1 / 60; s < 54; s += 1 / 60) {
      const now = cameraAt(s);
      const turned = Math.atan2(
        Math.sin(now.heading - before.heading),
        Math.cos(now.heading - before.heading),
      );
      expect(Math.abs(turned)).toBeLessThan(0.006);
      expect(Math.abs(now.eye[2] - before.eye[2])).toBeLessThan(0.045);
      before = now;
    }
  });
});
