// The homepage Instagram stack: posts piled like prints, newest on top.
// Visitors can drag the top print and fling it; it swings out and tucks in at
// the back of the pile. Arrows and Left/Right keys do the same toss. A short
// drag springs back. Each print keeps its own tilt and offset (--rot, --x, --y,
// first set per post in home.js), and a thrown print lands at a new angle, so
// the pile looks a little different after every toss. Only the print that
// moves is animated. Without JavaScript the newest post shows on top.

const TOSS_MS = 760;
const FLING_DISTANCE = 90; // px dragged that counts as a fling
const FLING_SPEED = 0.45; // px per ms at release that counts as a fling
const CLICK_SLOP = 6; // px moved before a press stops being a click

export function mountInstagramCarousel(card) {
  if (!card) return;
  const deck = card.querySelector('.ig-deck');
  const slides = [...card.querySelectorAll('[data-instagram-slide]')];
  if (slides.length < 2) return;
  const status = card.querySelector('[data-instagram-status]');
  const n = slides.length;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index = 0;
  let running = [];
  let timers = [];

  function render() {
    slides.forEach((slide, i) => {
      const depth = (i - index + n) % n;
      slide.dataset.depth = String(Math.min(depth, 2));
      slide.style.zIndex = String(n - depth);
      slide.tabIndex = depth === 0 ? 0 : -1;
      slide.setAttribute('aria-hidden', depth === 0 ? 'false' : 'true');
    });
    status.textContent = `Post ${index + 1} of ${n}, ${slides[index].dataset.postDate}.`;
  }

  // A new resting angle and offset for a print, never too close to the angle
  // of the print it lands next to, so its edges show.
  function reshuffle(print, neighbour) {
    const near = parseFloat(neighbour.style.getPropertyValue('--rot')) || 0;
    let rot = (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 3.3);
    if (Math.abs(rot - near) < 2.5) rot = -rot;
    print.style.setProperty('--rot', `${rot.toFixed(1)}deg`);
    print.style.setProperty('--x', `${Math.round((Math.random() * 2 - 1) * 6)}px`);
    print.style.setProperty('--y', `${Math.round((Math.random() * 2 - 1) * 5)}px`);
  }

  // The transform a print rests at, from its own tilt and offset.
  function restingPose(print) {
    print.style.transition = 'none';
    const saved = print.style.transform;
    print.style.transform = '';
    const pose = getComputedStyle(print).transform;
    print.style.transform = saved;
    return pose === 'none' ? 'translate(0px, 0px)' : pose;
  }

  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  function stopMotion() {
    timers.forEach(clearTimeout);
    timers = [];
    running.forEach((animation) => animation.finish());
  }

  function play(print, frames, duration) {
    const animation = print.animate(frames, { duration });
    running.push(animation);
    animation.onfinish = () => {
      running = running.filter((a) => a !== animation);
      print.style.transition = '';
      render();
    };
  }

  // Swing a print out to one side and into its new place. `from` is where it
  // starts (its resting pose, or wherever a drag left it), `side` is +1 for
  // right and -1 for left, and `speed` shortens the swing after a fast fling.
  function toss(step, { from, side = 1, speed = 0 } = {}) {
    stopMotion();
    const print = step > 0 ? slides[index] : slides[(index - 1 + n) % n];
    const goingBack = step > 0;
    const start = still || !print.animate ? null : from || restingPose(print);
    index = (index + step + n) % n;
    // Landing at the back it sits under the print now second from the bottom;
    // coming to the top it sits over the new second print.
    reshuffle(print, slides[goingBack ? (index + n - 2) % n : (index + 1) % n]);
    render();
    print.style.transform = '';
    if (!start) return;
    const end = restingPose(print);
    const far = `translate(${side * 112}%, -3%) rotate(${side * 8}deg)`;
    const duration = Math.round(Math.max(480, TOSS_MS - speed * 260));
    // Stay above the pile on the way out and switch layers only at the far
    // point, where the print no longer overlaps the others.
    print.style.zIndex = goingBack ? String(n + 1) : '0';
    play(
      print,
      [
        { transform: start, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' },
        { transform: far, offset: 0.5, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
        { transform: end },
      ],
      duration,
    );
    later(() => (print.style.zIndex = goingBack ? '0' : String(n + 1)), duration / 2);
  }

  function springBack(print, from) {
    print.style.transform = '';
    if (still || !print.animate) return;
    play(
      print,
      [
        { transform: from, easing: 'cubic-bezier(0.34, 1.4, 0.5, 1)' },
        { transform: restingPose(print) },
      ],
      420,
    );
  }

  card.querySelector('[data-instagram-prev]').addEventListener('click', () => toss(-1));
  card.querySelector('[data-instagram-next]').addEventListener('click', () => toss(1));
  card.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    toss(event.key === 'ArrowLeft' ? -1 : 1);
  });

  // Drag the top print. It follows the pointer and tilts with it; let go far
  // or fast enough and it is flung to the back, otherwise it springs back.
  let drag = null;
  let moved = false;

  deck.addEventListener('dragstart', (event) => event.preventDefault());
  deck.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const print = event.target.closest('[data-instagram-slide]');
    if (!print || print !== slides[index]) return;
    stopMotion();
    moved = false;
    drag = { print, id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, dy: 0 };
    drag.trail = [{ x: event.clientX, t: event.timeStamp }];
  });
  // Follow the pointer anywhere on the page, so a quick throw that leaves the
  // pile still counts.
  window.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    drag.dx = event.clientX - drag.x;
    drag.dy = event.clientY - drag.y;
    if (!moved) {
      if (Math.hypot(drag.dx, drag.dy) < CLICK_SLOP) return;
      // A mostly vertical move on a touch screen is a page scroll, not a drag.
      if (event.pointerType !== 'mouse' && Math.abs(drag.dy) > Math.abs(drag.dx)) {
        drag = null;
        return;
      }
      moved = true;
      drag.print.style.transition = 'none';
      card.classList.add('is-dragging');
    }
    drag.trail.push({ x: event.clientX, t: event.timeStamp });
    if (drag.trail.length > 6) drag.trail.shift();
    const lift = drag.dy * 0.35;
    drag.print.style.transform = `translate(calc(var(--x) + ${drag.dx}px), calc(var(--y) + ${lift}px)) rotate(calc(var(--rot) + ${drag.dx * 0.06}deg))`;
  });
  function release(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const { print, dx, trail } = drag;
    drag = null;
    card.classList.remove('is-dragging');
    if (!moved) return;
    const first = trail[0];
    const last = trail[trail.length - 1];
    const speed = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
    const from = getComputedStyle(print).transform;
    const flung = Math.abs(dx) > FLING_DISTANCE || Math.abs(speed) > FLING_SPEED;
    if (flung) {
      const side = (Math.abs(speed) > FLING_SPEED ? speed : dx) < 0 ? -1 : 1;
      toss(1, { from, side, speed: Math.min(Math.abs(speed), 1.5) });
    } else {
      springBack(print, from);
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  // A drag never opens the post; a plain click still does.
  deck.addEventListener(
    'click',
    (event) => {
      if (moved) event.preventDefault();
      moved = false;
    },
    true,
  );

  card.querySelectorAll('[data-instagram-controls]').forEach((control) => {
    control.hidden = false;
  });
  card.classList.add('is-ready');
  render();
}
