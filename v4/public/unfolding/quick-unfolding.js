// Which result would you trust? The numbers come from the same worked example as long.html.
import * as E from './engine.js';
import { A, B, TOLERANCE, steps } from './story.js';
import { $, ease, mix, scene } from '../quick.js';

const DRAWN = [1.8, 4.6]; // both shapes, from slow particles to fast ones
const FIXED = [9.6, 15.6]; // A goes through the unfolding steps, and the last one is B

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
const whole = (v) => `${Math.round(Math.abs(v) * 100)}%`;
const RED = [170, 86, 67];
const BLUE = [43, 93, 134];

// One result against the truth. Flat means the shape is right.
function shape(svg, notes) {
  const W = 200;
  const H = 130;
  const x = (v) => 4 + (v / E.TRUE_MAX) * (W - 8);
  const y = (r) => H - ((r - 0.7) / (1.45 - 0.7)) * H;
  const was = el('path', { fill: 'none', stroke: `rgb(${RED.join(' ')})`, 'stroke-width': 2, 'stroke-dasharray': '4 4', opacity: 0 }, svg);
  const many = el('path', { 'fill-opacity': 0.32 }, svg);
  const few = el('path', { 'fill-opacity': 0.32 }, svg);
  el('line', { x1: 0, x2: W, y1: y(1), y2: y(1), stroke: '#1b1b1a', 'stroke-width': 2 }, svg);
  const line = el('path', { fill: 'none', 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
  const words = notes.map(([tx, ty, text]) => el('text', { x: tx, y: ty }, svg, text));
  const d = (list) => list.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');
  const place = (values) => values.map((r, i) => [x(centers[i]), y(r)]);
  return (values, color, upTo, said, before, faded = 0) => {
    const points = place(values);
    // Where the shape was before it was fixed.
    if (before) was.setAttribute('d', d(place(before)));
    was.setAttribute('opacity', 0.6 * faded);
    const end = mix(points[0][0], points.at(-1)[0], upTo);
    const cut = points.filter(([a]) => a <= end);
    const next = points[cut.length];
    if (next) {
      const [a, b] = cut.at(-1);
      cut.push([end, mix(b, next[1], (end - a) / (next[0] - a))]);
    }
    const area = (clip) => `${d([[cut[0][0], y(1)], ...cut.map(([a, b]) => [a, clip(b, y(1))]), [cut.at(-1)[0], y(1)]])}Z`;
    line.setAttribute('d', d(cut));
    line.setAttribute('stroke', color);
    line.setAttribute('opacity', upTo ? 1 : 0);
    many.setAttribute('d', area(Math.min));
    few.setAttribute('d', area(Math.max));
    many.setAttribute('fill', color);
    few.setAttribute('fill', color);
    words.forEach((w) => w.setAttribute('opacity', said));
  };
}
const drawA = shape($('shape-a'), [[30, 26, 'too many'], [34, 122, 'too few']]);
const drawB = shape($('shape-b'), [[4, 26, 'line: the truth']]);
const rows = steps.map(ratios);

$('w-a').textContent = whole(A.worst);
$('w-b').textContent = whole(B.worst);
$('t-b').textContent = percent(B.total - 1);

scene({
  end: 18,
  cues: { verdict: 4.8, worst: 5.6, fix: 9.2, moral: 16.4, next: 17 },
  ask: { at: 1.6, wait: 6 },
  guess(value) {
    $('answer').textContent = value === 'b' ? 'Yes, B.' : 'It’s B.';
  },
  draw(time) {
    const drawn = ease(DRAWN, time);
    const said = ease([DRAWN[1] - 0.4, DRAWN[1] + 0.6], time);
    // The first steps change the most, so they go by the slowest.
    const at = (steps.length - 1) * ease(FIXED, time) ** 1.6;
    const [i, j, k] = [Math.floor(at), Math.ceil(at), at % 1];
    const off = Math.min(1, Math.max(0, (Math.abs(mix(steps[i].worst, steps[j].worst, k)) - TOLERANCE) / 0.1));
    const color = `rgb(${RED.map((c, n) => Math.round(mix(BLUE[n], c, off))).join(' ')})`;
    drawA(rows[i].map((r, n) => mix(r, rows[j][n], k)), color, drawn, Math.min(said, 1 - ease([FIXED[0], FIXED[0] + 1], time)), rows[0], ease([FIXED[0], FIXED[0] + 1], time));
    drawB(rows.at(-1), `rgb(${BLUE.join(' ')})`, drawn, said);
    $('t-a').textContent = percent(mix(steps[i].total, steps[j].total, k) - 1);
  },
});
