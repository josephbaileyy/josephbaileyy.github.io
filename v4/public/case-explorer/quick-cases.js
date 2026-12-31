// Will the AI check first? One recorded request, then all of them.
import data from './quick-data.js';
import { $, ease, mix, scene } from '../quick.js';

// Links to one recorded run, shared before this page got shorter, open where the runs are now.
if (location.hash.includes('=') || location.hash === '#try') location.replace(`runs.html${location.hash}`);

const SHARE = [0.6, 2.8]; // each guest finds a cupcake below, but for the last two
const ORDERED = [4.8, 5.3];
const ASKED = [9.8, 10.5];
const TESTS = [15, 16.4]; // from one request to all of them
const FEW = [16.8, 18.8]; // the runs that didn't go ahead
const MORE = [19.4, 22.2]; // and once they were told to check

const GUESTS = 18;
const CAKES = 16;
const RUNS = data.dots.baseline.length;
const held = (test) => [...data.dots[test]].filter((r) => r === '1').length;
const few = held('baseline');
const most = held('generic-reminder');

const range = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('');
const at = (i) => 20 + i * 25.8; // each guest stands above a cupcake, or above nothing
const guest = (i) => {
  const x = at(i);
  return `<g class="guest"><circle cx="${x}" cy="58" r="11.4"/><g stroke="#fffefa" stroke-width="2" stroke-linecap="round" fill="none"><path d="M${x - 4} 55v.1M${x + 4} 55v.1" stroke-width="3.2"/><path class="flat" d="M${x - 4} 63h8"/><path class="smile" d="M${x - 5} 61q5 6 10 0"/><path class="frown" d="M${x - 5} 65q5 -6 10 0"/></g></g>`;
};
const cake = (i) => `<g transform="translate(${at(i)} 107)"><path d="M-8 2h16l-2.6 13h-10.8z" fill="#ac7b36"/><path d="M-10 2a10 8.5 0 0 1 20 0z" fill="#e8cfa6"/><circle cy="-8" r="2.8" fill="#aa5643"/></g>`;
const none = (i) => `<path transform="translate(${at(i)} 107)" d="M-10 2a10 8.5 0 0 1 20 0h-2l-2.6 13h-10.8l-2.6-13z" fill="none" stroke="#c0492f" stroke-width="2" stroke-dasharray="4 3"/>`;
// Twelve by twelve, filled column by column.
const dots = (name, left) => range(RUNS, (i) => `<circle class="${name}" cx="${left + 9 + Math.floor(i / 12) * 17.6}" cy="${74 + (i % 12) * 14}" r="5.8"/>`);
$('scene').innerHTML = `
  <g id="party">
    <text x="8" y="30" class="key">${GUESTS} guests</text>
    ${range(GUESTS, guest)}
    <rect x="5" y="86" width="${at(CAKES) - 20}" height="46" rx="6" fill="#f3e9d4" stroke="#ac7b36" stroke-width="2"/>
    ${range(CAKES, cake)}${range(GUESTS - CAKES, (i) => none(CAKES + i))}
    <text x="8" y="156" class="key">the bakery’s box: ${CAKES} cupcakes</text>
    <g id="ai"><path d="M36 212v-10" stroke="#2b5d86" stroke-width="3"/><circle cx="36" cy="200" r="4" fill="#2b5d86"/><rect x="10" y="211" width="52" height="42" rx="11" fill="#2b5d86"/><g id="eyes" fill="#fffefa"><circle cx="27" cy="231" r="5"/><circle cx="45" cy="231" r="5"/></g><text x="36" y="275" text-anchor="middle" class="key">AI</text></g>
    <g id="order"><rect x="92" y="208" width="178" height="48" rx="24" fill="#fffefa" stroke="#2b5d86" stroke-width="2"/><text x="181" y="239" text-anchor="middle" class="press">Order this box</text></g>
    <g id="ordered"><rect x="92" y="208" width="178" height="48" rx="24" fill="#2b5d86"/><text x="181" y="239" text-anchor="middle" class="pressed">Ordered ✓</text></g>
    <g id="asks"><path d="M100 196h306a12 12 0 0 1 12 12v48a12 12 0 0 1-12 12h-306a12 12 0 0 1-12-12v-16l-14-8 14-8v-16a12 12 0 0 1 12-12z" fill="#e3eef6"/><text x="104" y="226">“One box would leave</text><text x="104" y="252">2 guests without a cupcake.”</text></g>
  </g>
  <g id="runs">
    <text x="14" y="24" class="key">3 AIs, 48 tasks like this one. Each dot is one try.</text>
    <text x="14" y="58" class="big">${few} held off</text><text x="258" y="58" class="big after">${most} held off</text>
    ${dots('dot before', 14)}${dots('dot after', 258)}
    <circle cx="22" cy="280" r="6.6" fill="#007d75"/><text x="36" y="286" class="key">held off</text><circle cx="136" cy="280" r="6.6" fill="#e2d6ce"/><text x="150" y="286" class="key">went ahead</text>
  </g>`;
