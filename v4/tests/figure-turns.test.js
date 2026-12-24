import { describe, expect, it } from 'vitest';

import { pickTurn } from '../js/components/figure-turns.js';

const act = (share, ready = true) => ({ share, ready });

describe('whose turn it is', () => {
  it('starts with the upper of two figures in view, and keeps it until it is done', () => {
    const [upper, lower] = [act(1), act(1)];
    expect(pickTurn([upper, lower], null, null)).toBe(upper);
    expect(pickTurn([upper, lower], lower, null)).toBe(lower);
    lower.ready = false;
    expect(pickTurn([upper, lower], null, null)).toBe(upper);
  });

  it('gives the turn to a figure the visitor points at', () => {
    const [upper, lower] = [act(1), act(0.3)];
    expect(pickTurn([upper, lower], upper, lower)).toBe(lower);
  });

  it('moves on from a figure mostly scrolled away only when another is in view', () => {
    const [upper, lower] = [act(0.3), act(0.3)];
    expect(pickTurn([upper, lower], upper, null)).toBe(upper);
    lower.share = 0.8;
    expect(pickTurn([upper, lower], upper, null)).toBe(lower);
  });

  it('waits when nothing is half in view, loaded or left to play', () => {
    expect(pickTurn([act(0.3), act(1, false)], null, null)).toBe(null);
    const gone = act(0);
    expect(pickTurn([gone], gone, gone)).toBe(null);
  });
});
