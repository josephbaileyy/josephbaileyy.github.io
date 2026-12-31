import { LABELS, STILL, VIEW, attributes, draw, leader } from '../js/components/higgs-scene.js';

const alt =
  'Two beams of light meet in the middle. Four blue sprays of particles from a pair of Higgs bosons fly out of the collision and are kept, while red particles from seven background collisions along the beam mostly travel close to it, inside two shaded cones marking |cos θ| greater than 0.8, where the cut removes them';

const element = (name, values, inner = '') =>
  `<${name}${Object.entries(values)
    .map(([key, value]) => ` ${key}="${value}"`)
    .join('')}>${inner}</${name}>`;

const ball = (id, light, middle, dark) =>
  `<radialGradient id="xcc-${id}" cx="0.36" cy="0.32" r="0.75"><stop offset="0" stop-color="${light}"/><stop offset="0.45" stop-color="${middle}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`;

const { shapes, targets } = draw(STILL);

const labels = Object.entries(LABELS).map(([name, { x, y, words, colour, from, phone }]) => {
  const [first, last] = words;
  const text = element(
    'text',
    {
      'data-higgs-label': name,
      x,
      y,
      fill: colour,
      ...(phone && { style: `--phone: translate(${phone[0]}px, ${phone[1]}px)` }),
    },
    last ? `${first}<tspan>${last}</tspan>` : first,
  );
  if (!from) return text;
  const line = { d: leader(from, targets[name]), stroke: colour, 'stroke-width': 1, fill: 'none' };
  const [cx, cy] = targets[name].map((v) => v.toFixed(1));
  return `<g data-higgs-leader="${name}">${element('path', line)}${element('circle', { cx, cy, r: '1.90', fill: colour })}</g>${text}`;
});

export const higgsEvent = `<svg viewBox="0 0 ${VIEW.width} ${VIEW.height}" role="img" aria-label="${alt}"><defs>${ball('blue', '#a9d0ee', '#3f7db0', '#1f486b')}${ball('red', '#f0b3a0', '#c25a41', '#8a3420')}${ball('dark', '#8d8a82', '#34322e', '#121211')}</defs><g data-higgs="event">${shapes.map((shape) => element('path', attributes(shape))).join('')}</g>${labels.join('')}</svg>`;
