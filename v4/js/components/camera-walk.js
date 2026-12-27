// Shows what following a person across cameras means, once, when the card comes into view.
//
// The still figure (camerasFigure in content/project-figures.js) has the same person marked
// in three camera views and joined by dashed lines. Here:
//   1. someone walks into the first view and is marked: this is the person to follow;
//   2. they walk out of it, and an outline stays where they were seen;
//   3. they walk into the second view looking like anybody else, until the line from that
//      outline reaches them and they are marked again; then the same in the third view,
//      where they stop;
//   4. the two outlines fill in, which is the still figure.
// The others in each view stroll to their places while the person is there. Nothing fades.
// Then a button in the corner plays it again (figure-turns.js, which also makes the figures
// take turns).
//
// Without JavaScript or with reduced motion, the still figure is all there is.

import { clamp, make, smooth, wipe } from './figure-drawing.js';
import { mountFigureTurn } from './figure-turns.js';

const SPEED = 0.046; // units a ms
const VIEW = 130; // width of a view
const OUTSIDE = 13; // how far past a view's edge a person is out of sight
const SLOWING = 26; // units over which the person comes to a stop at the end
const MARK = 420; // ms for the mark to cover a person
const SETS_OFF = 150; // ms after they come in that the line sets off
const DRAW = 850; // ms for a line to reach the next view
const FILL = 420; // ms for an outline to fill in
const STEP = 15; // units a step covers, for a person of size 1
const SWING = 27; // degrees a leg swings each way

// For each view: where the person passes their place in the still figure (x, from the view's
// left edge), how much nearer they come per unit walked, and where the others start from, chosen
// so that nobody stands by the person when the line reaches them.
export const VIEWS = [
  { place: 52, nearer: 0.06, others: [112, 90] },
  { place: 80, nearer: -0.05, others: [62, 92] },
  { place: 108, nearer: 0.04, others: [96, 118] },
];
const across = (VIEW + 2 * OUTSIDE) / SPEED;
const arrive = [300, 300 + across + 150, 300 + 2 * (across + 150)];
// Slowing evenly to a stop takes twice as long as walking the same way at full speed.
const stop = arrive[2] + (OUTSIDE + VIEWS[2].place + SLOWING) / SPEED;
const FILL_START = stop + 250;
const END = FILL_START + 2 * FILL + 200;

// The person in one view at one moment, or null while they are out of it. `drawn` is how much
// of the line to them is there, and `marked` how much of them is marked.
export function personAt(view, ms) {
  const since = ms - arrive[view];
  if (since < 0) return null;
  let x = since * SPEED - OUTSIDE;
  let pace = 1;
  if (view === 2) {
    const { place } = VIEWS[2];
    const left = clamp((stop - ms) / ((2 * SLOWING) / SPEED));
    if (x > place - SLOWING) x = place - SLOWING * left * left;
    pace = clamp(left * 2);
  } else if (x > VIEW + OUTSIDE) {
    return null;
  }
  const drawn = view ? smooth(clamp((since - SETS_OFF) / DRAW)) : 1;
  const marked = smooth(clamp((since - (view ? SETS_OFF + DRAW : 650)) / MARK));
  return { x, pace, drawn, marked };
}

const numbers = (text) => text.split(' ').map(Number);
const show = (node, shown) => node.setAttribute('visibility', shown ? 'inherit' : 'hidden');

// Moves something drawn at (x, y) by (dx, dy), scaled about that point.
const moved = (x, y, dx, dy, scale) =>
  `translate(${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}) scale(${scale.toFixed(3)}) translate(${-x} ${-y})`;

// Moves a person drawn standing at (cx, base) to x, and swings their legs by the distance
// they have walked. `pace` is 0 for standing.
function mover(person) {
  const [cx, base, size] = numbers(person.dataset.person);
  const legs = [...person.querySelectorAll('rect')];
  return (dx, dy, scale, walked, pace) => {
    const phase = (Math.PI * walked) / (STEP * size);
    const lift = -0.9 * size * pace * Math.abs(Math.cos(phase));
    person.setAttribute('transform', moved(cx, base, dx, dy + lift, scale));
    legs.forEach((leg, i) => {
      const side = i ? 1 : -1;
      const angle = side * SWING * pace * Math.sin(phase);
      const hip = cx + side * 3.75 * size;
      const inward = -side * 1.7 * size * pace;
      leg.setAttribute(
        'transform',
        `translate(${inward.toFixed(2)} 0) rotate(${angle.toFixed(1)} ${hip} ${base})`,
      );
    });
  };
}

