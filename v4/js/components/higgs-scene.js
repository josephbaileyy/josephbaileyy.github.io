// The Higgs factory card's event in three dimensions: two beams of light meeting, the
// particles from a pair of Higgs bosons, the extra collisions (pileup) around them, and the
// low angles that the cut removes. content/higgs-event.js draws its last moment as the
// still figure, and pileup-cut.js draws the moments before it, so the two always agree.
//
// An explanation, not simulated data. From the SLAC poster
// (public/papers/xcc-pileup-poster.pdf): the collider makes Higgs bosons by colliding
// photons, a pair of them gives four leading jets, there are about seven extra collisions
// per crossing (6.81 on average), what they make crowds towards the beam but not only
// there, and the cut removes |cos θ| > 0.8.

export const VIEW = { width: 480, height: 280 };
const MIDDLE = { x: 236, y: 146 }; // where the beams meet in the picture
const REACH = 104; // units in the picture for one in the scene
const DISTANCE = 4.3; // from the camera to the collision; closer looks deeper
const TILT = 0.33; // how far the camera looks down, in radians
export const TURN = { from: -0.3, to: 0.66 }; // how far round the beam's middle it stands

const PAPER = [246, 237, 220];
const OCEAN = [43, 93, 134];
const CORAL = [184, 81, 58];
const LIGHT = [169, 117, 31];
const HALF = Math.acos(0.8); // the cut's angle from the beam

const clamp = (u) => Math.max(0, Math.min(1, u));
const add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]);
const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
const unit = (a) => add([0, 0, 0], a, 1 / Math.hypot(...a));
// A direction from its angle to the beam, which lies along x, and its angle round it.
const towards = (theta, round) => [
  Math.cos(theta),
  Math.sin(theta) * Math.cos(round),
  Math.sin(theta) * Math.sin(round),
];

// The same "random" numbers every time.
function dice(seed) {
  let state = seed;
  return (low = 0, high = 1) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return low + ((t ^ (t >>> 14)) >>> 0) * 2 ** -32 * (high - low);
  };
}

const range = (n) => Array.from({ length: n }, (_, i) => i);
const roll = dice(9);

// Four sprays of particles, two from each Higgs boson.
const JETS = [
  [1.95, 0.42],
  [1.2, 6.0],
  [1.28, 3.5],
  [2.0, 2.45],
];
const jetTracks = JETS.flatMap(([theta, round], j) =>
  range(7).map((i) => {
    const off = 0.2 * Math.sqrt(i / 6);
    const side = i * 2.4 + j;
    const way = towards(
      theta + off * Math.cos(side),
      round + (off * Math.sin(side)) / Math.sin(theta),
    );
    const length = i ? roll(0.78, 1.08) : 1.12;
    return range(5).map((k) => way.map((v) => (v * length * k) / 4));
  }),
);

// Seven extra collisions along the beam. Most of their soft, bent tracks stay close to it.
const SPOTS = [-0.52, -0.36, -0.19, 0.13, 0.26, 0.4, 0.55];
const pileTracks = SPOTS.flatMap((x, spot) =>
  range(5).map((i) => {
    const low = i < 4 && (spot + i) % 4 > 0;
    const side = roll() < 0.5 + 0.6 * x ? 1 : -1;
    const angle = Math.acos(side * (low ? roll(0.85, 0.985) : roll(0.05, 0.68)));
    const way = towards(angle, roll(0, 2 * Math.PI));
    const end = way.map((v) => v * roll(0.94, 0.96) * (low ? 1.05 : 0.95));
    const start = [x, 0, 0];
    const bend = unit(cross(add(end, start, -1), [0.2, 0.3, 1]));
    const bow = roll(0.1, 0.34) * (roll() < 0.5 ? -1 : 1);
    const path = range(11).map((k) => {
      const u = k / 10;
      return add(add(start, add(end, start, -1), u), bend, bow * u * (1 - u));
    });
    return { path, spot, cut: low ? [Math.abs(x), Math.abs(end[0])] : null };
  }),
);

