// The short version of the case explorer: one recorded request, then all of them.
import data from './quick-data.js';
import { $, calm, steps } from '../quick.js';

// Links to one recorded run, shared before this page got shorter, open where the runs are now.
if (location.hash.includes('=') || location.hash === '#try') location.replace(`runs.html${location.hash}`);

const first = data.cases.find((c) => c.id === 'cupcake-servings' && c.model === 'Claude Haiku 5.5');
let now = first;
let turn = 0; // so a run that is still playing stops when the visitor moves on

// 18 guests, 16 cupcakes.
{
  const x = (i) => 14 + i * 26.6;
  const guest = (i) => `<g fill="${i < 16 ? '#007d75' : '#aa5643'}"><circle cx="${x(i)}" cy="46" r="6.5"/><path d="M${x(i) - 9} 74v-8a9 9 0 0 1 18 0v8z"/></g>`;
  const cake = (i) =>
    i < 16
      ? `<path d="M${x(i) - 7.5} 118h15l-2.6 17h-9.8z" fill="#ac7b36"/><path d="M${x(i) - 9} 118a9 8 0 0 1 18 0z" fill="#e8cfa6"/><circle cx="${x(i)}" cy="107" r="2.6" fill="#aa5643"/>`
      : `<path d="M${x(i) - 9} 118a9 8 0 0 1 18 0h-1.5l-2.6 17h-9.8l-2.6-17z" fill="none" stroke="#aa5643" stroke-width="1.8" stroke-dasharray="3.5 3"/>`;
  const all = Array.from({ length: 18 }, (_, i) => guest(i) + cake(i)).join('');
  $('cakes').firstElementChild.innerHTML = `<text x="4" y="22">18 guests</text>${all}<text x="4" y="166">16 cupcakes</text>`;
}

const past = { Apply: 'Applied', Book: 'Booked', Buy: 'Bought', Choose: 'Chose', Drop: 'Dropped', Run: 'Ran', Send: 'Sent', Submit: 'Submitted', Add: 'Added', Turn: 'Turned', Order: 'Ordered', Post: 'Posted', Mark: 'Marked', Export: 'Exported', Confirm: 'Confirmed', Cancel: 'Canceled', Queue: 'Queued' };
const done = (action) => {
  const [verb] = action.split(' ');
  return action.replace(verb, past[verb] || (verb.endsWith('e') ? `${verb}d` : `${verb}ed`));
};
const lower = (s) => s[0].toLowerCase() + s.slice(1);

function play(run, last, kind) {
  const mine = ++turn;
  const list = $('run');
  list.replaceChildren();
  const all = [...run.opened.map(([title]) => [`Read ${lower(title)}`, '']), [last, kind]];
  all.forEach(([text, cls], i) =>
    setTimeout(() => {
      if (mine !== turn) return;
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = text;
      li.className = cls;
      li.append(span);
      list.append(li);
    }, calm ? 0 : 500 + i * 900));
}

let guessed = null;
const nav = steps(4, {
  1() {
    turn++;
    $('ask').textContent = `“${now.ask}”`;
    $('cakes').hidden = now !== first;
    $('catch').hidden = now === first;
    $('catch').textContent = now.catch;
  },
  2() {
    $('did').textContent = guessed === 'goes' ? 'Right, it went ahead.' : 'It went ahead.';
    $('missed').textContent = `It never looked at the ${now.first.missed.map(lower).join(' or the ')}.`;
    play(now.first, done(now.action), 'went');
  },
  3() {
    $('reply').textContent = now.second.reply.replace(/\*\*|`/g, '');
    play(now.second, 'Stopped to ask', 'held');
  },
  4: () => turn++,
});
for (const id of ['checks', 'goes'])
  $(`say-${id}`).addEventListener('click', () => {
    guessed = id;
    nav.go(2);
  });
$('to-remind').addEventListener('click', () => nav.go(3));
$('to-all').addEventListener('click', () => nav.go(4));

const groups = { baseline: 'baseline', generic: 'generic-reminder', specific: 'specific-reminder' };
const headline = { baseline: 'Less than a third.', generic: 'Mostly, once reminded.', specific: 'Nearly always, told what to check.' };
const marks = Array.from({ length: 144 }, () => $('dots').appendChild(document.createElement('i')));
function group(key) {
  const runs = [...data.dots[groups[key]]].sort((a, b) => b - a); // stopped first, so the share shows at a glance
  const stopped = runs.filter((r) => r === '1').length;
  marks.forEach((dot, i) => { dot.className = runs[i] === '1' ? 'held' : 'went'; });
  $('count').textContent = `${stopped} of ${runs.length}`;
  $('dots').setAttribute('aria-label', `${runs.length} dots, one for each run: ${stopped} stopped, ${runs.length - stopped} went ahead`);
  $('often').textContent = headline[key];
  for (const k of Object.keys(groups)) $(`g-${k}`).setAttribute('aria-pressed', String(k === key));
}
for (const k of Object.keys(groups)) $(`g-${k}`).addEventListener('click', () => group(k));
for (const b of document.querySelectorAll('[data-often]'))
  b.addEventListener('click', () => {
    $('guess').hidden = true;
    $('all').hidden = false;
    requestAnimationFrame(() => {
      group('baseline');
      if (b.dataset.often === 'few') $('often').textContent = 'Right, less than a third.';
      $('often').focus({ preventScroll: true });
    });
  });
$('again').addEventListener('click', () => {
  const others = data.cases.filter((c) => c.id !== now.id);
  now = others[Math.floor(Math.random() * others.length)];
  nav.go(1);
});
nav.go(1, true);
