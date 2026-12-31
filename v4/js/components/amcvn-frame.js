// The opening of the AM CVn animation: where the light curve's dots come from.
//
//   1. one of the night's images before flat-fielding, dust rings and all. It is rebuilt
//      by multiplying the calibrated image back by the flat, and the caption says so;
//   2. a window onto the May 20 flat crosses it. The flat has the same rings in the
//      same places, and behind the window the image has been divided by it and the sky's
//      glow subtracted, which leaves the stars on black;
//   3. AM CVn is circled, and the image closes in on it;
//   4. the star crosses the night, leaving one dot per image. It follows the running
//      mean of the dots.
// The dots come from the final run, which divided by the April 16 flat instead. It has the
// same rings in the same places (the two flats differ by about 0.3%), so the pictures and
// captions hold for it too.
// amcvn-fold.js takes over from there. Every picture here is real. The camera saw one filter, so
// the stars' colors are ones measured elsewhere, made stronger; scripts/amcvn-frames.py
// says where each picture and color comes from. Nothing fades: edges move.

const dusty = './img/research/amcvn-dusty.webp';
const flat = './img/research/amcvn-flat.webp';
const clean = './img/research/amcvn-clean.webp';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PHOTO = { width: 480, height: 244 };
const STAR = { x: 100.8, y: 62.5 }; // AM CVn in the photo
const BAND = 120; // width of the window onto the flat
const STAMP = 13; // radius of the star's cut-out as it crosses the night
const ZOOM = 1.9;
// Phones use larger letters (styles/home.css), so a caption can need two lines there, and
// the photo then gives up a little of its lower edge, but still covers the axis behind it.
const CAPTION = { width: 472, y: 268, lines: [253, 274], photo: 234 };

const LOOK = 1900; // ms on the image as taken
const SWEEP = 2800; // ms for the flat to cross it
const REST = 350; // ms on the clean image
const CIRCLE = 500; // ms to circle AM CVn
const POINT = 650; // ms with it circled
const CLOSE = 1200; // ms to close in on it
const TRACE = 2600; // ms to cross the night
const LAND = 300; // ms for the star to shrink into the last dot
const CIRCLE_START = LOOK + SWEEP + REST;
const CLOSE_START = CIRCLE_START + CIRCLE + POINT;
const TRACE_START = CLOSE_START + CLOSE;
const LAND_START = TRACE_START + TRACE;
export const INTRO = LAND_START + LAND;

// From CIRCLE_START on, the time axis's own title is the caption, and it stays until the
// fold, so nothing flashes past in between.
const CAPTIONS = [
  [0, 'One image before cleaning, rebuilt. The rings are dust on the camera.'],
  [LOOK, 'Subtract out the atmosphere and divide out the dust.'],
];

const clamp = (u) => Math.max(0, Math.min(1, u));
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
// Even speed with soft ends, for the long crossings.
export const glide = (u) =>
  (u < 0.1 ? 5 * u * u : u > 0.9 ? 0.9 - 5 * (1 - u) ** 2 : u - 0.05) / 0.9;
const mix = (a, b, u) => a + (b - a) * u;

const make = (name, attributes = {}, ...children) => {
  const node = document.createElementNS(SVG_NS, name);
  set(node, attributes);
  node.append(...children);
  return node;
};
const set = (node, attributes) =>
  Object.entries(attributes).forEach(([key, value]) =>
    node.setAttribute(key, typeof value === 'number' ? value.toFixed(2) : value),
  );

// Fetch and decode the pictures, so the opening never starts on a blank frame.
export const loadFrames = () =>
  Promise.all(
    [dusty, flat, clean].map((src) => {
      const image = new Image();
      image.src = src;
      return image.decode();
    }),
  );