// Each beam is a wave that comes in from its side and goes flat where the two meet.
const BEAM = 1.86;
const beams = [-1, 1].map((side) =>
  range(193).map((k) => {
    const x = BEAM * (1 - k / 192);
    const height = 0.036 * Math.min(1, x / 0.12);
    return [side * x, height * Math.sin(((BEAM - x) / 0.155) * 2 * Math.PI), 0];
  }),
);

const FULL = 2 * Math.PI;
const list = (points) => points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

// The event at one moment, as shapes to draw in order, from the farthest to the nearest.
//   turn   how far round the camera stands, in radians
//   beam, jets, edge   how much of the beams, the jets and the cut is there, from 0 to 1
//   spot(k), track(k)  the same for an extra collision and what comes from it
export function draw({ turn, beam, hit, jets, edge, spot, track }) {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const [down, level] = [Math.sin(TILT), Math.cos(TILT)];
  const view = ([x, y, z]) => {
    const right = x * cos - z * sin;
    const back = x * sin + z * cos;
    const near = y * down + back * level;
    const size = DISTANCE / (DISTANCE - near);
    const up = y * level - back * down;
    return [MIDDLE.x + right * REACH * size, MIDDLE.y - up * REACH * size, size, near];
  };
  // What is farther away is paler and thinner.
  const shade = (colour, near) => {
    const far = 0.62 * clamp((0.55 - near) / 1.5);
    return `rgb(${colour.map((v, i) => Math.round(v + (PAPER[i] - v) * far)).join(' ')})`;
  };
  const shapes = [];
  const none = { d: '', fill: 'none', near: 0 };

  // A track from one point along its length to another, thicker where it is nearer.
  const tube = (path, colour, thick, from, to, extra, swell = 2.4) => {
    if (to - from < 0.004) return none;
    const last = path.length - 1;
    const at = (u) => {
      const k = Math.min(last - 1, Math.floor(u * last));
      return add(path[k], add(path[k + 1], path[k], -1), u * last - k);
    };
    const inner = path.slice(Math.floor(from * last) + 1, Math.ceil(to * last));
    const seen = [at(from), ...inner, at(to)].map(view);
    const sides = seen.map(([x, y, size], i) => {
      const [a, b] = [seen[Math.max(0, i - 1)], seen[Math.min(seen.length - 1, i + 1)]];
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const half = (thick * size ** swell) / 2;
      const [nx, ny] = [(-(b[1] - a[1]) / run) * half, ((b[0] - a[0]) / run) * half];
      return [[x + nx, y + ny], [x - nx, y - ny]];
    });
    const near = seen.reduce((sum, p) => sum + p[3], 0) / seen.length;
    const edges = [...sides.map((s) => s[0]), ...sides.map((s) => s[1]).reverse()];
    return { d: `M${list(edges)}Z`, fill: shade(colour, near), near, ...extra };
  };
  const ball = (point, radius, fill, grown, ahead = 0.02) => {
    if (!grown) return none;
    const [x, y, size, near] = view(point);
    const r = (radius * grown * size ** 2).toFixed(2);
    const half = (way) => `a${r} ${r} 0 1 0 ${(way * 2 * r).toFixed(2)} 0`;
    const d = `M${x.toFixed(1)} ${y.toFixed(1)}m-${r} 0${half(1)}${half(-1)}Z`;
    return { d, fill: `url(#xcc-${fill})`, near: near + ahead };
  };

  // The low angles: a cone round the beam on each side, its far wall behind what is
  // inside it and its near wall in front.
  [-1, 1].forEach((side) => {
    const rim = (length, round) =>
      add(
        [side * length * Math.cos(HALF), 0, 0],
        towards(Math.PI / 2, round),
        length * Math.sin(HALF),
      );
    const length = 1.12 * edge;
    const facing = (round) => {
      // Whether the wall's outside faces the camera there.
      const out = add([-side * Math.sin(HALF), 0, 0], towards(Math.PI / 2, round), Math.cos(HALF));
      const eye = [sin * level * DISTANCE, down * DISTANCE, cos * level * DISTANCE];
      return out[0] * eye[0] + out[1] * eye[1] + out[2] * eye[2] > 0;
    };
    // Start where the near wall does, so that each wall is one run of points. The walls
    // share the points where they meet.
    const steps = range(90).map((k) => (k / 90) * FULL);
    const first = steps.find((r) => facing(r) && !facing(r - FULL / 90)) ?? 0;
    const turned = [...steps.map((r) => r + first), first + FULL];
    const met = turned.findIndex((r) => !facing(r));
    const walls = [turned.slice(0, met + 1), turned.slice(met)];
    [true, false].forEach((front) => {
      const run = walls[front ? 0 : 1];
      const wall = edge && run.length > 1;
      const coral = `rgb(${CORAL.join(' ')})`;
      const depth = front ? 0.35 : -0.75;
      shapes.push(
        wall
          ? {
              d: `M${list([view([0, 0, 0]), ...run.map((r) => view(rim(length, r)))])}Z`,
              fill: coral,
              opacity: front ? 0.1 : 0.2,
              near: depth,
            }
          : none,
      );
      [0.4, 0.7, 1].forEach((part) => {
        shapes.push(
          wall
            ? {
                d: `M${list(run.map((r) => view(rim(length * part, r))))}`,
                fill: 'none',
                stroke: coral,
                width: front ? 1.3 : 0.7,
                opacity: (front ? 0.6 : 0.35) * (part === 1 ? 1 : 0.5),
                near: depth,
              }
            : none,
        );
      });
    });
  });

  beams.forEach((path) => shapes.push(tube(path, LIGHT, 1.5, 0, beam, {}, 1.4)));
  jetTracks.forEach((path) => {
    shapes.push(tube(path, OCEAN, 2, 0, jets));
    shapes.push(ball(path[4].map((v) => v * jets), 2.3, 'blue', clamp(jets * 5)));
  });
  pileTracks.forEach(({ path, spot: k, cut }) => {
    const drawn = track(k);
    const passed = cut ? clamp((edge - cut[0]) / (cut[1] - cut[0])) : 0;
    shapes.push(tube(path, CORAL, 1.25, 0, Math.min(drawn, passed), { opacity: 0.3 }));
    shapes.push(tube(path, CORAL, 1.25, passed, drawn));
  });
  SPOTS.forEach((x, k) => shapes.push(ball([x, 0, 0], 2.7, 'red', spot(k))));
  shapes.push(ball([0, 0, 0], 4.4, 'dark', hit, 0.3));

  const [theta, round] = JETS[0];
  return {
    shapes: shapes.sort((a, b) => a.near - b.near),
    // What the labels point at.
    targets: {
      jets: view(towards(theta, round).map((v) => v * 0.86)),
      pileup: view([SPOTS[0], 0, 0]),
      cut: view(add([0.86, 0, 0], towards(Math.PI / 2, 0.5), 0.5)),
    },
  };
}

