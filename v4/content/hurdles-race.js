// Joseph's 52.17 at the 2025 ACC Championships: where Joseph was at every moment, and the
// shape of the track, for the 3D view on the hurdles card (js/components/hurdles-pov.js).

export const DISTANCE = 400;

// Joseph's own times at each hurdle in this race, as [meters, seconds]. The same numbers
// are in public/data/acc-2025-400mh-splits.csv (a test compares them).
export const SPLITS = Object.freeze([
  [0, 0],
  [45, 6.09],
  [80, 10.23],
  [115, 14.33],
  [150, 18.49],
  [185, 22.78],
  [220, 27.27],
  [255, 31.89],
  [290, 36.59],
  [325, 41.45],
  [360, 46.26],
  [400, 52.17],
]);

export const FINISH_TIME = SPLITS.at(-1)[1];
export const HURDLES = Object.freeze(SPLITS.slice(1, -1).map(([meters]) => meters));

// Speeds at each split for a curve that never runs backward (Fritsch-Carlson), starting
// from the first hurdle, which is reached at full speed.
const pace = SPLITS.slice(1).map(([m, s], i) => (m - SPLITS[i][0]) / (s - SPLITS[i][1]));
const speeds = SPLITS.map((_, i) => {
  if (i <= 1) return pace[1];
  if (i === pace.length) return pace.at(-1);
  const [before, after] = [SPLITS[i][1] - SPLITS[i - 1][1], SPLITS[i + 1][1] - SPLITS[i][1]];
  const [a, b] = [2 * after + before, after + 2 * before];
  return (a + b) / (a / pace[i - 1] + b / pace[i]);
});

// Out of the blocks the speed climbs from nothing and levels off at that of the first
// hurdle. `LAG` is how quickly, chosen so that hurdle comes at its recorded time.
const [FIRST, FIRST_TIME] = SPLITS[1];
const LAG = (() => {
  const lost = FIRST_TIME - FIRST / speeds[1];
  let lag = lost;
  for (let i = 0; i < 40; i++) lag = lost / (1 - Math.exp(-FIRST_TIME / lag));
  return lag;
})();

// Meters run after `seconds` of the race: exact at each hurdle, smooth in between. Past
// the line it carries on at the last speed.
export function metersAt(seconds) {
  if (seconds <= 0) return 0;
  if (seconds >= FINISH_TIME) return DISTANCE + (seconds - FINISH_TIME) * speeds.at(-1);
  if (seconds < FIRST_TIME) return speeds[1] * (seconds - LAG * (1 - Math.exp(-seconds / LAG)));
  const next = SPLITS.findIndex(([, s]) => s > seconds);
  const [[m0, s0], [m1, s1]] = [SPLITS[next - 1], SPLITS[next]];
  const h = s1 - s0;
  const u = (seconds - s0) / h;
  const v = 1 - u;
  return (
    m0 * v * v * (1 + 2 * u) +
    m1 * u * u * (3 - 2 * u) +
    h * u * v * (speeds[next - 1] * v - speeds[next] * u)
  );
}

// A standard 400 m track, in meters, with the middle of the infield at (0, 0): two 84.39 m
// straights joined by bends of 36.50 m to the inner edge, and lanes 1.22 m wide. The race
// runs counterclockwise and ends at the right end of the bottom straight. Lanes count
// from 0 at the inside.
export const STRAIGHT = 84.39;
export const EDGE = 36.5;
export const LANE = 1.22;
export const LANES = 8;

// Each lane is measured along a line a little out from its inner edge, and outer lanes
// start further round the bend, so that everyone runs 400 m.
const lineOf = (lane) => EDGE + lane * LANE + (lane ? 0.2 : 0.3);
const lapOf = (lane) => 2 * STRAIGHT + 2 * Math.PI * lineOf(lane);
export const stagger = (lane) => lapOf(lane) - DISTANCE;

// The middle of a lane after `meters` of the race, and the heading there, in radians.
export function placeAt(meters, lane) {
  const line = lineOf(lane);
  const middle = EDGE + (lane + 0.5) * LANE;
  const half = STRAIGHT / 2;
  const bend = Math.PI * line;
  const lap = lapOf(lane);
  const s = (((meters + stagger(lane)) % lap) + lap) % lap;
  const turn = (centerX, angle) => ({
    x: centerX + middle * Math.cos(angle),
    y: middle * Math.sin(angle),
    heading: angle + Math.PI / 2,
  });
  if (s < bend) return turn(half, s / line - Math.PI / 2);
  if (s < bend + STRAIGHT) return { x: half - (s - bend), y: middle, heading: Math.PI };
  if (s < 2 * bend + STRAIGHT) return turn(-half, (s - bend - STRAIGHT) / line + Math.PI / 2);
  return { x: -half + (s - 2 * bend - STRAIGHT), y: -middle, heading: 2 * Math.PI };
}
