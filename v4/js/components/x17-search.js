// Shows how the X17 search works, once, the first time the card comes into view.
//
// The still figure (content/research-figures.js, drawn by scripts/research-schematics.py)
// is a small simulation with a test signal added at 17 MeV, not a measurement, and says so
// from the first frame. Here:
//   1. the simulated data is drawn dot by dot from left to right;
//   2. the background learned from those dots is drawn from left to right, and passes
//      under the few that stand too high;
//   3. the test signal rises slowly from that line up to those dots, and its label is
//      drawn from left to right.
// A button in the corner then plays it again. Nothing fades. The background's drop shadow
// is left off while the figure moves, as in amcvn-fold.js, and the last frame is exactly
// the still figure.
//
// Without JavaScript or with reduced motion, the still figure is all there is.

import { glide } from './amcvn-frame.js';
import { replayButton } from './replay-button.js';

const HOLD = 300; // ms showing the empty plot
const DATA = 3600; // ms to draw the dots
const LINE = 3600; // ms to draw the learned background
const RISE = 2800; // ms for the signal to rise from it
const LABEL = 1100; // ms to draw the signal's label
const BEAT = 500; // ms between those
const LINE_START = HOLD + DATA + BEAT;
const RISE_START = LINE_START + LINE + BEAT;
const LABEL_START = RISE_START + RISE + BEAT / 2;
const END = LABEL_START + LABEL;
const REACH = 8; // units over which a dot grows as the front passes it
const clamp = (u) => Math.max(0, Math.min(1, u));
const smooth = (u) => u * u * (3 - 2 * u);
const SVG_NS = 'http://www.w3.org/2000/svg';

const read = (node) =>
  node
    .getAttribute('points')
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split(',').map(Number));
const write = (node, points) =>
  node.setAttribute('points', points.map(([x, y]) => `${x},${y.toFixed(1)}`).join(' '));

function prepare(svg) {
  const part = (name) => svg.querySelector(`[data-x17="${name}"]`);
  const box = svg.viewBox.baseVal;
  const dots = [...part('dots').querySelectorAll('circle')].map((node) => ({
    node,
    x: Number(node.getAttribute('cx')),
    r: Number(node.getAttribute('r')),
  }));
  const background = read(part('background').querySelector('polyline'));

  // Each wipe uncovers what it holds from left to right, starting at x.
  const wipe = (name, x) => {
    const node = document.createElementNS(SVG_NS, 'clipPath');
    node.id = `x17-wipe-${name}`;
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(box.y));
    rect.setAttribute('height', String(box.height));
    node.append(rect);
    return { node, rect, x, held: part(name) };
  };

  // The fill's outline runs along the top of the signal, then back along the background.
  const signal = part('signal');
  const fill = part('fill');
  const top = read(signal);
  const base = read(fill).slice(top.length).reverse();
  return {
    svg,
    dots,
    left: background[0][0],
    right: background.at(-1)[0],
    wipes: [wipe('background', box.x), wipe('label', top[0][0])],
    signal,
    fill,
    top,
    base,
    still: [signal, fill].map((node) => [node, node.getAttribute('points')]),
    shadowed: [...svg.querySelectorAll('[data-x17] [filter]')].map((node) => [
      node,
      node.getAttribute('filter'),
    ]),
  };
}

function frame(figure, ms) {
  const { dots, left, right, wipes, signal, fill, top, base } = figure;
  const [background, label] = wipes;

  const front = left + glide(clamp((ms - HOLD) / DATA)) * (right - left + REACH);
  dots.forEach((dot) => {
    const grown = clamp((front - dot.x) / REACH);
    if (grown === dot.grown) return;
    dot.grown = grown;
    dot.node.setAttribute('r', (dot.r * grown).toFixed(2));
  });

  // A little past the end, so the line's round cap is whole.
  const drawn = glide(clamp((ms - LINE_START) / LINE)) * (right + 6 - left);
  background.rect.setAttribute('width', drawn > 0 ? (left - background.x + drawn).toFixed(1) : '0');

  const risen = smooth(clamp((ms - RISE_START) / RISE));
  const visibility = risen > 0 ? 'inherit' : 'hidden';
  [signal, fill].forEach((node) => node.setAttribute('visibility', visibility));
  if (risen !== figure.risen) {
    figure.risen = risen;
    const now = top.map(([x, y], i) => [x, base[i][1] + (y - base[i][1]) * risen]);
    write(signal, now);
    write(fill, [...now, ...base.toReversed()]);
  }

  const told = smooth(clamp((ms - LABEL_START) / LABEL));
  label.rect.setAttribute('width', (told * (right + 20 - label.x)).toFixed(1));
}

function start(figure) {
  const { svg, wipes, shadowed } = figure;
  wipes.forEach(({ node, held }) => {
    svg.querySelector('defs').append(node);
    held.setAttribute('clip-path', `url(#${node.id})`);
  });
  shadowed.forEach(([node]) => node.removeAttribute('filter'));
  frame(figure, 0);
}

function finish(figure) {
  const { dots, wipes, still, shadowed } = figure;
  dots.forEach((dot) => {
    dot.grown = 1;
    dot.node.setAttribute('r', String(dot.r));
  });
  wipes.forEach(({ node, held }) => {
    held.removeAttribute('clip-path');
    node.remove();
  });
  figure.risen = 1;
  still.forEach(([node, points]) => {
    node.setAttribute('points', points);
    node.removeAttribute('visibility');
  });
  shadowed.forEach(([node, filter]) => node.setAttribute('filter', filter));
}

export function mountX17Search(root) {
  const svg = root?.querySelector('[data-x17="dots"]')?.ownerSVGElement;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  if (!svg || !('IntersectionObserver' in window) || reduce?.matches) return { destroy() {} };

  const figure = prepare(svg);
  const button = replayButton('X17 search');
  let raf = 0;
  // Start from the empty plot, so the dots are the first thing drawn.
  start(figure);

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    finish(figure);
    button.classList.remove('is-playing');
  };
  const play = () => {
    button.classList.add('is-playing');
    let begin; // from the first frame's own clock, which can run behind performance.now()
    const step = (now) => {
      begin ??= now;
      const ms = now - begin;
      if (ms >= END || reduce?.matches) {
        stop();
        svg.after(button);
        return;
      }
      frame(figure, ms);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  button.addEventListener('click', () => {
    if (raf) return;
    start(figure);
    play();
  });

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      play();
    },
    { threshold: 0.5 },
  );
  observer.observe(svg);

  return {
    destroy() {
      observer.disconnect();
      stop();
      button.remove();
    },
  };
}