// points: [{ night, cy }] in time order, left and right: the plot's edges.
export function createIntro({ svg, points, dots, timeAxis, left, right }) {
  const clip = (id, attributes) => {
    const rect = make('rect', { y: 0, height: PHOTO.height, ...attributes });
    return { rect, node: make('clipPath', { id }, rect) };
  };
  const frameClip = clip('amcvn-photo-clip', {});
  const flatClip = clip('amcvn-flat-clip', { width: 0 });
  const cleanClip = clip('amcvn-clean-clip', { width: 0 });
  const dotsClip = clip('amcvn-dots-clip', { width: 0, height: 280 });
  const picture = (href, clipId) =>
    make('image', {
      ...PHOTO,
      href,
      preserveAspectRatio: 'none',
      ...(clipId && { 'clip-path': `url(#${clipId})` }),
    });

  const edges = [0, 1].map(() =>
    make('line', { y1: 0, y2: PHOTO.height, stroke: '#fff', 'stroke-width': 1.5 }),
  );
  const flatPicture = picture(flat, 'amcvn-flat-clip');
  const cleanPicture = picture(clean, 'amcvn-clean-clip');
  const dustyPicture = picture(dusty);
  // A plain frame in the sky's color until the pictures arrive.
  const blank = make('rect', { ...PHOTO, fill: '#1d2f63' });
  const zoomed = make('g', {}, blank, dustyPicture, cleanPicture, flatPicture, ...edges);
  const photo = make('g', { 'clip-path': 'url(#amcvn-photo-clip)' }, zoomed);
  const ring = make('circle', { fill: 'none', stroke: '#fff', 'stroke-width': 1.8, r: 0 });
  const name = make('text', {
    x: STAR.x + 20,
    y: STAR.y + 4.5,
    fill: '#fff',
    visibility: 'hidden',
  });
  name.textContent = 'AM CVn';
  const caption = make('text', { x: 240, y: 268, 'text-anchor': 'middle' });
  let shown = PHOTO.height; // how much of the photo's height there is
  const wide = (words) => {
    caption.textContent = words;
    return caption.getComputedTextLength() > CAPTION.width;
  };
  let said = '';
  const say = (words) => {
    if (words === said) return;
    said = words;
    caption.setAttribute('y', shown < PHOTO.height ? 264 : CAPTION.y);
    if (!wide(words)) return;
    // Break after the first sentence, or else at the space nearest the middle.
    const spaces = [...words.matchAll(/ /g)].map(({ index }) => index);
    const middle = words.length / 2;
    const near = spaces.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
    const at = words.includes('. ') ? words.indexOf('. ') + 1 : near;
    const lines = [words.slice(0, at), words.slice(at + 1)].map((line, i) => {
      const part = make('tspan', { x: 240, y: CAPTION.lines[i] });
      part.textContent = line;
      return part;
    });
    caption.replaceChildren(...lines);
  };
  const layer = make('g', { 'aria-hidden': 'true' }, photo, ring, name, caption);
  const clips = [frameClip, flatClip, cleanClip, dotsClip].map(({ node }) => node);
  const axisTitle = timeAxis.querySelector('text:not(.tick)');

  // Height of the star at x: the dots' running mean, about two minutes wide.
  const width = (right - left) * 0.02;
  const height = (x) => {
    let sum = 0;
    let total = 0;
    points.forEach(({ night, cy }) => {
      const weight = Math.exp(-(((night - x) / width) ** 2) / 2);
      sum += weight * cy;
      total += weight;
    });
    return sum / total;
  };

  return {
    start() {
      svg.querySelector('defs').append(...clips);
      dots.setAttribute('clip-path', 'url(#amcvn-dots-clip)');
      svg.append(layer);
      said = '';
      shown = CAPTIONS.some(([, words]) => wide(words)) ? CAPTION.photo : PHOTO.height;
      this.frame(0);
    },

    frame(ms) {
      say(CAPTIONS.findLast(([from]) => ms >= from)[1]);
      const titled = ms >= CIRCLE_START;
      caption.setAttribute('visibility', titled ? 'hidden' : 'visible');
      axisTitle.setAttribute('visibility', titled ? 'inherit' : 'hidden');

      // The window onto the flat, from off the left edge to off the right.
      const lead = clamp((ms - LOOK) / SWEEP);
      const front = glide(lead) * (PHOTO.width + BAND + 4) - 2;
      const back = front - BAND;
      set(flatClip.rect, { x: back, width: BAND });
      set(cleanClip.rect, { x: 0, width: clamp(back / PHOTO.width) * PHOTO.width });
      [back, front].forEach((x, i) => set(edges[i], { x1: x, x2: x }));
      // Once it has crossed, only the clean image is left to draw.
      const crossed = lead >= 1;
      [dustyPicture, flatPicture, ...edges].forEach((node) =>
        node.setAttribute('visibility', crossed ? 'hidden' : 'visible'),
      );

      const close = ease(clamp((ms - CLOSE_START) / CLOSE));
      const across = mix(left, right, glide(clamp((ms - TRACE_START) / TRACE)));
      const land = ease(clamp((ms - LAND_START) / LAND));
      const radius = STAMP * (1 - land);
      const centre = { x: mix(STAR.x, across, close), y: mix(STAR.y, height(across), close) };
      set(frameClip.rect, {
        x: mix(0, centre.x - radius, close),
        y: mix(0, centre.y - radius, close),
        width: mix(PHOTO.width, 2 * radius, close),
        height: mix(shown, 2 * radius, close),
        rx: mix(6, radius, close),
      });
      const zoom = mix(1, ZOOM, close);
      zoomed.setAttribute(
        'transform',
        `translate(${(centre.x - STAR.x * zoom).toFixed(2)} ${(centre.y - STAR.y * zoom).toFixed(2)}) scale(${zoom.toFixed(3)})`,
      );

      const circled = ease(clamp((ms - CIRCLE_START) / CIRCLE));
      set(ring, { cx: centre.x, cy: centre.y, r: STAMP * circled * (1 - land) });
      ring.setAttribute('visibility', circled > 0 && land < 1 ? 'visible' : 'hidden');
      name.setAttribute('visibility', circled > 0 && close === 0 ? 'visible' : 'hidden');

      set(dotsClip.rect, { x: 0, width: ms >= TRACE_START ? across + 2 * land : 0 });
    },

    finish() {
      layer.remove();
      clips.forEach((node) => node.remove());
      dots.removeAttribute('clip-path');
      axisTitle.removeAttribute('visibility');
    },
  };
}
