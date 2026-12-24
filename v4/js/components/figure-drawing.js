// Small tools the research cards' animations share: lines drawn along their length, and
// labels or curves drawn from left to right. Each remembers what it last showed, so a
// part that is not moving costs nothing, and each can put the still picture back.

const SVG_NS = 'http://www.w3.org/2000/svg';

export const clamp = (u) => Math.max(0, Math.min(1, u));
export const smooth = (u) => u * u * (3 - 2 * u);
export const make = (name, attributes = {}) => {
  const node = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
};

// Waits for the picture inside a figure, so it never plays over an empty one. A picture
// that is slow or missing doesn't hold it up for good.
export function pictureIn(svg, patience = 3000) {
  const image = new Image();
  image.src = svg.querySelector('image').getAttribute('href');
  const late = new Promise((resolve) => {
    setTimeout(resolve, patience);
  });
  return Promise.race([image.decode().catch(() => {}), late]);
}

// A line drawn from its start: show(to), or show(to, from) to leave out its beginning.
export function stroke(node) {
  let last = '';
  return {
    show(to, from = 0) {
      const now = `${to.toFixed(3)} ${from.toFixed(3)}`;
      if (now === last) return;
      last = now;
      // Hidden when empty, or its round cap would leave a dot.
      node.setAttribute('visibility', to > from ? 'inherit' : 'hidden');
      node.setAttribute('pathLength', '1');
      node.setAttribute('stroke-dasharray', `${Math.max(0, to - from).toFixed(3)} 2`);
      node.setAttribute('stroke-dashoffset', (-from).toFixed(3));
    },
    still() {
      last = '';
      ['visibility', 'pathLength', 'stroke-dasharray', 'stroke-dashoffset'].forEach((name) =>
        node.removeAttribute(name),
      );
    },
  };
}

// Draws `held` from left to right: show(x) shows what lies left of x.
export function wipe(svg, held, id) {
  const box = svg.viewBox.baseVal;
  const clip = make('clipPath', { id });
  // Wider than the figure: on phones, labels may run a little past its edge.
  const left = box.x - 20;
  const rect = make('rect', { x: left, y: box.y - 20, height: box.height + 40, width: 0 });
  clip.append(rect);
  let last;
  return {
    show(x) {
      if (!clip.isConnected) {
        svg.append(clip);
        held.setAttribute('clip-path', `url(#${id})`);
      }
      if (x === last) return;
      last = x;
      rect.setAttribute('width', Math.max(0, x - left).toFixed(1));
    },
    still() {
      last = undefined;
      held.removeAttribute('clip-path');
      clip.remove();
    },
  };
}
