// Slow motion for the unfolding schematic at the top of Research.
//
// One collision appears three times: as it happened, as the detector recorded it, and as
// unfolding estimates it. What happened and what was measured are fixed, so they hold still.
// Only the estimate is uncertain: each of its tracks sways inside its pale wedge, the range
// the blurred measurement leaves possible.
//
// The figure is drawn at build time (content/home.js) and stays still without JavaScript or
// with reduced motion. Motion runs only while the figure is on screen and the tab is visible,
// and eases in from the still picture. It is slow enough (a track's end moves about 1 px a
// second, 2 at most) to need no pause button.

const TAU = Math.PI * 2;
const EASE_IN = 12; // seconds from the still picture to the full sway
const REACH = 0.75; // how much of its wedge a track uses
// The motion is so gentle that about 20 pictures a second look the same as 60, and that a
// pause while the page scrolls doesn't show.
const FRAME = 45; // ms between pictures
const SETTLE = 150; // ms after the last scroll before it goes on
// Seconds for each track to sway there and back, fixed so the motion is the same every visit.
const PERIODS = [58, 47, 41, 52, 44, 38];

const ease = (u) => u * u * (3 - 2 * u);

// How far track i has turned after t seconds, in degrees, when its wedge is `half` wide
// on each side. Never leaves the wedge.
export function sway(i, half, t) {
  return (
    ease(Math.min(1, t / EASE_IN)) *
    REACH *
    half *
    Math.sin((TAU * t) / PERIODS[i % PERIODS.length]) *
    (i % 2 ? -1 : 1)
  );
}

export function mountUnfoldingMotion(root) {
  const svgs = root ? [...root.querySelectorAll('svg[data-unfolding-motion]')] : [];
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!svgs.length || !('IntersectionObserver' in window) || reduce?.matches) {
    return { destroy() {} };
  }

  const figures = svgs.map((svg) => ({
    svg,
    origin: svg.dataset.origin,
    tracks: [...svg.querySelectorAll('path[data-track]')],
  }));

  const onScreen = new Set();
  let frame = 0;
  let clock = 0; // seconds of motion so far; pauses while hidden
  let last = 0;
  let scrolled = -SETTLE;

  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (now - last < FRAME) return;
    if (now - scrolled < SETTLE) {
      last = now;
      return;
    }
    clock += Math.min(0.1, (now - last) / 1000);
    last = now;
    figures.forEach(({ svg, origin, tracks }) => {
      // Only the layout on show is drawn; the other has no size.
      if (!svg.getBoundingClientRect().width) return;
      tracks.forEach((track, i) => {
        const turn = sway(i, Number(track.dataset.sway), clock).toFixed(2);
        track.setAttribute('transform', `rotate(${turn} ${origin})`);
      });
    });
  };
  const update = () => {
    const run = onScreen.size > 0 && document.visibilityState === 'visible';
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => onScreen[entry.isIntersecting ? 'add' : 'delete'](entry.target));
    update();
  });
  svgs.forEach((svg) => observer.observe(svg));
  document.addEventListener('visibilitychange', update);
  const onScroll = () => {
    scrolled = performance.now();
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const destroy = () => {
    observer.disconnect();
    document.removeEventListener('visibilitychange', update);
    window.removeEventListener('scroll', onScroll);
    reduce?.removeEventListener?.('change', onReduce);
    cancelAnimationFrame(frame);
    frame = 0;
    figures.forEach(({ tracks }) => tracks.forEach((track) => track.removeAttribute('transform')));
  };
  const onReduce = (event) => {
    if (event.matches) destroy();
  };
  reduce?.addEventListener?.('change', onReduce);

  return { destroy };
}
