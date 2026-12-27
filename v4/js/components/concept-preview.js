import { graticule, hemisphere, shade } from '../concept-space/globe.js';
import { createPlanet, terrain } from '../concept-space/planet.js';
import { GROUND, SUBJECTS } from '../concept-space/subjects.js';
import { pauseButton } from './pause-button.js';

// The Concept Space card in Education. Its points were placed at build time with the
// reader's own layout; here they only turn slowly. The globe starts drawing once the
// card is near the viewport, pauses off screen, and stays still for reduced motion.

const SPIN = 0.00012; // radians per millisecond, about one turn a minute
// Its edge moves about 8 px a second, so 30 pictures a second look the same as 60. A slow
// phone draws fewer, down to 10, and keeps the rest of its time for scrolling.
const FASTEST = 30; // ms between pictures
const SLOWEST = 100;
const SHARE = 6; // the wait is this many times what one picture took
const STEPS = 48; // pieces per grid line, each at most 8 px long at this size

export function readPoints(json) {
  const { p = [], e = [] } = JSON.parse(json);
  const points = [];
  for (let i = 0; i + 5 < p.length; i += 6) {
    const [x, y, z, group, firm, count] = p.slice(i, i + 6);
    points.push({
      x: x / 1000,
      y: y / 1000,
      z: z / 1000,
      group,
      firm: firm / 100,
      color: SUBJECTS[group].color,
      pale: `color-mix(in oklab, ${SUBJECTS[group].color} 45%, white)`,
      radius: count ? 1 + 0.4 * Math.sqrt(count) : 0.6,
    });
  }
  const edges = [];
  for (let i = 0; i + 1 < e.length; i += 2) {
    if (points[e[i]] && points[e[i + 1]]) edges.push([e[i], e[i + 1]]);
  }
  return { points, edges };
}

// Turn about the vertical axis, then tip the globe slightly toward the viewer.
function turner(yaw, pitch = -0.32) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  return ({ x, y, z }) => {
    const x1 = x * cy + z * sy,
      z1 = z * cy - x * sy;
    return { x: x1, y: y * cp - z1 * sp, z: y * sp + z1 * cp };
  };
}

export function mountConceptPreview(card) {
  const canvas = card?.querySelector('canvas');
  const source = card?.querySelector('[data-concept-globe]');
  if (!canvas || !source || !canvas.getContext) return;
  let globe;
  try {
    globe = readPoints(source.textContent);
  } catch {
    return;
  }
  if (!globe.points.length) return;

  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(size * dpr);
  ctx.scale(dpr, dpr);
  const circle = { x: size / 2, y: size / 2, r: size * 0.44, eye: 3.6 };
  // The ground has its own canvas under the marks, as in the reader.
  const under = canvas.cloneNode();
  const planet = createPlanet(under);
  if (planet) {
    canvas.before(under);
    const raise = terrain(globe.points, GROUND);
    planet.ground(raise((p) => p.firm).pixels);
  }
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let yaw = 1.4;
  let last = 0;
  let frame = 0;
  let visible = false;
  let paused = false;
  let wait = FASTEST;

  function draw() {
    const rotate = turner(yaw);
    const view = globe.points.map(rotate);
    ctx.clearRect(0, 0, size, size);
    ctx.globalAlpha = 1;
    if (planet) {
      const axes = [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ].map(rotate);
      const rest = ['x', 'y', 'z'].flatMap((k) => axes.map((a) => a[k]));
      // At this size the ground needs a little more light than in the reader.
      planet.draw({ width: size, height: size, ratio: dpr, circle, rest, quiet: -0.45 });
    } else {
      shade(ctx, circle);
      graticule(ctx, circle, rotate, STEPS);
    }
    const front = hemisphere(view.entries(), circle);
    const at = new Map(front.map((p) => [p.id, p]));
    ctx.lineWidth = 0.6;
    for (const [a, b] of globe.edges) {
      const p = at.get(a),
        q = at.get(b);
      if (!p || !q) continue;
      ctx.globalAlpha = 0.34 * Math.min(1, 0.1 + Math.min(p.z, q.z) * 2.7);
      ctx.strokeStyle = globe.points[a].color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    for (const p of front) {
      const { pale, radius } = globe.points[p.id];
      ctx.globalAlpha = Math.min(1, 0.08 + 2.2 * p.z);
      ctx.fillStyle = pale;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * p.k * 0.8, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function tick(time) {
    frame = 0;
    if (!last || time - last >= wait) {
      if (last) yaw += Math.min(150, time - last) * SPIN;
      last = time;
      const start = performance.now();
      draw();
      const took = performance.now() - start;
      wait = Math.min(SLOWEST, Math.max(FASTEST, 0.8 * wait + 0.2 * SHARE * took));
    }
    schedule();
  }

  function schedule() {
    if (frame || paused || !visible || reduce?.matches || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  }

  draw();
  card.classList.add('is-drawn');
  if (!('IntersectionObserver' in window)) return;
  new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) schedule();
      else stop();
    },
    { rootMargin: '100px 0px' },
  ).observe(card);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : schedule()));
  const button = pauseButton('turning globe', (value) => {
    paused = value;
    if (paused) stop();
    else schedule();
  });
  button.hidden = Boolean(reduce?.matches);
  canvas.parentElement.after(button);
  reduce?.addEventListener?.('change', () => {
    button.hidden = reduce.matches;
    if (reduce.matches) stop();
    else schedule();
  });
}
