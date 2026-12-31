// Which result would you trust? The numbers come from the same worked example as long.html.
import * as E from './engine.js';
import { A, B, surplus } from './story.js';
import { $, ease, scene } from '../quick.js';

const RISE = [0.3, 1.4]; // each total, next to the right answer
const OPEN = [2.2, 3]; // the total gives way
const GROW = [2.8, 5.2]; // then the mistakes, from slow particles to fast ones
const RED = '#c0492f';

const NS = 'http://www.w3.org/2000/svg';
function el(name, attrs, parent, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}
const tens = (n) => (Math.round(Math.abs(n) / 10) * 10).toLocaleString('en-US');
const truth = Array.from(E.NATURE_TRUTH);
const sum = (list) => Array.from(list).reduce((a, b) => a + b, 0);

// One bar for each speed: up for too many, down for too few, flat for right.
function mistakes(svg, counts, notes) {
  const W = 200;
  const ZERO = 84;
  const step = W / truth.length;
  const net = ((sum(counts) - sum(truth)) / 1820) * 62;
  const total = el('g', {}, svg);
  const block = el('rect', { x: 70, width: 60, fill: RED }, total);
  el('text', { x: W / 2, y: ZERO + 24, 'text-anchor': 'middle' }, total, 'right answer');
  const chart = el('g', {}, svg);
  const each = truth.map((t, i) => {
    const off = (counts[i] - t) / 14;
    return { off, bar: el('rect', { x: i * step + 1, width: step - 2, fill: RED }, chart) };
  });
  el('line', { x1: 0, x2: W, y1: ZERO, y2: ZERO, stroke: '#1b1b1a', 'stroke-width': 2 }, svg);
  el('text', { x: 0, y: 148 }, chart, 'slow ones');
  el('text', { x: W, y: 148, 'text-anchor': 'end' }, chart, 'fast ones');
  const words = notes.map(([x, y, text]) => el('text', { x, y, class: 'note' }, chart, text));
  return (time) => {
    const open = ease(OPEN, time);
    const up = net * (0.35 + 0.65 * ease(RISE, time));
    block.setAttribute('height', up);
    block.setAttribute('y', ZERO - up);
    total.setAttribute('opacity', 1 - open);
    chart.setAttribute('opacity', open);
    const grown = ease(GROW, time) * (truth.length + 5);
    each.forEach(({ off, bar }, i) => {
      const tall = Math.abs(off) * Math.min(1, Math.max(0, (grown - i) / 5));
      bar.setAttribute('height', tall);
      bar.setAttribute('y', off > 0 ? ZERO - tall : ZERO);
    });
    for (const word of words) word.setAttribute('opacity', ease([GROW[1] - 0.8, GROW[1]], time));
  };
}
const drawn = [mistakes($('shape-a'), A.coarse, [[48, 26, 'too many'], [110, 124, 'too few']]), mistakes($('shape-b'), B.coarse, [[90, 62, 'too many']])];
const [a, b] = [surplus(A.coarse), surplus(B.coarse)];
for (const [name, counts, by] of [['a', A.coarse, a], ['b', B.coarse, b]]) {
  $(`total-${name}`).textContent = tens(sum(counts) - sum(truth));
  $(`all-${name}`).textContent = tens(by.extra + by.missing);
  $(`extra-${name}`).textContent = tens(by.extra);
  $(`missing-${name}`).textContent = tens(by.missing);
}

scene({
  end: 12.5,
  cues: { a: 5.4, b: 8, moral: 10.6, next: 11.6 },
  ask: { at: 2, wait: 7 },
  guess(value) {
    $('answer').textContent = value === 'b' ? 'Yes, B is better.' : 'B is better.';
  },
  draw(time) {
    for (const draw of drawn) draw(time);
  },
});
