// The top of the homepage asks "How long do you have?" The first visit opens on the
// greeting, the photos and that question alone. js/components/opening.js runs the choice.

// "30 sec" plays the film (content/intro-film.js). Visitors who ask for less motion get this
// list instead, in place of the introduction's paragraphs.
const glance = [
  ['Now', 'Finishing a B.S. in physics and an M.S. in computer science at Stanford, June 2027.'],
  [
    'Research',
    'Using AI agents to measure how neutrinos hit atoms, for my honors thesis with Prof. Benjamin Nachman. Our total comes within 1% of the published one.',
  ],
  [
    'Also made',
    'Tests of whether AI agents check before they act and know when they’ll fail. A five-minute film about the proton.',
  ],
  ['Before', 'Research at SLAC and Caltech LIGO, and product work at WisdomTree.'],
  ['Off the clock', '400-meter hurdles for Stanford, piano and saxophone.'],
];

export const glancePanel = `<section class="glance" aria-label="At a glance"><dl>${glance
  .map(([label, text]) => `<div><dt>${label}</dt><dd>${text}</dd></div>`)
  .join('')}</dl></section>`;

// Minutes to read the whole page, folded details included: 220 words a minute plus
// eight seconds for each picture; a tile's is taken in with its words. The course atlas is
// something to explore, not read.
export function readingMinutes(html) {
  const text = html
    .replace(/class="course-atlas[\s\S]*?(?=<a class="tile tile-wide")/, '')
    .replace(/<(svg|script|style|audio)\b[\s\S]*?<\/\1>/g, ' ')
    .replace(/<(\w+)[^>]*class="[^"]*visually-hidden[^"]*"[^>]*>[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&\w+;/g, ' ');
  const words = text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  const pictures = (html.match(/<figure\b|class="photo-frame/g) ?? []).length;
  return Math.max(1, Math.round(words / 220 + (pictures * 8) / 60));
}

export function lengthPicker(html) {
  return `<div class="length" role="group" aria-labelledby="length-title"><p id="length-title">How long do you have?</p><div><button type="button" data-length="30"><svg viewBox="0 0 10 12" aria-hidden="true"><path d="M0 0v12l10-6z" fill="currentColor"/></svg>30 sec</button><button type="button" data-length="all">All of it, ${readingMinutes(html)} min</button></div></div>`;
}

// The heading, one span per letter, so it can type itself in. Screen readers get it whole.
export function typedHeading() {
  let index = 0;
  const letters = (text) =>
    [...text].map((letter) => `<span style="--i:${index++}">${letter}</span>`).join('');
  return `<h1 aria-label="Hi, I’m Joseph."><span aria-hidden="true">${letters('Hi, I’m ')}<em>${letters('Joseph.')}</em></span></h1>`;
}

// Runs before the first paint. The opening shows once per visit, never to someone who
// followed a link to a section or asked for less motion; #hello always plays it. If the
// page's own script hasn't arrived after five seconds, the whole page shows without it.
export const openingScript = `<script>(() => {
  const root = document.documentElement;
  let seen = null;
  try { seen = sessionStorage.getItem('length'); } catch {}
  const plain = seen || location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.dataset.js = '';
  if (plain && location.hash !== '#hello') {
    root.dataset.length = seen === '30' && !location.hash ? '30' : 'all';
    return;
  }
  root.dataset.opening = '';
  setTimeout(() => {
    if (root.dataset.ready === undefined) {
      delete root.dataset.opening;
      delete root.dataset.js;
    }
  }, 5000);
})();</script>`;

// Phones only, once the heading is laid out: how far the greeting and the choice are from
// the middle of the screen, where they start. Wider screens center the whole opening in CSS.
export const middleScript = `<script>(() => {
  const root = document.documentElement;
  if (root.dataset.opening === undefined || innerWidth > 640) return;
  const top = document.getElementById('top');
  const heading = top.querySelector('h1');
  const choice = top.querySelector('.length');
  const place = () => {
    top.style.removeProperty('--middle');
    const first = heading.getBoundingClientRect();
    const last = choice.getBoundingClientRect();
    const x = root.clientWidth / 2 - (first.left + first.right) / 2;
    const y = innerHeight * 0.46 - (first.top + last.bottom) / 2;
    top.style.setProperty('--middle', Math.round(x) + 'px ' + Math.round(y) + 'px');
  };
  place();
  document.fonts
    .load('700 1em "Outfit Greeting"', 'Hi')
    .then(() => root.dataset.opening !== undefined && place());
})();</script>`;
