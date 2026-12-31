// The short version of the unfolding demo. Its numbers come from the same worked example as long.html.
import * as E from './engine.js';
import { A, B, TOLERANCE, steps as results } from './story.js';
import { $, steps, tween, calm } from '../quick.js';

const NS = 'http://www.w3.org/2000/svg';
function el(name, attrs, parent, text) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}
const centers = E.binWidths.map((w, i) => E.TRUTH_EDGES[i] + w / 2);
const ratios = (r) => Array.from(r.coarse, (v, i) => v / E.NATURE_TRUTH[i]);
const percent = (v) => `${Number((Math.abs(v) * 100).toFixed(1))}%`;

// One result against the truth. Flat means the shape is right.
function shape(svg, w, h, lo, hi) {
  const x = (v) => 6 + (v / E.TRUE_MAX) * (w - 12);
  const y = (r) => h - ((r - lo) / (hi - lo)) * h;
  svg.replaceChildren();
  const many = el('path', { fill: '#aa5643', 'fill-opacity': 0.32 }, svg);
  const few = el('path', { fill: '#aa5643', 'fill-opacity': 0.32 }, svg);
  el('line', { x1: 0, x2: w, y1: y(1), y2: y(1), stroke: '#1b1b1a', 'stroke-width': 2 }, svg);
  const line = el('path', { fill: 'none', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
  const draw = (vals, color, upTo = 1) => {
    // Only the part of the shape past the grey zone is wrong enough to shade.
    const pts = vals.map((r, i) => [x(centers[i]), y(r)]);
    const end = pts[0][0] + (pts.at(-1)[0] - pts[0][0]) * upTo;
    const cut = [];
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][0] <= end) cut.push(pts[i]);
      else {
        const [a, b] = [pts[i - 1], pts[i]];
        const f = (end - a[0]) / (b[0] - a[0]);
        cut.push([end, a[1] + (b[1] - a[1]) * f]);
        break;
      }
    }
    const d = (list) => list.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');
    line.setAttribute('d', d(cut));
    line.setAttribute('stroke', color);
    const area = (clip) => `${d([[cut[0][0], y(1)], ...cut.map(([a, b]) => [a, clip(b, y(1))]), [cut.at(-1)[0], y(1)]])}Z`;
    many.setAttribute('d', area(Math.min));
    few.setAttribute('d', area(Math.max));
  };
  return { draw, x, y };
}

const nav = steps(4, {
  1() {
    document.querySelector('.pair').classList.remove('done');
    for (const c of ['a', 'b']) {
      $(`pick-${c}`).disabled = false;
      $(`pick-${c}`).removeAttribute('aria-pressed');
      $(`shape-${c}`).toggleAttribute('hidden', true);
    }
  },
  2: compare,
  3: () => fix(Number($('steps').value), 0),
  4: mine,
});

$('t-a').textContent = percent(A.total - 1);
$('t-b').textContent = percent(B.total - 1);
let picked = 'b';
for (const c of ['a', 'b'])
  $(`pick-${c}`).addEventListener('click', () => {
    picked = c;
    nav.go(2);
  });

function compare() {
  $('verdict').textContent = picked === 'b' ? 'Yes, B.' : 'It’s B.';
  document.querySelector('.pair').classList.add('done');
  for (const [c, result, color] of [['a', A, '#aa5643'], ['b', B, '#2b5d86']]) {
    $(`pick-${c}`).disabled = true;
    $(`pick-${c}`).setAttribute('aria-pressed', String(c === picked));
    const svg = $(`shape-${c}`);
    svg.toggleAttribute('hidden', false);
    const s = shape(svg, 200, 146, 0.66, 1.45);
    const words = c === 'a'
      ? [el('text', { x: 38, y: 40 }, svg, 'too many'), el('text', { x: 42, y: 122 }, svg, 'too few')]
      : [el('text', { x: 200, y: 122, 'text-anchor': 'end' }, svg, 'line: the truth')];
    words.forEach((w) => w.setAttribute('opacity', 0));
    tween(`shape-${c}`, 2200, (f) => {
      s.draw(ratios(result), color, f);
      words.forEach((w) => w.setAttribute('opacity', Math.max(0, f * 3 - 2)));
    });
  }
  $('shapes').textContent = `Compared with the truth, A is ${percent(A.worst)} off at its worst and B is ${percent(B.worst)}.`;
}

let shown = ratios(results[0]);
let big;
function fix(step, ms = 450) {
  if (!big) {
    const small = window.matchMedia('(max-width: 560px)').matches;
    $('fix').setAttribute('viewBox', small ? '0 0 640 420' : '0 0 640 300');
    big = shape($('fix'), 640, small ? 370 : 262, 0.8, 1.45);
    el('text', { x: 640, y: big.y(1) + (small ? 52 : 36), 'text-anchor': 'end' }, $('fix'), 'line: the truth');
    el('text', { x: 0, y: small ? 410 : 292 }, $('fix'), 'slow particles');
    el('text', { x: 640, y: small ? 410 : 292, 'text-anchor': 'end' }, $('fix'), 'fast');
  }
  const from = shown;
  const to = ratios(results[step]);
  const off = Math.abs(results[step].worst) > TOLERANCE;
  tween('fix', ms, (f) => {
    shown = to.map((v, i) => from[i] + (v - from[i]) * f);
    big.draw(shown, off ? '#aa5643' : '#2b5d86');
  });
  $('worst').textContent = `${Math.round(Math.abs(results[step].worst) * 100)}% off`;
  $('worst').className = off ? 'bad' : 'good';
  if (step === results.length - 1) $('to-mine').hidden = false;
}
$('steps').addEventListener('input', (e) => fix(Number(e.target.value)));
$('to-fix').addEventListener('click', () => nav.go(3));
$('to-mine').addEventListener('click', () => nav.go(4));

// One dot per published result: 182 of 205 within 10%, the same count as the research page.
function mine() {
  const svg = $('mine');
  if (svg.childElementCount) return;
  const dots = Array.from({ length: 205 }, (_, i) =>
    el('circle', { cx: 8 + (i % 41) * 15.6, cy: 20 + Math.floor(i / 41) * 32, r: 5.6, fill: '#c9c5ba' }, svg));
  let done = 0;
  tween('mine', calm ? 0 : 1800, (f) => {
    for (; done < Math.round(182 * f); done++) dots[done].setAttribute('fill', '#2b5d86');
  });
}
nav.go(1, true);
