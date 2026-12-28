// Where the AM CVn animation ends: a circle opens at the start of the finished curve, onto
// the star itself in 3D, and fills the card. The curve comes along to the bottom, and a dot
// runs along it, swelling as the light does. It goes on for as long as it is on screen, with a
// button to pause it.
//
// The 3D view is a film of one cycle of the light that joins up with itself. It is drawn
// frame by frame by scripts/amcvn-film/, whose README says what in it is measured, simulated
// or chosen.
//
// Nothing fades: edges move. Where the film can't play the card ends on the curve instead.

import { pauseButton } from './pause-button.js';

const FILM = './img/research/amcvn.mp4';

const SVG_NS = 'http://www.w3.org/2000/svg';
const CARD = { width: 480, height: 280 };
const VIEW = { x: 240, y: 105 }; // the middle of the disc in the film
const TRACK = { left: 60, right: 420, top: 228, bottom: 246 }; // where the curve comes to rest
const FIRST = 13; // radius of the circle when it shows the star
const WHOLE = 330; // radius at which it is wider than the card

const APPEAR = 400; // ms for the circle to show the star
const HOLD = 350; // ms on it
const OPEN = 2600; // ms for the circle to open and the star to come near
export const FINALE = APPEAR + HOLD + OPEN;
const SMALL = 0.125; // size of the film then
const CAPTION = 'An illustration with exaggerated features.';

const clamp = (u) => Math.max(0, Math.min(1, u));
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const mix = (a, b, u) => a + (b - a) * u;
const grow = (a, b, u) => a * (b / a) ** u;

const make = (name, attributes = {}, ...children) => {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
  node.append(...children);
  return node;
};

// How far the circle has opened, and how large the film is in it, `near` of the way through.
export const opening = (near) => {
  const radius = grow(FIRST, WHOLE, near);
  const least = Math.min(1, radius / (VIEW.y - 3)); // any smaller and its top edge would show
  return { radius, size: Math.max(least, 1 - (1 - SMALL) * (1 - near) ** 3) };
};

// Gives the film, ready to play from its start. Fails where it can't play by itself, as when
// a phone is saving power.
export async function loadFinale() {
  const reply = await fetch(FILM);
  if (!reply.ok) throw new Error('no film');
  const film = document.createElement('video');
  film.muted = true;
  film.loop = true;
  film.playsInline = true;
  film.disablePictureInPicture = true;
  film.src = URL.createObjectURL(await reply.blob());
  await film.play();
  film.pause();
  film.currentTime = 0;
  return film;
}

