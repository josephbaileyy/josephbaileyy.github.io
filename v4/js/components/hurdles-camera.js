// What the runner's eyes do during the race, for hurdles-pov.js. The distance comes from
// Joseph's recorded times; how the head moves is drawn, and kept gentler than a real head
// so the view is easy to watch.

import { DISTANCE, FINISH_TIME, HURDLES, metersAt, placeAt } from '../../content/hurdles-race.js';

// Joseph's lane in this race isn't in the site's records, so this is just a middle one.
export const LANE_SHOWN = 3;

const STANDING = 1.62; // eye height while running, in meters
const CROUCHED = 0.62; // and in the blocks
const RISE = 0.26; // how far the eyes climb over a hurdle
const TAKEOFF = 2.4; // meters before a hurdle that the runner leaves the ground
const LANDING = 1.8; // and meters after it that the runner lands
const COAST_TIME = 1.3; // seconds, roughly, to slow down after the line
const COAST = COAST_TIME * (metersAt(FINISH_TIME + 1) - DISTANCE);
const GLANCE = 8; // meters over which the view dips toward a hurdle, and rises again
const GLANCE_AHEAD = 2; // meters before the hurdle that it is lowest
const clamp = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

// 0 on the ground, 1 at the top of the jump.
export function flightAt(meters) {
  for (const at of HURDLES) {
    if (meters <= at - TAKEOFF || meters >= at + LANDING) continue;
    const u = (meters - at + TAKEOFF) / (TAKEOFF + LANDING);
    return Math.sin(Math.PI * u) ** 1.4;
  }
  return 0;
}

// The view dips slowly toward each hurdle and back up, 0 to 1, so the bar is seen going under.
function glanceAt(meters) {
  const nearest = Math.min(...HURDLES.map((at) => Math.abs(meters - at + GLANCE_AHEAD)));
  return Math.cos((Math.PI / 2) * clamp(nearest / GLANCE)) ** 2;
}

export function cameraAt(seconds) {
  // After the line the runner slows down over a few meters.
  const past = Math.max(0, seconds - FINISH_TIME);
  const meters = past
    ? DISTANCE + COAST * (1 - Math.exp(-past / COAST_TIME))
    : metersAt(seconds);
  const here = placeAt(meters, LANE_SHOWN);
  // Look where the track is going, averaged over the next stretch so bends begin softly.
  let turn = 0;
  let lean = 0;
  const looks = [2, 4, 6, 8, 10, 12];
  looks.forEach((d) => {
    turn += wrap(placeAt(meters + d, LANE_SHOWN).heading - here.heading) / looks.length;
    lean +=
      wrap(
        placeAt(meters + d - 5, LANE_SHOWN).heading - placeAt(meters + d - 9, LANE_SHOWN).heading,
      ) / looks.length;
  });
  const up = smooth(clamp(meters / 14)); // rising out of the blocks
  const flight = flightAt(meters);
  const stride = clamp(meters / 6) * (1 - clamp(flight * 3));
  const step = (meters / 2.3) * Math.PI;
  const eye = [
    here.x,
    here.y,
    CROUCHED + (STANDING - CROUCHED) * up + RISE * flight + 0.022 * stride * Math.cos(2 * step),
  ];
  return {
    meters,
    eye,
    heading: here.heading + turn,
    pitch: -0.1 - 0.05 * (1 - up) - 0.11 * glanceAt(meters),
    roll: -lean * 0.22 + 0.0035 * stride * Math.sin(step),
  };
}
