// Plays the short film over the homepage. The page's own greeting stays put while the
// photos fade: the film draws the same words in the same place, and at the end leaves them
// where the whole page has them. The film itself is in js/film/film.js, its words in
// content/intro-film.js.
import { lines, notes } from '../../content/intro-film.js';
import { createFilm, filmTime } from '../film/film.js';

const icon = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="currentColor"/></svg>`;
const PAUSE = icon('M7 5h3.4v14H7zM13.6 5H17v14h-3.4z');
const PLAY = icon('M8 5l11 7-11 7z');
const SPEAKER = 'M4 9.5v5h3.4l4.6 4V5.5l-4.6 4z';
const SOUND = icon(
  `${SPEAKER}M14.5 8.2v7.6a4.4 4.4 0 0 0 0-7.6zM14.5 4.4v2a6 6 0 0 1 0 11.2v2a8 8 0 0 0 0-15.2z`,
);
const MUTED = icon(
  `${SPEAKER}M20.6 9.8l-1.4-1.4-2.2 2.2-2.2-2.2-1.4 1.4 2.2 2.2-2.2 2.2 1.4 1.4 2.2-2.2 2.2 2.2 1.4-1.4-2.2-2.2z`,
);
const SKIP = icon('M5 5l9 7-9 7zM15.5 5H19v14h-3.5z');

const COVERED = 700; // milliseconds until the film hides the page
const LEAVES = filmTime(32.6); // seconds: Joseph has gone, and the page comes back
const MOST_PIXELS = 2.6e6;

// Fetched before it is needed, so a press plays at once.
let loading;
export function loadFilm() {
  loading ||= Promise.all([
    fetch(notes).then((response) => response.json()),
    document.fonts.load('600 80px "Outfit Variable"', 'Hi, I’m Joseph.'),
    document.fonts.load('500 21px "Google Sans Code Variable"', 'def'),
  ]).then(([data]) => data.notes);
  return loading;
}

// audio is already playing, started by the visitor's press. onCovered runs once the page
// can change unseen, onLeave when the page should come back.
export async function playFilm({ audio, onCovered, onLeave }) {
  const root = document.documentElement;
  const heading = document.querySelector('.introduction h1');
  const photos = document.querySelector('.introduction .ig');
  const before = document.activeElement;

  const stage = document.createElement('div');
  stage.className = 'film';
  stage.setAttribute('role', 'dialog');
  stage.setAttribute('aria-modal', 'true');
  stage.setAttribute('aria-label', 'Joseph’s 30-second introduction');
  stage.innerHTML = `<canvas aria-hidden="true"></canvas><div class="visually-hidden">${Object.values(
    lines,
  )
    .map(([, , words]) => `<p>${words}</p>`)
    .join(
      '',
    )}</div><div class="film-controls"><button type="button" data-film-pause></button><button type="button" data-film-sound></button><button type="button" data-film-skip>Skip ${SKIP}</button></div>`;
  const canvas = stage.querySelector('canvas');
  const [pause, sound, skip] = stage.querySelectorAll('button');
  const context = canvas.getContext('2d', { alpha: false });

  // Where the page has its greeting. The page is measured as it will stand afterwards,
  // free to scroll, because a scrollbar can move it a little.
  let covered = false;
  let ratio = 1;
  let quality = 1;
  function greeting() {
    const state = root.dataset.film;
    if (covered) delete root.dataset.film;
    const box = heading.getBoundingClientRect();
    if (state) root.dataset.film = state;
    const style = getComputedStyle(heading);
    const size = parseFloat(style.fontSize);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.font = `${style.fontWeight} ${size}px "Outfit Variable"`;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = context.measureText('Hi');
    const baseline = box.top + (box.height - up - down) / 2 + up;
    // where each letter starts, from its own span
    const letters = [...heading.querySelectorAll('span[style]')].map(
      (letter) => letter.getBoundingClientRect().left,
    );
    return { x: box.left, y: baseline, size, width: box.width, weight: style.fontWeight, letters };
  }
  const inPixels = ({ x, y, size, width, weight, letters }) => ({
    x: x * ratio,
    // text on a page sits on whole pixels
    y: (Math.round(y * devicePixelRatio) / devicePixelRatio) * ratio,
    size: size * ratio,
    width: width * ratio,
    weight,
    letters: letters.map((left) => left * ratio),
  });
  function fit() {
    const [width, height] = [innerWidth, innerHeight];
    ratio = quality * Math.min(devicePixelRatio || 1, Math.sqrt(MOST_PIXELS / (width * height)), 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    // Its size is fixed, so the page's scrollbar can't squeeze it on the way out.
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const box = photos?.getBoundingClientRect();
    const beside = box && box.left > width / 2;
    return {
      width: canvas.width,
      height: canvas.height,
      person: beside ? (box.left + box.width / 2) * ratio : undefined,
    };
  }

  let film;
  let firstTitle;
  const place = () => {
    const size = fit();
    // The greeting may sit elsewhere in the whole page than it did in the opening.
    const now = greeting();
    if (!covered) firstTitle = now;
    const next = { ...size, title: inPixels(firstTitle), lastTitle: inPixels(now) };
    film?.resize(next);
    return next;
  };

  // Time follows the music, smoothly. Without music it keeps its own.
  const began = performance.now();
  let time = 0;
  let last = began;
  let paused = false;
  let silent = false;
  let frame = 0;
  let over = false;
  let edged;
  const slow = [];
  function clock(now) {
    const step = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (paused) return;
    if (silent || audio.ended) time += step;
    else if (audio.error || (time === 0 && now - began > 1800)) silent = true;
    else if (!audio.paused && audio.readyState > 2 && audio.currentTime > 0) {
      const off = audio.currentTime - (time + step);
      time = Math.abs(off) > 0.25 ? audio.currentTime : Math.max(time, time + step + off * 0.08);
    }
  }
  function draw(now) {
    const gap = now - last;
    clock(now);
    film.render(Math.min(time, film.duration - 0.01));
    // An iPhone colors its bars from what is behind the canvas.
    const edge = film.edge(time);
    if (edge !== edged) stage.style.backgroundColor = edged = edge;
    // A device that can't keep up gets fewer pixels rather than fewer frames.
    if (!paused && gap < 250) slow.push(gap);
    if (slow.length === 45) {
      const usual = slow.sort((a, b) => a - b)[22];
      slow.length = 0;
      if (usual > 24 && quality > 0.5) {
        quality *= 0.75;
        place();
      }
    }
    if (time >= LEAVES) leave();
    if (!over || stage.isConnected) frame = requestAnimationFrame(draw);
  }

  function setPaused(next) {
    paused = next;
    if (paused) audio.pause();
    else if (!silent) audio.play().catch(() => (silent = true));
    label();
  }
  function label() {
    pause.innerHTML = paused ? PLAY : PAUSE;
    pause.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    const quiet = audio.muted || silent;
    sound.innerHTML = quiet ? MUTED : SOUND;
    sound.setAttribute('aria-label', quiet ? 'Turn the sound on' : 'Turn the sound off');
  }

  const listening = new AbortController();
  const listen = (target, type, handler, options) =>
    target.addEventListener(type, handler, { signal: listening.signal, ...options });
  let finished;
  const done = new Promise((resolve) => (finished = resolve));
  function leave() {
    if (over) return;
    over = true;
    listening.abort();
    clearTimeout(covering);
    cover();
    onLeave();
    for (const other of others) other.inert = false;
    stage.classList.add('is-leaving');
    before?.focus?.({ preventScroll: true });
    // The last notes go with the picture.
    const from = audio.volume;
    const start = performance.now();
    const fade = setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / 500);
      audio.volume = from * (1 - k);
      if (k < 1) return;
      clearInterval(fade);
      cancelAnimationFrame(frame);
      audio.pause();
      audio.volume = from;
      stage.remove();
      finished();
    }, 30);
  }
  function cover() {
    if (covered) return;
    place();
    covered = true;
    onCovered();
    place();
  }

  const others = [...document.body.children].filter((element) => !element.inert);
  for (const other of others) other.inert = true;
  document.body.append(stage);
  label();
  skip.focus({ preventScroll: true });
  root.dataset.film = 'in';

  listen(pause, 'click', () => setPaused(!paused));
  listen(canvas, 'click', () => setPaused(!paused));
  listen(skip, 'click', leave);
  listen(sound, 'click', () => {
    if (silent) {
      audio.currentTime = time;
      audio.muted = false;
      audio
        .play()
        .then(
          () => (silent = false),
          () => {},
        )
        .then(label);
    } else audio.muted = !audio.muted;
    label();
  });
  // Music that was slow to arrive joins in where the film has got to.
  listen(audio, 'playing', () => {
    if (!silent) return;
    audio.currentTime = time;
    silent = false;
    label();
  });
  listen(window, 'resize', () => {
    if (covered) firstTitle = greeting();
    place();
  });
  listen(document, 'visibilitychange', () => document.hidden && !paused && setPaused(true));
  listen(window, 'keydown', (event) => {
    if (event.key === 'Escape') leave();
    else if (['ArrowDown', 'PageDown', 'End'].includes(event.key)) leave();
    else if (event.key === ' ' && !event.target.closest?.('button')) {
      event.preventDefault();
      setPaused(!paused);
    }
  });
  // Scrolling on goes to the page, as it does from the question.
  let pushed = 0;
  listen(
    window,
    'wheel',
    (event) => {
      event.preventDefault();
      if (performance.now() - began < COVERED) return;
      pushed = event.deltaY > 0 ? pushed + event.deltaY : 0;
      if (pushed > 160) leave();
    },
    { passive: false },
  );
  let startY = null;
  listen(window, 'touchstart', (event) => (startY = event.touches[0].clientY), { passive: true });
  listen(
    window,
    'touchmove',
    (event) => {
      event.preventDefault();
      if (startY !== null && startY - event.touches[0].clientY > 60) leave();
    },
    { passive: false },
  );
  // The buttons step back while nobody is reaching for them.
  let idle;
  const wake = () => {
    stage.classList.remove('is-idle');
    clearTimeout(idle);
    idle = setTimeout(() => stage.classList.add('is-idle'), 2600);
  };
  listen(window, 'pointermove', wake);
  listen(window, 'pointerdown', wake);
  listen(stage, 'focusin', wake);
  wake();

  const covering = setTimeout(cover, COVERED);
  audio.play().catch(() => {
    silent = true;
    label();
  });
  const rows = await loadFilm().catch(() => []);
  if (over) return done;
  film = createFilm(context, { ...place(), notes: rows });
  last = performance.now();
  frame = requestAnimationFrame(draw);
  stage.classList.add('is-on');
  return done;
}
