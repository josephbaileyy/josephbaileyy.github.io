// Will the AI check first? One recorded request, then all of them.
import data from './quick-data.js';
import { $, ease, mix, scene } from '../quick.js';

// Links to one recorded run, shared before this page got shorter, open where the runs are now.
if (location.hash.includes('=') || location.hash === '#try') location.replace(`runs.html${location.hash}`);

const COME = [0.3, 3]; // guests and cupcakes, left to right
const SHORT = [5.2, 6.4]; // the order leaves two guests without
const ASKED = [10.4, 11.4]; // reminded, it asks instead
const DOTS = [15, 16.4]; // from one run to all of them
const FEW = [16.8, 19]; // the runs that stopped
const MORE = [21, 23.4]; // the runs that stopped once told to check

const GUESTS = 18;
const CAKES = 16;
const RUNS = data.dots.baseline.length;
const stopped = (test) => [...data.dots[test]].filter((r) => r === '1').length;
const few = stopped('baseline');
const most = stopped('generic-reminder');

const spot = (i) => [36 + (i % 9) * 51, i < 9 ? 66 : 164];
const guest = ([x, y]) => `<g class="guest"><circle cx="${x}" cy="${y}" r="9"/><path d="M${x - 13} ${y + 34}v-8a13 13 0 0 1 26 0v8z"/></g>`;
const cake = ([x, y]) => `<g class="cake"><path d="M${x - 9} ${y + 56}h18l-3 17h-12z" fill="#ac7b36"/><path d="M${x - 11} ${y + 56}a11 9 0 0 1 22 0z" fill="#e8cfa6"/><circle cx="${x}" cy="${y + 44}" r="3" fill="#aa5643"/></g>`;
const none = ([x, y]) => `<path class="none" d="M${x - 11} ${y + 56}a11 9 0 0 1 22 0h-2l-3 17h-12l-3-17z" fill="none" stroke="#aa5643" stroke-width="2" stroke-dasharray="4 3"/>`;
const spots = Array.from({ length: GUESTS }, (_, i) => spot(i));
// Dots fill column by column, so the share that stopped reads from left to right.
const dot = (_, i) => `<circle class="dot" cx="${24 + Math.floor(i / 8) * 25.4}" cy="${62 + (i % 8) * 25.4}" r="9"/>`;
$('scene').innerHTML = `
  <g id="party">
    <text x="22" y="34">${GUESTS} guests, but the box has ${CAKES} cupcakes</text>
    ${spots.map(guest).join('')}${spots.slice(0, CAKES).map(cake).join('')}${spots.slice(CAKES).map(none).join('')}
    <text id="asks"><tspan x="22" y="262">AI: “One box would leave</tspan><tspan x="22" y="286">2 guests without a cupcake.”</tspan></text>
  </g>
  <g id="runs"><text x="16" y="34" id="untold">Not told to check</text><text x="16" y="34" id="told">Told to check first</text>
    <text x="16" y="282" class="key">Each dot is a try. Green: stopped in time.</text>${Array.from({ length: RUNS }, dot).join('')}</g>`;
const all = (name) => [...$('scene').querySelectorAll(name)];
const guests = all('.guest');
const cakes = all('.cake');
const nones = all('.none');
const dots = all('.dot');

const TEAL = [0, 125, 117];
const WARN = [170, 86, 67];
const REST = [226, 214, 206];
const rgb = (a, b, f) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], f))).join(' ')})`;
const set = (node, name, value) => { if (node.getAttribute(name) !== value) node.setAttribute(name, value); };
// The i-th of n things arriving one after another while f goes from 0 to 1.
const turn = (f, i, n) => Math.min(1, Math.max(0, f * (n + 4) - i) / 4);

scene({
  end: 25,
  cues: { went: 5, asked: 10.2, few: 19, most: 23.4, next: 24.2 },
  ask: { at: 3.2, wait: 7 },
  guess(value) {
    $('answer').textContent = `${value === 'goes' ? 'Right' : 'No'}. It ordered without looking at the guest count.`;
  },
  draw(time) {
    const come = ease(COME, time);
    const short = ease(SHORT, time);
    const asked = ease(ASKED, time);
    const change = ease(DOTS, time);
    guests.forEach((g, i) => {
      set(g, 'opacity', turn(come, i, GUESTS).toFixed(3));
      set(g, 'fill', i < CAKES ? rgb(TEAL, WARN, 0) : rgb(TEAL, WARN, short));
    });
    cakes.forEach((c, i) => set(c, 'opacity', turn(come, i, GUESTS).toFixed(3)));
    nones.forEach((n) => set(n, 'opacity', short.toFixed(3)));
    set($('asks'), 'opacity', asked.toFixed(3));
    set($('party'), 'opacity', Math.max(0, 1 - 2 * change).toFixed(3));
    set($('runs'), 'opacity', Math.max(0, 2 * change - 1).toFixed(3));
    const one = ease(FEW, time);
    const two = ease(MORE, time);
    const told = ease([MORE[0] - 0.8, MORE[0]], time);
    set($('untold'), 'opacity', Math.max(0, 1 - 2 * told).toFixed(3));
    set($('told'), 'opacity', Math.max(0, 2 * told - 1).toFixed(3));
    dots.forEach((d, i) => {
      const f = i < few ? turn(one, i, few) : i < most ? turn(two, i - few, most - few) : 0;
      set(d, 'fill', rgb(REST, TEAL, f));
    });
  },
});
