import { describe, expect, it } from 'vitest';

import { sway } from '../js/components/unfolding-motion.js';

describe('unfolding schematic motion', () => {
  it('starts from the still picture and keeps every estimate inside its wedge', () => {
    for (let i = 0; i < 6; i++) {
      expect(Math.abs(sway(i, 7, 0))).toBe(0);
      for (let t = 0; t < 300; t += 0.5) expect(Math.abs(sway(i, 7, t))).toBeLessThan(7);
    }
  });
  it('moves slowly enough to need no pause button', () => {
    // A track is about 140 units long at most; its end should stay under 2.5 units a second.
    for (let i = 0; i < 6; i++)
      for (let t = 0; t < 120; t += 0.5) {
        const degrees = Math.abs(sway(i, 7, t + 0.5) - sway(i, 7, t)) / 0.5;
        expect((degrees * Math.PI * 140) / 180).toBeLessThan(2.5);
      }
  });
});
