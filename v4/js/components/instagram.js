// The homepage Instagram stack: posts piled like prints, newest on top.
// Arrows, Left/Right keys and a sideways swipe move through them. Each print's
// resting place comes from its data-depth (0 on top, 1 just under, 2 for the
// rest) in home.css; this file only animates the one print that changes place.
// Without JavaScript the newest post shows on top and the rest sit under it.

// Two ways to move a print, chosen with data-motion on the stack:
// "toss": the top print swings out to the side, then tucks in under the pile.
// "glide": the top print slides off and fades; the next one settles forward,
// and the old print fades in again at the back of the pile.
const MOTIONS = {
  toss: { duration: 760, others: '0.5s cubic-bezier(0.22, 0.8, 0.3, 1) 0.1s' },
  glide: { duration: 640, others: '0.45s cubic-bezier(0.22, 0.8, 0.3, 1)' },
};

export function mountInstagramCarousel(card) {
  if (!card) return;
  const slides = [...card.querySelectorAll('[data-instagram-slide]')];
  if (slides.length < 2) return;
  const status = card.querySelector('[data-instagram-status]');
  const motion = MOTIONS[card.dataset.motion] ? card.dataset.motion : 'toss';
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

  // The transform a print rests at for its current data-depth.
  function restingPose(print) {
    print.style.transition = 'none';
    const pose = getComputedStyle(print).transform;
    return pose === 'none' ? 'translate(0, 0)' : pose;
  }

  function settle(print) {
    print.style.transition = '';
    slides.forEach((slide) => (slide.style.transition = ''));
    render();
  }

  function play(print, frames, timing, onDone) {
    const animation = print.animate(frames, timing);
    running.push(animation);
    animation.onfinish = () => {
      running = running.filter((a) => a !== animation);
      onDone?.();
    };
    return animation;
  }

  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  function toss(print, step) {
    const from = restingPose(print);
    const swap = step > 0 ? 'down' : 'up';
    index = (index + step + n) % n;
    render();
    const to = restingPose(print);
    const far = 'translate(112%, -3%) rotate(8deg)';
    const { duration } = MOTIONS.toss;
    // Keep the print above the pile on the way out, and switch layers only at
    // the far point, where it no longer overlaps the other prints.
    print.style.zIndex = swap === 'down' ? String(n + 1) : '0';
    play(
      print,
      [
        { transform: from, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)' },
        { transform: far, offset: 0.5, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
        { transform: to },
      ],
      { duration },
      () => settle(print),
    );
    later(() => (print.style.zIndex = swap === 'down' ? '0' : String(n + 1)), duration / 2);
  }

  function glide(print, step) {
    const { duration } = MOTIONS.glide;
    const away = 'translate(-26%, 0) rotate(-4deg)';
    if (step > 0) {
      // The top print slides off and fades; the next print settles forward.
      const from = restingPose(print);
      index = (index + 1) % n;
      render();
      const to = restingPose(print);
      print.style.zIndex = String(n + 1);
      play(
        print,
        [
          { transform: from, opacity: 1, offset: 0, easing: 'cubic-bezier(0.4, 0, 1, 1)' },
          { transform: away, opacity: 0, offset: 0.45 },
          { transform: to, opacity: 0, offset: 0.5, easing: 'ease-out' },
          { transform: to, opacity: 1 },
        ],
        { duration },
        () => settle(print),
      );
      later(() => (print.style.zIndex = '0'), duration / 2);
    } else {
      // The bottom print fades out at the back and slides in on top.
      const from = restingPose(print);
      index = (index - 1 + n) % n;
      render();
      const to = restingPose(print);
      print.style.zIndex = '0';
      play(
        print,
        [
          { transform: from, opacity: 1, offset: 0, easing: 'ease-in' },
          { transform: from, opacity: 0, offset: 0.3 },
          { transform: away, opacity: 0, offset: 0.31, easing: 'cubic-bezier(0, 0, 0.2, 1)' },
          { transform: to, opacity: 1 },
        ],
        { duration },
        () => settle(print),
      );
      later(() => (print.style.zIndex = String(n + 1)), duration * 0.3);
    }
  }

  function move(step) {
    // A new press finishes any motion still playing, so presses never pile up.
    timers.forEach(clearTimeout);
    timers = [];
    running.forEach((animation) => animation.finish());
    const print = step > 0 ? slides[index] : slides[(index - 1 + n) % n];
    if (still || !print.animate) {
      index = (index + step + n) % n;
      render();
      return;
    }
    slides.forEach((slide) => {
      if (slide !== print) slide.style.transition = `transform ${MOTIONS[motion].others}`;
    });
    (motion === 'glide' ? glide : toss)(print, step);
  }

  card.querySelector('[data-instagram-prev]').addEventListener('click', () => move(-1));
  card.querySelector('[data-instagram-next]').addEventListener('click', () => move(1));
  card.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  // Swipe on touch screens; a swipe never opens the post.
  let startX = null;
  let swiped = false;
  card.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse') return;
    startX = event.clientX;
    swiped = false;
  });
  card.addEventListener('pointerup', (event) => {
    if (startX === null) return;
    const dx = event.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) {
      swiped = true;
      move(dx < 0 ? 1 : -1);
    }
  });
  card.addEventListener(
    'click',
    (event) => {
      if (swiped && event.target.closest('[data-instagram-slide]')) event.preventDefault();
      swiped = false;
    },
    true,
  );

  card.querySelectorAll('[data-instagram-controls]').forEach((control) => {
    control.hidden = false;
  });
  card.classList.add('is-ready');
  render();
}
