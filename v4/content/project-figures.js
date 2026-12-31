// Pictures for the project cards, drawn like the research figures: soft gradients, a light
// shadow, thin axis lines and small grey labels. Each shows the project's task or finding.

const shadow = (id) =>
  `<filter id="${id}" filterUnits="userSpaceOnUse" x="-20" y="-20" width="520" height="250"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#1b1b1a" flood-opacity="0.2"/></filter>`;
const fade = (id, color, top = 0.72) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${top}"/><stop offset="1" stop-color="${color}"/></linearGradient>`;
const glow = (id, color) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="0.4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const label = (x, y, text, extra = '') =>
  `<text x="${x}" y="${y}" fill="#62605a" font-size="13"${extra}>${text}</text>`;
// Where a part moves on phones, whose letters are larger (styles/home.css).
const phone = (x, y) => `--phone: translate(${x}px, ${y}px)`;

// Do Agents Do Due Diligence Yet?: 18 guests, a box of 16 cupcakes, two guests left without.
export function cupcakeFigure() {
  const x = (i) => 40 + i * 23.5;
  const guests = Array.from(
    { length: 18 },
    (_, i) =>
      `<g fill="url(#cup-${i < 16 ? 'guest' : 'miss'})"><circle cx="${x(i)}" cy="52" r="5.5"/><path d="M${x(i) - 7.5} 75v-6a7.5 7.5 0 0 1 15 0v6z"/></g>`,
  ).join('');
  const cakes = Array.from({ length: 18 }, (_, i) =>
    i < 16
      ? `<g><path d="M${x(i) - 6.5} 116h13l-2.3 14h-8.4z" fill="url(#cup-cake)"/><path d="M${x(i) - 7.5} 116a7.5 6.5 0 0 1 15 0z" fill="#f2e1c6"/><circle cx="${x(i)}" cy="106.5" r="2.2" fill="#aa5643"/></g>`
      : `<circle cx="${x(i)}" cy="118" r="13" fill="url(#cup-glow)"/><path d="M${x(i) - 7.5} 116a7.5 6.5 0 0 1 15 0h-1l-2.3 14h-8.4l-2.3-14z" fill="none" stroke="#aa5643" stroke-width="1.4" stroke-dasharray="3 2.5"/>`,
  ).join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="18 guests above a box of 16 cupcakes: the last two guests have no cupcake"><defs>${shadow('cup-shadow')}${fade('cup-guest', '#007d75')}${fade('cup-miss', '#aa5643')}${fade('cup-cake', '#ac7b36')}${glow('cup-glow', '#aa5643')}</defs><path d="M28 82H452M28 136H452" stroke="#dedbd3"/><g filter="url(#cup-shadow)">${guests}${cakes}</g>${label(28, 30, '18 guests')}${label(28, 158, '16 cupcakes', ` style="${phone(0, 3)}"`)}${label(240, 190, 'Should the agent place the order?', ` text-anchor="middle" style="${phone(0, 8)}"`)}</svg>`;
}

// Can a model predict its own success?: Gemini's guesses against how often it really succeeded.
export function guessFigure() {
  const x = (p) => 150 + p * 3;
  const rows = [
    ['60 years', 64, [0, 10], 80],
    ['6 years', 118, [60, 80], 0],
  ];
  const grid = [50, 100]
    .map((p) => `<line x1="${x(p)}" x2="${x(p)}" y1="30" y2="148" stroke="#ece9e1"/>`)
    .join('');
  const ticks = [0, 50, 100]
    .map((p) => label(x(p), 166, `${p}%`, ` text-anchor="middle" style="${phone(0, 3)}"`))
    .join('');
  const marks = rows
    .map(
      ([name, y, [lo, hi], real]) =>
        `${label(136, y + 5, `${name} of data`, ' text-anchor="end" class="on-wide" style="fill:#1b1b1a"')}${label(136, y - 4, name, ' text-anchor="end" class="on-phone" style="fill:#1b1b1a"')}${label(136, y + 18, 'of data', ' text-anchor="end" class="on-phone" style="fill:#1b1b1a"')}<line x1="${x((lo + hi) / 2)}" x2="${x(real)}" y1="${y}" y2="${y}" stroke="#b9b5ab" stroke-width="1.4" stroke-dasharray="4 4"/><g filter="url(#guess-shadow)"><rect x="${x(lo) - 7}" y="${y - 8}" width="${(hi - lo) * 3 + 14}" height="16" rx="8" fill="url(#guess-fade)"/><path d="M${x(real)} ${y - 10}l10 10-10 10-10-10z" fill="url(#guess-metal)"/></g>`,
    )
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="With 60 years of data Gemini guessed 0 to 10 percent and succeeded 80 percent of the time; with 6 years it guessed 60 to 80 percent and never succeeded"><defs>${shadow('guess-shadow')}${fade('guess-fade', '#aa5643')}<linearGradient id="guess-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5953"/><stop offset="1" stop-color="#1b1b1a"/></linearGradient></defs>${grid}<path d="M150 30V148H460" fill="none" stroke="#dedbd3"/>${marks}${ticks}<g style="${phone(-94, 5)}"><rect x="138" y="186" width="20" height="10" rx="5" fill="url(#guess-fade)"/>${label(164, 196, 'Gemini’s guesses')}</g><g style="${phone(-32, 5)}"><path d="M298 184l7 7-7 7-7-7z" fill="url(#guess-metal)"/>${label(312, 196, 'real success rate')}</g></svg>`;
}