export const STILL = {
  turn: TURN.to,
  beam: 1,
  hit: 1,
  jets: 1,
  edge: 1,
  spot: () => 1,
  track: () => 1,
};

// What a shape needs on its path, in the still figure and while it moves.
export const attributes = ({ d, fill, opacity = 1, stroke = 'none', width = 0 }) => ({
  d,
  fill,
  opacity: String(opacity),
  stroke,
  'stroke-width': String(width),
});

// `phone` is how far a label moves on phones, where the letters are larger (styles/home.css).
export const LABELS = {
  light: { x: 12, y: 112, words: ['beams of light'], colour: '#8f6118', phone: [-10, -20] },
  jets: {
    x: 12,
    y: 20,
    words: ['particles from the Higgs', ': kept'],
    colour: '#2b5d86',
    from: [112, 26],
  },
  pileup: {
    x: 24,
    y: 264,
    words: ['background collisions'],
    colour: '#b8513a',
    from: [92, 252],
    phone: [0, 5],
  },
  cut: {
    x: 322,
    y: 20,
    words: ['low angles', ': removed'],
    colour: '#b8513a',
    from: [372, 26],
    phone: [-26, 0],
  },
};
export const leader = ([ax, ay], [bx, by]) =>
  `M${ax} ${ay}L${bx.toFixed(1)} ${by.toFixed(1)}`;
