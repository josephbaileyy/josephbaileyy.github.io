// The one worked example every graph, card and sentence on the page reads from.
// Nothing here is typed twice: change a value and the page's numbers follow.
import * as E from './engine.js';

// The simulation's own total is 0.5% high. The beam is 2.3% stronger than the
// analysis assumes, which leaves the finished measurement 3% high. So the slider
// runs from a good total with a wrong shape to a worse total with the right one,
// and its two ends are Results A and B in section 2.
export const GUESS_TOTAL = 1.005;
export const BEAM = 1.023;
export const MAX_STEPS = 8;
export const TOLERANCE = 0.1; // "more than 10% off", and the grey band

export const guess = E.modelTruthFine(E.MODELS[0]).map((v) => v * GUESS_TOTAL);
// The seed is picked for an example with little random scatter, so the 3% offset shows.
export const data = E.poissonDraw(
  E.NATURE_RECO_FINE.map((v) => v * BEAM),
  E.rng(5),
);

const unfold = E.makeOmniFold(guess, { matchDataFirst: false });
// steps[k] is the result after k unfolding steps; steps[0] is the guess itself.
export const steps = Array.from({ length: MAX_STEPS + 1 }, (_, k) => {
  const result = unfold(data, k);
  return { step: k, ...result, ...E.summarize(result.coarse) };
});
export const A = steps[0];
export const B = steps[MAX_STEPS];

// The binned method of section 3, on the same data from the same guess.
export const binned = E.makeIBU(guess)(data, 4).coarse;

// Events a result has too many of, and too few of, added up over the bins.
export function surplus(coarse) {
  let extra = 0;
  let missing = 0;
  coarse.forEach((v, i) => {
    const d = v - E.NATURE_TRUTH[i];
    if (d > 0) extra += d;
    else missing -= d;
  });
  return { extra, missing };
}