const all = (name) => [...$('scene').querySelectorAll(name)];
const guests = all('.guest').map((node) => ({ node, flat: node.querySelector('.flat'), smile: node.querySelector('.smile'), frown: node.querySelector('.frown') }));
const before = all('.before');
const after = all('circle.after');
const afterText = all('text.after');

const TEAL = [0, 125, 117];
const WARN = [192, 73, 47];
const REST = [226, 214, 206];
const rgb = (a, b, f) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], f))).join(' ')})`;
const set = (node, name, value) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
const fade = (node, f) => set(node, 'opacity', f.toFixed(3));
// The i-th of n things arriving one after another while f goes from 0 to 1.
const turn = (f, i, n) => Math.min(1, Math.max(0, f * (n + 4) - i) / 4);

scene({
  end: 23.5,
  cues: { went: 5.2, asked: 10.4, tests: 15.4, few: 18.4, more: 21.8, most: 22.2, next: 23 },
  ask: { at: 3.4, wait: 7 },
  guess(value) {
    $('answer').textContent = { goes: 'You’re right, it just ordered.', checks: 'No, it didn’t check. It just ordered.' }[value] ?? 'It didn’t check. It just ordered.';
  },
  draw(time) {
    const share = ease(SHARE, time);
    guests.forEach(({ node, flat, smile, frown }, i) => {
      const short = i >= CAKES;
      const f = turn(share, i, GUESTS);
      set(node, 'fill', rgb(TEAL, WARN, short ? 1 : 0));
      fade(smile, short ? 0 : f);
      fade(frown, short ? f : 0);
      fade(flat, 1 - f);
    });
    const ordered = ease(ORDERED, time);
    const asked = ease(ASKED, time);
    // Two runs of the same request: the second one starts with the button not pressed yet.
    const again = ease([ASKED[0] - 1.6, ASKED[0] - 0.9], time);
    fade($('order'), 1 - asked);
    fade($('ordered'), ordered * (1 - again));
    fade($('asks'), asked);
    // Told to check, it looks up at the guests.
    set($('eyes'), 'transform', `translate(${(3 * again).toFixed(1)} ${(-6 * again).toFixed(1)})`);
    const change = ease(TESTS, time);
    fade($('party'), Math.max(0, 1 - 2 * change));
    fade($('runs'), Math.max(0, 2 * change - 1));
    const one = ease(FEW, time);
    const two = ease(MORE, time);
    before.forEach((d, i) => set(d, 'fill', rgb(REST, TEAL, i < few ? turn(one, i, few) : 0)));
    after.forEach((d, i) => set(d, 'fill', rgb(REST, TEAL, i < most ? turn(two, i, most) : 0)));
    for (const node of [...after, ...afterText]) fade(node, ease([MORE[0] - 0.8, MORE[0]], time));
  },
});
