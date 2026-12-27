import { describe, expect, it } from 'vitest';

import { opening } from '../js/components/amcvn-finale.js';

describe('the 3D view of AM CVn', () => {
  it('always fills the circle it is seen through', () => {
    const edge = 116; // from the middle of the disc to the nearest side of the film
    for (let near = 0; near <= 1; near += 0.01) {
      const { radius, size } = opening(near);
      expect(size * edge).toBeGreaterThanOrEqual(Math.min(radius, edge - 0.01));
    }
  });

  it('ends at full size, with the circle wider than the card', () => {
    const { radius, size } = opening(1);
    expect(size).toBe(1);
    expect(radius).toBeGreaterThan(Math.hypot(240, 280 - 116));
  });
});
