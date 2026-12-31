// The short demos are scenes that play by themselves. Everything on screen follows from the scene's time,
// so it can pause, start over, or stand finished for people who ask for less motion.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (id) => document.getElementById(id);
export const mix = (a, b, f) => a + (b - a) * f;
// How far t is through [start, end], eased, from 0 to 1.
export const ease = ([start, end], t) => {
  const f = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return f * f * (3 - 2 * f);
};

// end: the scene's length in seconds.
// cues: { name: seconds } for when each [data-cue] line appears. Lines stay once they are there.
// ask: { at, wait }: the scene stands still at `at` for up to `wait` seconds so a visitor can guess, then goes on
//   with or without one. The guesses are the [data-guess] buttons inside #guess.
// guess(value or null): called when a guess is made, and with null when the scene starts over.
// draw(time): draws the picture. prepare(time): work to do a little of each frame.
export function scene({ end, cues, ask, guess = () => {}, draw, prepare = () => {} }) {
  const button = $('play');
  const asked = $('guess');
  const choices = [...document.querySelectorAll('[data-guess]')];
  const lines = [...document.querySelectorAll('[data-cue]')];
  let time = 0;
  let waited = 0;
  let playing = false;
  let last = 0;

  function show() {
    for (const line of lines) {
      line.classList.toggle('on', time >= cues[line.dataset.cue]);
      if (line.dataset.until) line.classList.toggle('off', time >= cues[line.dataset.until]);
    }
    const open = time <= ask.at;
    if (!open && asked.contains(document.activeElement)) button.focus({ preventScroll: true });
    asked.classList.toggle('open', open);
    for (const b of choices) b.disabled = !open;
    draw(time);
  }
  function label() {
    const says = playing ? 'Pause' : time >= end ? 'Play again' : 'Play';
    button.dataset.does = says;
    button.setAttribute('aria-label', says);
  }
  function pick(value) {
    for (const b of choices) b.setAttribute('aria-pressed', String(b.dataset.guess === value));
    guess(value);
  }
  function tick(now) {
    if (!playing) return;
    // A slow frame or a hidden tab holds the scene back instead of skipping part of it.
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (time < ask.at) time = Math.min(ask.at, time + step);
    else if (time === ask.at && waited < ask.wait) {
      // Someone moving through the guesses by keyboard gets as long as they need.
      if (!asked.querySelector(':focus-visible')) waited += step;
    } else time = Math.min(end, time + step);
    prepare(time);
    show();
    if (time >= end) playing = false;
    if (playing) requestAnimationFrame(tick);
    else label();
  }
  function play(on) {
    if (on && time >= end) {
      time = 0;
      waited = 0;
      pick(null);
    }
    if (on && !playing) {
      last = performance.now();
      requestAnimationFrame(tick);
    }
    playing = on;
    label();
  }
  button.addEventListener('click', () => play(!playing));
  for (const b of choices)
    b.addEventListener('click', () => {
      pick(b.dataset.guess);
      waited = ask.wait;
      play(true);
    });
  document.documentElement.classList.add('plays');
  pick(null);
  if (calm) {
    prepare(end);
    time = end;
  }
  show();
  label();
  if (!calm) play(true);
  return () => draw(time);
}
