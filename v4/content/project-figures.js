// Pictures for the project cards, drawn like the research figures: soft gradients, a light
// shadow, thin axis lines and small grey labels. Each shows the project's task or finding.

const shadow = (id) =>
  `<filter id="${id}" filterUnits="userSpaceOnUse" x="-20" y="-20" width="520" height="250"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#1b1b1a" flood-opacity="0.2"/></filter>`;
const fade = (id, color, top = 0.72) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity="${top}"/><stop offset="1" stop-color="${color}"/></linearGradient>`;
const glow = (id, color) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="0.4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const label = (x, y, text, extra = '') =>
  `<text x="${x}" y="${y}" fill="#6f6d66" font-size="13"${extra}>${text}</text>`;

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
  return `<svg viewBox="0 0 480 206" role="img" aria-label="18 guests above a box of 16 cupcakes: the last two guests have no cupcake"><defs>${shadow('cup-shadow')}${fade('cup-guest', '#007d75')}${fade('cup-miss', '#aa5643')}${fade('cup-cake', '#ac7b36')}${glow('cup-glow', '#aa5643')}</defs><path d="M28 82H452M28 136H452" stroke="#dedbd3"/><g filter="url(#cup-shadow)">${guests}${cakes}</g>${label(28, 30, '18 guests')}${label(28, 158, '16 cupcakes')}${label(240, 190, 'Should the agent place the order?', ' text-anchor="middle"')}</svg>`;
}

// Can a model predict its own success?: Gemini's guesses against how often it really succeeded.
export function guessFigure() {
  const x = (p) => 150 + p * 3;
  const rows = [
    ['60-year task', 64, [0, 10], 80],
    ['6-year task', 118, [60, 80], 0],
  ];
  const grid = [50, 100]
    .map((p) => `<line x1="${x(p)}" x2="${x(p)}" y1="30" y2="148" stroke="#ece9e1"/>`)
    .join('');
  const ticks = [0, 50, 100]
    .map((p) => label(x(p), 166, `${p}%`, ' text-anchor="middle"'))
    .join('');
  const marks = rows
    .map(
      ([name, y, [lo, hi], real]) =>
        `${label(136, y + 5, name, ' text-anchor="end" fill-opacity="1" style="fill:#1b1b1a"')}<line x1="${x((lo + hi) / 2)}" x2="${x(real)}" y1="${y}" y2="${y}" stroke="#b9b5ab" stroke-width="1.4" stroke-dasharray="4 4"/><g filter="url(#guess-shadow)"><rect x="${x(lo) - 7}" y="${y - 8}" width="${(hi - lo) * 3 + 14}" height="16" rx="8" fill="url(#guess-fade)"/><path d="M${x(real)} ${y - 10}l10 10-10 10-10-10z" fill="url(#guess-metal)"/></g>`,
    )
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="On the 60-year task Gemini guessed 0 to 10 percent and succeeded 80 percent of the time; on the 6-year task it guessed 60 to 80 percent and never succeeded"><defs>${shadow('guess-shadow')}${fade('guess-fade', '#aa5643')}<linearGradient id="guess-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5953"/><stop offset="1" stop-color="#1b1b1a"/></linearGradient></defs>${grid}<path d="M150 30V148H460" fill="none" stroke="#dedbd3"/>${marks}${ticks}<rect x="138" y="186" width="20" height="10" rx="5" fill="url(#guess-fade)"/>${label(164, 196, 'Gemini’s guesses')}<g class="eval-key-measured"><path d="M298 184l7 7-7 7-7-7z" fill="url(#guess-metal)"/>${label(312, 196, 'measured')}</g></svg>`;
}