// svg: the still figure, fit: its fitted curve's polyline, film: what loadFinale gives.
export function createFinale(svg, fit, film) {
  const frame = svg.parentElement;
  const curve = fit
    .getAttribute('points')
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number));
  const heights = curve.map(([, y]) => y);
  const [high, low] = [Math.min(...heights), Math.max(...heights)];
  const [left, right] = [curve[0][0], curve.at(-1)[0]];
  const heightAt = (cycle) => {
    const place = (cycle - Math.floor(cycle)) * (curve.length - 1);
    const i = Math.min(Math.floor(place), curve.length - 2);
    return mix(heights[i], heights[i + 1], place - i);
  };

  const box = document.createElement('div');
  box.className = 'amcvn-view';
  box.setAttribute('aria-hidden', 'true');
  film.pause();
  film.currentTime = 0;
  film.style.transformOrigin = `${(100 * VIEW.x) / CARD.width}% ${(100 * VIEW.y) / CARD.height}%`;
  const track = make('polyline', { points: fit.getAttribute('points') });
  const pen = make('circle', { r: 3.6 });
  const glow = make('circle', { class: 'amcvn-glow' }); // round the dot, larger the brighter it is
  const ring = make('circle', { class: 'amcvn-ring' });
  const words = make('text', { x: CARD.width / 2, y: 268, 'text-anchor': 'middle' });
  words.textContent = CAPTION;
  const over = make(
    'svg',
    { viewBox: `0 0 ${CARD.width} ${CARD.height}` },
    track,
    glow,
    pen,
    words,
    ring,
  );
  box.append(film, over);

  let scale = 1; // screen pixels per unit of the card
  let start = { x: 0, y: 0, k: 1 }; // how the still figure sits in the card
  const place = () => {
    const edge = frame.getBoundingClientRect();
    const matrix = svg.getScreenCTM();
    scale = frame.clientWidth / CARD.width;
    start = {
      x: (matrix.e - edge.left - frame.clientLeft) / scale,
      y: (matrix.f - edge.top - frame.clientTop) / scale,
      k: matrix.a / scale,
    };
  };

  // `open` is how far the circle has opened, `shown` how much of it there is before that.
  let now = { open: 0, shown: 0 };
  function draw() {
    const { open, shown } = now;
    const settle = ease(clamp((open - 0.25) / 0.75));
    // The curve goes from where the still figure has it to the bottom of the card.
    const [kx, ky] = [
      mix(start.k, (TRACK.right - TRACK.left) / (right - left), settle),
      mix(start.k, (TRACK.bottom - TRACK.top) / (low - high), settle),
    ];
    const x0 = mix(start.x + left * start.k, TRACK.left, settle) - left * kx;
    const y0 = mix(start.y + high * start.k, TRACK.top, settle) - high * ky;
    track.setAttribute('transform', `matrix(${[kx, 0, 0, ky, x0, y0].map((v) => v.toFixed(4))})`);
    const along = film.duration ? film.currentTime / film.duration : 0;
    const height = heightAt(along);
    const bright = ((low - height) / (low - high)) * settle;
    [pen, glow].forEach((dot) => {
      dot.setAttribute('cx', (x0 + mix(left, right, along) * kx).toFixed(2));
      dot.setAttribute('cy', (y0 + height * ky).toFixed(2));
    });
    pen.setAttribute('r', (3.6 + 2 * bright).toFixed(2));
    glow.setAttribute('r', (3.6 + 9 * bright).toFixed(2));

    const near = ease(open);
    const from = { x: start.x + left * start.k, y: start.y + heights[0] * start.k };
    const middle = { x: mix(from.x, VIEW.x, near), y: mix(from.y, VIEW.y, near) };
    const { radius: opened, size } = opening(near);
    const radius = open > 0 ? opened : FIRST * shown;
    const whole = open >= 1;
    box.style.clipPath = whole
      ? 'none'
      : `circle(${(radius * scale).toFixed(1)}px at ${(middle.x * scale).toFixed(1)}px ${(middle.y * scale).toFixed(1)}px)`;
    ring.setAttribute('visibility', whole ? 'hidden' : 'visible');
    ring.setAttribute('cx', middle.x.toFixed(2));
    ring.setAttribute('cy', middle.y.toFixed(2));
    ring.setAttribute('r', Math.max(0, radius - 0.9).toFixed(2));
    [pen, glow].forEach((dot) =>
      dot.setAttribute('visibility', open > 0.15 ? 'visible' : 'hidden'),
    );
    film.style.transform = whole
      ? 'none'
      : `translate(${((middle.x - VIEW.x) * scale).toFixed(1)}px, ${((middle.y - VIEW.y) * scale).toFixed(1)}px) scale(${size.toFixed(4)})`;
  }

  const settle = () => {
    place();
    draw();
  };
  svg.after(box);
  settle();
  const sizes = new ResizeObserver(settle);
  sizes.observe(frame);

  // Once open it runs by itself while it is on screen.
  let raf = 0;
  let seen = true;
  let paused = false;
  let live = false;
  const run = () => {
    draw();
    raf = requestAnimationFrame(run);
  };
  const play = () => film.play().catch(() => {});
  const go = () => {
    if (!live || !seen || paused || raf) return;
    play();
    raf = requestAnimationFrame(run);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    film.pause();
  };
  const sight = new IntersectionObserver((entries) => {
    seen = entries.at(-1).isIntersecting;
    if (seen) go();
    else if (live) stop();
  });
  sight.observe(frame);
  const button = pauseButton('3D view of AM CVn', (held) => {
    paused = held;
    if (held) stop();
    else go();
  });

  return {
    // One moment of the opening.
    frame(ms) {
      now = {
        open: clamp((ms - APPEAR - HOLD) / OPEN),
        shown: ease(clamp(ms / APPEAR)),
      };
      if (now.open > 0 && film.paused) play();
      draw();
    },
    live() {
      now = { open: 1, shown: 1 };
      live = true;
      frame.classList.add('is-space');
      box.after(button);
      go();
    },
    destroy() {
      live = false;
      stop();
      sizes.disconnect();
      sight.disconnect();
      frame.classList.remove('is-space');
      button.remove();
      box.remove();
    },
  };
}
