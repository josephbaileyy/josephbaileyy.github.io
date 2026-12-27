import { describe, expect, it } from 'vitest';

import { VIEWS, personAt } from '../js/components/camera-walk.js';

const times = Array.from({ length: 700 }, (_, i) => i * 20);

describe('the person walking through the camera views', () => {
  it('is never in two views at once, and visits them in order', () => {
    const visits = times.map((ms) => VIEWS.map((_, i) => i).filter((i) => personAt(i, ms)));
    expect(visits.every((seen) => seen.length < 2)).toBe(true);
    const order = visits.flat().filter((view, i, all) => view !== all[i - 1]);
    expect(order).toEqual([0, 1, 2]);
  });

  it('is marked in a new view only once the line has reached them', () => {
    [1, 2].forEach((view) => {
      const seen = times.map((ms) => personAt(view, ms)).filter(Boolean);
      expect(seen[0].drawn).toBe(0);
      expect(seen.every(({ drawn, marked }) => !marked || drawn === 1)).toBe(true);
      const caught = seen.find(({ marked }) => marked === 1);
      expect(caught.x).toBeLessThan(VIEWS[view].place);
    });
  });

  it('walks forward, and stops at their place in the still figure', () => {
    const walk = times.map((ms) => personAt(2, ms)).filter(Boolean);
    expect(walk.every(({ x }, i) => !i || x >= walk[i - 1].x)).toBe(true);
    expect(walk.at(-1).x).toBe(VIEWS[2].place);
    expect(walk.at(-1).pace).toBe(0);
  });
});