// LoRD: the same person picked out in footage from three different cameras.
export function camerasFigure() {
  const person = (cx, base, s, fill) =>
    `<g fill="${fill}"><circle cx="${cx}" cy="${base - 30 * s}" r="${6 * s}"/><path d="M${cx - 8 * s} ${base}v-${14 * s}a${8 * s} ${8 * s} 0 0 1 ${16 * s} 0v${14 * s}z"/><rect x="${cx - 6 * s}" y="${base}" width="${4.5 * s}" height="${12 * s}" rx="${2 * s}"/><rect x="${cx + 1.5 * s}" y="${base}" width="${4.5 * s}" height="${12 * s}" rx="${2 * s}"/></g>`;
  const frames = [
    [20, [[52, 142, 1.15, 'm'], [95, 134, 0.9], [118, 148, 1.25]]],
    [175, [[45, 138, 1], [80, 148, 1.3, 'm'], [120, 132, 0.85]]],
    [330, [[40, 144, 1.2], [70, 132, 0.85], [108, 140, 1.05, 'm']]],
  ];
  const target = [];
  const body = frames
    .map(([fx, people]) => {
      const drawn = people
        .map(([px, base, s, m]) => {
          if (!m) return person(fx + px, base, s, 'url(#cam-grey)');
          target.push([fx + px, base - 40 * s]);
          return `<circle cx="${fx + px}" cy="${base - 14 * s}" r="${30 * s}" fill="url(#cam-glow)"/>${person(fx + px, base, s, 'url(#cam-mark)')}`;
        })
        .join('');
      return `<rect x="${fx}" y="58" width="130" height="118" rx="7" fill="url(#cam-frame)" stroke="#d8d5e6"/><g transform="translate(${fx + 10} 66)" fill="#8a879a"><rect width="15" height="10" rx="2"/><path d="M15 3l5.5-2.8v9.6L15 7z"/></g><g filter="url(#cam-shadow)">${drawn}</g>`;
    })
    .join('');
  const links = target
    .slice(1)
    .map(
      ([x2, y2], i) =>
        `<path d="M${target[i][0]} ${target[i][1]}C${target[i][0] + 40} 26 ${x2 - 40} 26 ${x2} ${y2}" fill="none" stroke="#6b5fa0" stroke-width="1.8" stroke-dasharray="5 4"/>`,
    )
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="Three camera views of a crowd, with the same person highlighted and linked across all three"><defs>${shadow('cam-shadow')}${fade('cam-mark', '#6b5fa0')}${fade('cam-grey', '#a9a6b4', 0.6)}${glow('cam-glow', '#6b5fa0')}<linearGradient id="cam-frame" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaf7"/><stop offset="1" stop-color="#f1f0f7"/></linearGradient></defs>${body}${links}</svg>`;
}

// Probability notebook: the standardized count of heads in 20 fair flips, stepping up beside
// the normal curve it approaches (the central limit theorem). Exact values, not a sketch.
export function limitFigure() {
  const n = 20;
  const choose = (k) => Array.from({ length: k }, (_, i) => (n - i) / (i + 1)).reduce((a, b) => a * b, 1);
  const x = (z) => 240 + z * 56;
  const y = (p) => 168 - p * 134;
  // Normal distribution function by Simpson's rule from 0.
  const normal = (z) => {
    const steps = 40;
    const h = z / steps;
    const density = (t) => Math.exp((-t * t) / 2) / Math.sqrt(2 * Math.PI);
    let sum = density(0) + density(z);
    for (let i = 1; i < steps; i++) sum += density(i * h) * (i % 2 ? 4 : 2);
    return 0.5 + (sum * h) / 3;
  };
  let total = 0;
  let steps = `M${x(-3.4)} ${y(0)}`;
  for (let k = 0; k <= n; k++) {
    const z = (k - n / 2) / Math.sqrt(n / 4);
    total += choose(k) / 2 ** n;
    if (Math.abs(z) < 3.4) steps += `H${x(z).toFixed(1)}V${y(total).toFixed(1)}`;
  }
  const curve = Array.from({ length: 69 }, (_, i) => -3.4 + i / 10)
    .map((z, i) => `${i ? 'L' : 'M'}${x(z).toFixed(1)} ${y(normal(z)).toFixed(1)}`)
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="The distribution of heads in 20 coin flips rises in steps that closely follow the smooth normal curve"><path d="M${x(-3.4)} 26V168H${x(3.4)}" fill="none" stroke="#dedbd3"/><path d="${steps}H${x(3.4)}" fill="none" stroke="#2b5d86" stroke-width="2.6" stroke-linejoin="round"/><path d="${curve}" fill="none" stroke="#ac7b36" stroke-width="2" stroke-dasharray="6 5"/>${label(64, 56, '20 coin flips', ' style="fill:#2b5d86"')}${label(64, 76, 'normal curve', ' style="fill:#8a5f22"')}${label(240, 194, 'heads, compared with the average →', ' text-anchor="middle"')}</svg>`;
}