// LoRD: the same person picked out in footage from three different cameras. The parts named
// in data-* are what js/components/camera-walk.js moves; people are listed from back to front.
export function camerasFigure() {
  // Opaque, because people pass in front of each other.
  const solid = (id, top, foot) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${foot}"/></linearGradient>`;
  const person = (cx, base, s, fill) =>
    `<g data-person="${cx} ${base} ${s}" fill="${fill}"><circle cx="${cx}" cy="${base - 30 * s}" r="${6 * s}"/><path d="M${cx - 8 * s} ${base}v-${14 * s}a${8 * s} ${8 * s} 0 0 1 ${16 * s} 0v${14 * s}z"/><rect x="${cx - 6 * s}" y="${base}" width="${4.5 * s}" height="${12 * s}" rx="${2 * s}"/><rect x="${cx + 1.5 * s}" y="${base}" width="${4.5 * s}" height="${12 * s}" rx="${2 * s}"/></g>`;
  const frames = [
    [20, [[95, 134, 0.9], [52, 142, 1.15, 'm'], [118, 148, 1.25]]],
    [175, [[120, 132, 0.85], [45, 138, 1], [80, 148, 1.3, 'm']]],
    [330, [[70, 132, 0.85], [108, 140, 1.05, 'm'], [40, 144, 1.2]]],
  ];
  const target = [];
  const body = frames
    .map(([fx, people]) => {
      const drawn = people
        .map(([px, base, s, m]) => {
          if (!m) return person(fx + px, base, s, 'url(#cam-grey)');
          target.push([fx + px, base - 40 * s]);
          return `<g data-target><circle cx="${fx + px}" cy="${base - 14 * s}" r="${30 * s}" fill="url(#cam-glow)"/>${person(fx + px, base, s, 'url(#cam-mark)')}</g>`;
        })
        .join('');
      return `<rect x="${fx}" y="58" width="130" height="118" rx="7" fill="url(#cam-frame)" stroke="#d8d5e6"/><g transform="translate(${fx + 10} 66)" fill="#8a879a"><rect width="15" height="10" rx="2"/><path d="M15 3l5.5-2.8v9.6L15 7z"/></g><g data-view="${fx}" filter="url(#cam-shadow)">${drawn}</g>`;
    })
    .join('');
  const links = target
    .slice(1)
    .map(
      ([x2, y2], i) =>
        `<path data-link d="M${target[i][0]} ${target[i][1]}C${target[i][0] + 40} 26 ${x2 - 40} 26 ${x2} ${y2}" fill="none" stroke="#6b5fa0" stroke-width="1.8" stroke-dasharray="5 4"/>`,
    )
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="Three camera views of a crowd, with the same person highlighted and linked across all three"><defs>${shadow('cam-shadow')}${solid('cam-mark', '#8a7fb1', '#6b5fa0')}${solid('cam-grey', '#c4c2cc', '#a9a6b4')}${glow('cam-glow', '#6b5fa0')}<linearGradient id="cam-frame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaf7"/><stop offset="1" stop-color="#f1f0f7"/></linearGradient></defs>${body}${links}</svg>`;
}

// Probability notebook: the chance of each number of heads in 20 fair flips, under the bell
// curve it approaches (the central limit theorem). Exact values, not a sketch.
export function limitFigure() {
  const n = 20;
  const choose = (k) => Array.from({ length: k }, (_, i) => (n - i) / (i + 1)).reduce((a, b) => a * b, 1);
  const x = (heads) => 240 + (heads - n / 2) * 21;
  const y = (p) => 152 - p * 680;
  const bars = Array.from({ length: 17 }, (_, i) => i + 2)
    .map((k) => {
      const top = y(choose(k) / 2 ** n);
      return `<rect x="${x(k) - 8}" y="${top.toFixed(1)}" width="16" height="${(y(0) - top).toFixed(1)}"/>`;
    })
    .join('');
  const bell = (heads) => Math.exp((-2 * (heads - n / 2) ** 2) / n) / Math.sqrt((Math.PI * n) / 2);
  const curve = Array.from({ length: 73 }, (_, i) => 1 + i / 4)
    .map((heads, i) => `${i ? 'L' : 'M'}${x(heads).toFixed(1)} ${y(bell(heads)).toFixed(1)}`)
    .join('');
  const ticks = [5, 10, 15].map((k) => label(x(k), 171, k, ` text-anchor="middle" style="${phone(0, 3)}"`)).join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="The chance of each number of heads in 20 coin flips, drawn as bars that closely follow a bell curve"><defs>${fade('limit-bar', '#2b5d86', 0.55)}</defs><g fill="url(#limit-bar)">${bars}</g><path d="M${x(1)} ${y(0)}H${x(19)}" stroke="#dedbd3"/><path d="${curve}" fill="none" stroke="#ac7b36" stroke-width="2.4" stroke-dasharray="6 5"/>${label(56, 50, '20 coin flips', ' style="fill:#2b5d86"')}${label(56, 72, 'bell curve', ` style="fill:#8a5f22;${phone(0, 4)}"`)}${ticks}${label(240, 194, 'number of heads', ` text-anchor="middle" style="${phone(0, 8)}"`)}</svg>`;
}