function prepare(svg) {
  const links = [...svg.querySelectorAll('[data-link]')];
  // A box that a part of the figure shows through.
  const box = (id, attributes) => {
    const node = make('clipPath', { id });
    const rect = make('rect', attributes);
    node.append(rect);
    return { node, rect, url: `url(#${id})` };
  };
  const views = [...svg.querySelectorAll('[data-view]')].map((group, i) => {
    const left = Number(group.dataset.view);
    const target = group.querySelector('[data-target]');
    const [glow, person] = target.children;
    const [cx, base, size] = numbers(person.dataset.person);
    const tall = { x: cx - 20 * size, width: 40 * size };
    const [head, foot] = [base - 37 * size, base + 13 * size];

    // The person as they walk: grey, with the mark coming down over them from the head.
    const covered = box(`cam-covered-${i}`, { ...tall, y: head - 4 });
    const walker = make('g');
    const light = glow.cloneNode();
    const [plain, marked] = [person, person].map((node) => node.cloneNode(true));
    plain.setAttribute('fill', 'url(#cam-grey)');
    const held = make('g', { 'clip-path': covered.url });
    held.append(marked);
    walker.append(light, plain, held);

    // The outline left where they were seen, filled from the feet up at the end.
    const outline = person.cloneNode(true);
    Object.entries({
      fill: 'none',
      stroke: '#6b5fa0',
      'stroke-width': 1.3,
      'stroke-dasharray': '3 2.5',
    }).forEach(([key, value]) => outline.setAttribute(key, String(value)));
    const filled = box(`cam-filled-${i}`, tall);

    // The view's edge, which hides them as they come and go. In the last view they stay, and
    // the glow round them reaches a little past it, as in the still figure.
    const width = i < 2 ? VIEW : VIEW + OUTSIDE;
    const edge = box(`cam-edge-${i}`, { x: left, y: 58, width, height: 118, rx: 7 });
    const others = [...group.children]
      .filter((node) => node !== target)
      .map((node, n) => {
        const [at] = numbers(node.dataset.person);
        return { node, from: left + VIEWS[i].others[n] - at, move: mover(node) };
      });
    return {
      ...VIEWS[i],
      left,
      target,
      glow,
      person,
      walker,
      light,
      plain,
      bodies: [plain, marked].map(mover),
      covered,
      outline,
      filled,
      edge,
      others,
      at: { cx, base, size, head, foot },
      radius: Number(glow.getAttribute('r')),
    };
  });
  return {
    views,
    defs: svg.querySelector('defs'),
    links: links.map((node, i) => ({
      node,
      path: node.getAttribute('d'),
      ...wipe(svg, node, `cam-link-${i}`),
    })),
  };
}

function frame({ views, links }, ms) {
  views.forEach((view, i) => {
    const { at, others, light, bodies, covered, plain, walker, outline, target } = view;
    const { cx, base, size, head, foot } = at;

    others.forEach(({ from, move }) => {
      const long = Math.abs(from) / (0.55 * SPEED);
      const u = clamp((ms - arrive[i] + 200) / long);
      const gone = from * (1 - u);
      move(gone, 0, 1, Math.abs(gone), smooth(clamp(Math.min(u, 1 - u) * 8)));
    });

    const now = personAt(i, ms);
    const passed = ms > arrive[i] && (!now || now.x > view.place) && i < 2;
    const filling = clamp((ms - FILL_START - i * FILL) / FILL);
    show(walker, now);
    show(outline, passed && filling < 1);
    show(target, i < 2 && filling > 0);
    if (i < 2 && filling > 0) {
      const y = foot - (foot - head) * smooth(filling);
      view.filled.rect.setAttribute('y', y.toFixed(2));
      view.filled.rect.setAttribute('height', (foot - y + 2).toFixed(2));
      view.glow.setAttribute('r', (view.radius * smooth(filling)).toFixed(2));
    }
    if (now) {
      const dx = now.x - view.place;
      const dy = dx * view.nearer;
      const scale = 1 + (dy * 0.022) / size;
      bodies.forEach((move) => move(dx, dy, scale, dx, now.pace));
      const line = head + (foot - head) * now.marked;
      // The box is where the still person is, so it is moved along with the walker.
      covered.rect.setAttribute('transform', moved(cx, base, dx, dy, scale));
      covered.rect.setAttribute('height', (now.marked ? line - head + 4 : 0).toFixed(2));
      show(plain, now.marked < 1);
      light.setAttribute('cx', (cx + dx).toFixed(2));
      light.setAttribute('cy', (base + dy - 14 * size * scale).toFixed(2));
      light.setAttribute('r', (view.radius * scale * now.marked).toFixed(2));
    }

    // The line to the person follows them as far as their place in the still figure.
    if (!i) return;
    const link = links[i - 1];
    if (!now && ms < arrive[i]) {
      link.show(0);
      return;
    }
    const before = views[i - 1].at;
    const dx = now ? Math.min(0, now.x - view.place) : 0;
    const dy = dx * view.nearer;
    const x1 = before.cx;
    const x2 = cx + dx;
    const y2 = base + dy - 40 * (size + dy * 0.022);
    link.node.setAttribute(
      'd',
      `M${x1} ${before.base - 40 * before.size}C${x1 + 40} 26 ${(x2 - 40).toFixed(2)} 26 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    );
    link.show(x1 - 2 + (now?.drawn ?? 1) * (x2 - x1 + 4));
  });
}

function start(figure) {
  figure.views.forEach((view) => {
    const { target, person, outline, walker, edge, filled } = view;
    figure.defs.append(...['covered', 'filled', 'edge'].map((name) => view[name].node));
    target.before(outline);
    const held = make('g', { 'clip-path': edge.url });
    held.append(walker);
    target.after(held);
    view.held = held;
    person.setAttribute('clip-path', filled.url);
  });
  frame(figure, 0);
}

function finish(figure) {
  figure.views.forEach((view) => {
    ['covered', 'filled', 'edge'].forEach((name) => view[name].node.remove());
    view.outline.remove();
    view.held?.remove();
    view.target.removeAttribute('visibility');
    view.person.removeAttribute('clip-path');
    view.glow.setAttribute('r', String(view.radius));
    view.others.forEach(({ node }) => {
      node.removeAttribute('transform');
      node.querySelectorAll('rect').forEach((leg) => leg.removeAttribute('transform'));
    });
  });
  figure.links.forEach((link) => {
    link.still();
    link.node.setAttribute('d', link.path);
  });
}

export function mountCameraWalk(link) {
  const svg = link?.querySelector('[data-view]')?.ownerSVGElement;
  if (!svg) return { destroy() {} };
  const figure = prepare(svg);
  return mountFigureTurn(svg, 'camera views', {
    reset: () => start(figure),
    frame: (ms) => frame(figure, ms),
    finish: () => finish(figure),
    // Without the person, the views would look like a finished picture of a crowd.
    wait: () => finish(figure),
    beside: link,
    end: END,
  });
}
