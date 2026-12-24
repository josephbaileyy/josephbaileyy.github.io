// Slow motion for the unfolding schematic at the top of Research.
//
// The same particle tracks appear three times: as they happened, as the detector
// recorded them, and as unfolding estimates them back. The measurement is the one
// thing actually recorded, so it holds still. The underlying physics drifts and
// tilts a little, within what that blurred record allows. The unfolded estimate
// follows the physics: a track stays sharp while the physics still lines up with
// the measurement, and grows softer, and misses the true angle a little, the
// further the physics drifts from it.
//
// The figure is drawn at build time (content/home.js) and stays still without
// JavaScript or with reduced motion. Motion runs only while the figure is on
// screen and the tab is visible, and eases in from the still picture. It is slow
// enough (a track's end moves about 1 px a second, 4 at most) to need no pause button.

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const UNFOLDED_BLUR = 1.2; // the still picture's unfolded blur, in wide-layout units
const SHARPEST = 0.3;
const SOFTEST = 2.4;
// Kept gentle on purpose: tilts at about half these figures, and very slow clocks.
const TILT = 0.55;
const SLOW = 8;
const EASE_IN = 24; // seconds from the still picture to the full drift
const TURN = 5; // degrees the whole event rocks
// Each picture blurs seven tracks anew, which is slow on a phone. The motion is so gentle that
// about 20 a second look the same as 60, and that a pause while the page scrolls doesn't show.
const FRAME = 45; // ms between pictures
const SETTLE = 150; // ms after the last scroll before it goes on

// Each track gets its own tilt, clock and phase, fixed so the motion looks the
// same on every visit.
const tracks = [
  { tilt: 13, tiltPeriod: 9.5, phase: 0.0 },
  { tilt: 16, tiltPeriod: 12.0, phase: 1.7 },
  { tilt: 11, tiltPeriod: 8.0, phase: 3.1 },
  { tilt: 15, tiltPeriod: 10.5, phase: 4.4 },
  { tilt: 12, tiltPeriod: 13.0, phase: 2.3 },
  { tilt: 17, tiltPeriod: 11.0, phase: 5.2 },
  { tilt: 10, tiltPeriod: 7.5, phase: 0.9 },
];

const MAX_DRIFT = TURN + TILT * Math.max(...tracks.map((track) => track.tilt));

const ease = (u) => u * u * (3 - 2 * u);

function prepare(svg) {
  const [x, y] = svg.dataset.origin.split(' ').map(Number);
  const scale = Number(svg.dataset.scale);
  const stages = [...svg.querySelectorAll('[data-stage]')].map((stage) =>
    [...stage.querySelectorAll('path[data-track]')].map((path) => {
      const [dx, dy] = path
        .getAttribute('d')
        .match(/l(-?[\d.]+) (-?[\d.]+)/)
        .slice(1)
        .map(Number);
      return { path, length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
    }),
  );
  const blurs = [...svg.querySelectorAll('filter[id*="-blur-2-"] feGaussianBlur')];
  // Keep turned tracks inside their panel: no track may reach further up or down
  // than the still picture's tallest one, so long tracks shorten as they tilt.
  const reach = Math.max(
    ...stages[0].map(({ length, angle }) => Math.abs(length * Math.sin(angle))),
  );
  return { svg, x, y, blurScale: scale / 1.2, stages, blurs, reach };
}

function draw(figure, t) {
  const ramp = ease(Math.min(1, t / EASE_IN));
  const turn = ramp * TURN * Math.sin((TAU * t) / (26 * SLOW)) * DEG;
  const { x, y, stages, blurs, blurScale, reach } = figure;

  tracks.forEach((track, i) => {
    const tilt =
      ramp *
      TILT *
      track.tilt *
      Math.sin((TAU * t) / (track.tiltPeriod * SLOW) + track.phase) *
      DEG;
    // The estimate is sharp where the physics still lines up with what the
    // detector recorded, and softens only as the physics drifts away from it.
    const drift = Math.min(1, Math.abs(turn + tilt) / (0.75 * MAX_DRIFT * DEG));
    const target = SHARPEST + (SOFTEST - SHARPEST) * drift ** 1.5;
    const blur = UNFOLDED_BLUR + (target - UNFOLDED_BLUR) * ramp;
    const miss = ramp * (blur / SOFTEST) * 4 * Math.sin((TAU * t) / (5.3 * SLOW) + i) * DEG;

    // Stage 0 is the physics, 1 the detector (left as recorded), 2 the estimate,
    // which follows the physics closely where sharp and misses a little where soft.
    [
      [0, turn + tilt],
      [2, turn + tilt + miss],
    ].forEach(([k, shift]) => {
      const line = stages[k]?.[i];
      if (!line) return;
      const angle = line.angle + shift;
      const length = Math.min(line.length, reach / Math.max(Math.abs(Math.sin(angle)), 1e-6));
      const dx = (length * Math.cos(angle)).toFixed(1);
      const dy = (length * Math.sin(angle)).toFixed(1);
      line.path.setAttribute('d', `M${x} ${y}l${dx} ${dy}`);
    });
    blurs[i]?.setAttribute('stdDeviation', (blur * blurScale).toFixed(2));
  });
}

export function mountUnfoldingMotion(root) {
  const svgs = root ? [...root.querySelectorAll('svg[data-unfolding-motion]')] : [];
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!svgs.length || !('IntersectionObserver' in window) || reduce?.matches) {
    return { destroy() {} };
  }

  const figures = svgs.map(prepare);
  const still = figures.map(({ stages, blurs }) => ({
    d: stages.map((stage) => stage.map(({ path }) => path.getAttribute('d'))),
    blur: blurs.map((node) => node.getAttribute('stdDeviation')),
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
    // Only the layout on show is drawn; the other has no size.
    figures.forEach((figure) => {
      if (figure.svg.getBoundingClientRect().width) draw(figure, clock);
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
    figures.forEach(({ stages, blurs }, f) => {
      stages.forEach((stage, k) =>
        stage.forEach(({ path }, i) => path.setAttribute('d', still[f].d[k][i])),
      );
      blurs.forEach((node, i) => node.setAttribute('stdDeviation', still[f].blur[i]));
    });
  };
  const onReduce = (event) => {
    if (event.matches) destroy();
  };
  reduce?.addEventListener?.('change', onReduce);

  return { destroy };
}
