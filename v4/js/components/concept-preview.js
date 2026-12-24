import { graticule, rim, shade } from '../concept-space/globe.js';
import { pauseButton } from './pause-button.js';

// The Concept Space card in Education. Its points were placed at build time with the
// reader's own layout; here they only turn slowly. The globe starts drawing once the
// card is near the viewport, pauses off screen, and stays still for reduced motion.

const SPIN = 0.00012; // radians per millisecond, about one turn a minute

export function readPoints(json) {
  const { p = [], e = [] } = JSON.parse(json);
  const points = [];
  for (let i = 0; i + 6 < p.length; i += 7) {
    const [x, y, z, l, c, h, count] = p.slice(i, i + 7);
    points.push({
      x: x / 1000,
      y: y / 1000,
      z: z / 1000,
      color: c < 0 ? '#b8c5d6' : `oklch(${l}% ${c / 1000} ${h})`,
      radius: count ? 1 + 0.45 * Math.sqrt(count) : 0.8,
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
  const circle = { x: size / 2, y: size / 2, r: size * 0.44 };
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let yaw = -0.5;
  let last = 0;
  let frame = 0;
  let visible = false;
  let paused = false;

  function draw() {
    const rotate = turner(yaw);
    const view = globe.points.map(rotate);
    ctx.clearRect(0, 0, size, size);
    shade(ctx, circle);
    graticule(ctx, circle, rotate);
    ctx.lineWidth = 0.6;
    for (const [a, b] of globe.edges) {
      const p = view[a],
        q = view[b];
      if (p.z < 0 || q.z < 0) continue;
      ctx.globalAlpha = 0.32 * Math.min(1, 0.1 + Math.min(p.z, q.z) * 2.7);
      ctx.strokeStyle = globe.points[a].color;
      ctx.beginPath();
      ctx.moveTo(circle.x + p.x * circle.r, circle.y + p.y * circle.r);
      ctx.lineTo(circle.x + q.x * circle.r, circle.y + q.y * circle.r);
      ctx.stroke();
    }
    const order = view.map((p, i) => i).filter((i) => view[i].z > 0);
    order.sort((a, b) => view[a].z - view[b].z);
    for (const i of order) {
      const p = view[i];
      ctx.globalAlpha = Math.min(1, 0.08 + 2.2 * p.z);
      ctx.fillStyle = globe.points[i].color;
      ctx.beginPath();
      ctx.arc(
        circle.x + p.x * circle.r,
        circle.y + p.y * circle.r,
        globe.points[i].radius,
        0,
        2 * Math.PI,
      );
      ctx.fill();
    }
    rim(ctx, circle);
    ctx.globalAlpha = 1;
  }

  function tick(time) {
    frame = 0;
    if (last) yaw += Math.min(50, time - last) * SPIN;
    last = time;
    draw();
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
