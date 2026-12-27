import { describe, expect, it } from 'vitest';

import { A, B, MAX_STEPS, TOLERANCE, steps, surplus } from '../public/unfolding/story.js';

// The sentences on /unfolding/ rest on these facts about its worked example.
describe('the /unfolding/ demo’s worked example', () => {
  it('puts both results on the slider', () => {
    expect(steps).toHaveLength(MAX_STEPS + 1);
    expect(A).toBe(steps[0]);
    expect(B).toBe(steps[MAX_STEPS]);
    expect(A.total.toFixed(3)).toBe('1.005');
    expect(B.total.toFixed(3)).toBe('1.030');
  });

  it('trades a good total and a wrong shape for a worse total and a right shape', () => {
    expect(Math.abs(A.worst)).toBeGreaterThan(0.3);
    expect(Math.abs(B.worst)).toBeLessThan(TOLERANCE);
    // Once a step is within tolerance, every later one is too.
    const first = steps.findIndex((s) => s.off === 0);
    expect(steps.slice(first).every((s) => s.off === 0)).toBe(true);
    // Every step before that still has the total moving away from the truth.
    for (let k = 1; k < first; k++) expect(steps[k].total).toBeGreaterThan(steps[k - 1].total);
  });

  it('gets A’s total right only because its errors cancel', () => {
    const a = surplus(A.coarse);
    const b = surplus(B.coarse);
    expect(a.missing / a.extra).toBeGreaterThan(0.8);
    expect(b.missing / b.extra).toBeLessThan(0.05);
  });
});
