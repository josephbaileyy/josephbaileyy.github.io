// Which result would you trust? The numbers come from the same worked example as long.html.
import * as E from './engine.js';
import { A, B } from './story.js';
import { $, ease, mix, scene } from '../quick.js';

const DRAWN = [1.8, 4.6]; // both shapes, from slow particles to fast ones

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
const RED = '#aa5643';
const BLUE = '#2b5d86';

// One result against the right count. Flat means it is right for slow and fast particles alike.
function shape(svg, color, values, notes) {
  const W = 200;
  const H = 130;
  const x = (v) => 4 + (v / E.TRUE_MAX) * (W - 8);
  const y = (r) => H - ((r - 0.7) / (1.45 - 0.7)) * H;
  const area = el('path', { fill: color, 'fill-opacity': 0.32 }, svg);
  el('line', { x1: 0, x2: W, y1: y(1), y2: y(1), stroke: '#1b1b1a', 'stroke-width': 2 }, svg);
  const line = el('path', { fill: 'none', stroke: color, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
  el('text', { x: W, y: y(1) + 22, 'text-anchor': 'end' }, svg, 'correct count');
  el('text', { x: 0, y: H + 18 }, svg, 'slow particles');
  el('text', { x: W, y: H + 18, 'text-anchor': 'end' }, svg, 'fast');
  const words = notes.map(([tx, ty, text]) => el('text', { x: tx, y: ty, fill: color, class: 'note' }, svg, text));
  const d = (list) => list.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');
  const points = values.map((r, i) => [x(centers[i]), y(r)]);
  return (upTo, said) => {
    const end = mix(points[0][0], points.at(-1)[0], upTo);
    const cut = points.filter(([a]) => a <= end);
    const next = points[cut.length];
    if (next) {
      const [a, b] = cut.at(-1);
      cut.push([end, mix(b, next[1], (end - a) / (next[0] - a))]);
    }
    line.setAttribute('d', d(cut));
    line.setAttribute('opacity', upTo ? 1 : 0);
    area.setAttribute('d', `${d([[cut[0][0], y(1)], ...cut, [cut.at(-1)[0], y(1)]])}Z`);
    words.forEach((w) => w.setAttribute('opacity', said));
  };
}
const drawA = shape($('shape-a'), RED, ratios(A), [[30, 26, 'too many'], [20, 120, 'too few']]);
const drawB = shape($('shape-b'), BLUE, ratios(B), []);

$('w-a').textContent = whole(A.worst);
$('w-b').textContent = whole(B.worst);
$('t-a').textContent = percent(A.total - 1);
$('t-b').textContent = percent(B.total - 1);

scene({
  end: 11,
  cues: { verdict: 5, worst: 7, moral: 9.4, next: 10 },
  ask: { at: 1.6, wait: 7 },
  guess(value) {
    $('answer').textContent = value === 'b' ? 'Yes, B is better.' : 'B is the better one.';
  },
  draw(time) {
    const drawn = ease(DRAWN, time);
    const said = ease([DRAWN[1] - 0.4, DRAWN[1] + 0.6], time);
    drawA(drawn, said);
    drawB(drawn, said);
  },
});
