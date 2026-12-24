// "Run the race" on the 400-meter hurdles card: Joseph's 52.17 again, in 3D, through the
// runner's eyes.
//
// It plays over the photo, only when asked, in real time: every hurdle passes under the view
// at Joseph's recorded time (content/hurdles-race.js), and the stamp's clock counts along. The
// view opens from the photo and gives way to it again after the line. Pressing the button or
// the picture pauses it; Escape, or scrolling it away, ends it.
//
// A first-person run can make people queasy, so the head moves less than a real one, the
// picture stays inside the card, and the button isn't offered with reduced motion. Nothing
// but this file is loaded until the button is pressed.

const LONGEST_STEP = 0.1; // seconds the race may advance in one frame, so it never skips ahead
const SET = 1.6; // seconds at the start line before the clock starts
const AFTER = 2.6; // seconds shown past the line
const FADE = 900; // ms, as .race-view in home.css
const SLOW_FRAME = 0.024; // seconds; slower than this on average and the picture gets coarser

const PLAY = '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 1v12l10-6z"/></svg>';
const PAUSE =
  '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 1.5h3v11h-3zM8.5 1.5h3v11h-3z"/></svg>';

export function mountHurdlesPov(card) {
  const box = card?.querySelector('.photo-frame');
  const time = box?.querySelector('.race-stamp strong');
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!time || !('WebGL2RenderingContext' in window)) return null;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'race-run';
  // Says where the pace comes from: under the button, and in the sky during the race.
  const source = document.createElement('span');
  source.className = 'race-source';
  source.textContent = 'with Joseph’s race splits';
  const best = time.textContent;
  let run = null; // the race on screen
  let loading = false;

  function label(icon, words, spoken) {
    button.innerHTML = `${icon}<span>${words}</span>`;
    button.setAttribute('aria-label', spoken);
  }
  const offer = () =>
    label(
      PLAY,
      'Run the race',
      'Run the race in 3D, through the runner’s eyes, with Joseph’s race splits, in 52 seconds',
    );

  function withdraw() {
    button.remove();
    source.remove();
  }

  function frame(now) {
    if (!run) return;
    const step = run.last ? Math.min(LONGEST_STEP, (now - run.last) / 1000) : 0;
    run.last = now;
    run.clock += step;
    pace(step);
    show();
    if (run.clock >= run.finish + AFTER) end();
    else run.raf = requestAnimationFrame(frame);
  }

  function show() {
    const seconds = Math.max(0, run.clock);
    run.scene.draw(run.cameraAt(seconds), run.clock + SET);
    // Tenths while it runs, as on a stadium clock, and the full time at the line.
    const text = seconds >= run.finish ? best : (Math.floor(seconds * 10) / 10).toFixed(1);
    if (time.textContent !== text) time.textContent = text;
  }

  // Draws fewer pixels on a device that can't keep up.
  function pace(step) {
    run.steps += 1;
    run.spent += step;
    if (run.steps < 45) return;
    if (run.spent / run.steps > SLOW_FRAME && run.sharpness > 0.75) {
      run.sharpness *= 0.75;
      fit();
    }
    run.steps = 0;
    run.spent = 0;
  }

  function fit() {
    const { canvas, scene, sharpness } = run;
    scene.resize(
      Math.round(canvas.clientWidth * sharpness),
      Math.round(canvas.clientHeight * sharpness),
    );
  }

  function pause() {
    cancelAnimationFrame(run.raf);
    run.raf = 0;
    run.last = 0;
    label(PLAY, '', 'Go on with the race');
  }

  function play() {
    run.raf = requestAnimationFrame(frame);
    label(PAUSE, '', 'Pause the race');
  }

  const toggle = () => {
    if (!run) start();
    else if (run.raf) pause();
    else play();
  };

  async function start() {
    if (loading) return;
    loading = true;
    const canvas = document.createElement('canvas');
    canvas.className = 'race-view';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'A 3D drawing of the race through the runner’s eyes: one lap, alone, over ten hurdles.',
    );
    try {
      const [{ createScene }, { cameraAt }, { FINISH_TIME }] = await Promise.all([
        import('./hurdles-scene.js'),
        import('./hurdles-camera.js'),
        import('../../content/hurdles-race.js'),
      ]);
      box.append(canvas);
      run = {
        canvas,
        cameraAt,
        scene: createScene(canvas),
        finish: FINISH_TIME,
        clock: -SET,
        sharpness: Math.min(window.devicePixelRatio || 1, 2),
        steps: 0,
        spent: 0,
        last: 0,
        raf: 0,
      };
    } catch {
      // The photo stays; there is just no race to run on this device.
      canvas.remove();
      withdraw();
      return;
    } finally {
      loading = false;
    }
    canvas.addEventListener('click', toggle);
    canvas.addEventListener('webglcontextlost', () => run?.canvas === canvas && end());
    run.sizes = new ResizeObserver(() => {
      if (run?.canvas !== canvas) return;
      fit();
      show();
    });
    run.sizes.observe(canvas);
    run.sight = new IntersectionObserver((entries) => {
      if (run?.canvas === canvas && !entries.at(-1).isIntersecting) end();
    });
    run.sight.observe(canvas);
    fit();
    show();
    document.addEventListener('keydown', escape);
    box.classList.add('is-running');
    canvas.classList.add('is-shown');
    play();
  }

  // Gives the picture back to the photo.
  function end() {
    const { canvas, scene, sizes, sight, raf } = run;
    cancelAnimationFrame(raf);
    sizes.disconnect();
    sight.disconnect();
    document.removeEventListener('keydown', escape);
    run = null;
    time.textContent = best;
    box.classList.remove('is-running');
    canvas.classList.remove('is-shown');
    canvas.style.pointerEvents = 'none';
    setTimeout(() => {
      canvas.remove();
      scene.destroy();
    }, FADE);
    offer();
  }

  const escape = (event) => {
    if (event.key === 'Escape') end();
  };
  button.addEventListener('click', toggle);
  const allow = () => {
    if (reduce?.matches) {
      if (run) end();
      withdraw();
    } else box.append(button, source);
  };
  reduce?.addEventListener?.('change', allow);
  offer();
  allow();
  return { end: () => run && end() };
}
