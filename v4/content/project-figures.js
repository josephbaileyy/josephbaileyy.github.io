// Plain pictures for the project cards: each shows the project's finding or task at a glance.

// Do Agents Do Due Diligence Yet?: 18 guests, a box of 16 cupcakes, two guests left without.
export function cupcakeFigure() {
  const x = (i) => 33 + i * 24.6;
  const guests = Array.from(
    { length: 18 },
    (_, i) =>
      `<g fill="${i < 16 ? '#436448' : '#b54a3c'}"><circle cx="${x(i)}" cy="58" r="6"/><path d="M${x(i) - 8} 82v-6a8 8 0 0 1 16 0v6z"/></g>`,
  ).join('');
  const cakes = Array.from({ length: 18 }, (_, i) =>
    i < 16
      ? `<g><path d="M${x(i) - 7} 112h14l-2.5 15h-9z" fill="#b56539"/><path d="M${x(i) - 8} 112a8 7 0 0 1 16 0z" fill="#f1c7b2"/><circle cx="${x(i)}" cy="102" r="2.4" fill="#c4433a"/></g>`
      : `<path d="M${x(i) - 8} 112a8 7 0 0 1 16 0h-1l-2.5 15h-9l-2.5-15z" fill="none" stroke="#b54a3c" stroke-width="1.5" stroke-dasharray="3 3"/>`,
  ).join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="18 guests above a box of 16 cupcakes: the last two guests have no cupcake"><text x="22" y="34" fill="#436448" font-size="14" font-weight="600">18 guests</text>${guests}${cakes}<text x="22" y="152" fill="#b56539" font-size="14" font-weight="600">16 cupcakes</text><text x="240" y="190" text-anchor="middle" fill="#436448" font-size="15">Should the agent place the order?</text></svg>`;
}

// Can a model predict its own success?: Gemini's guesses against how often it really succeeded.
export function guessFigure() {
  const x = (p) => 150 + p * 3;
  const rows = [
    ['60-year task', 62, [0, 10], 80],
    ['6-year task', 122, [60, 80], 0],
  ];
  const ticks = [0, 50, 100]
    .map(
      (p) =>
        `<line x1="${x(p)}" x2="${x(p)}" y1="36" y2="150" stroke="#d7dbe3"/><text x="${x(p)}" y="168" text-anchor="middle" fill="#5b6270" font-size="13">${p}%</text>`,
    )
    .join('');
  const marks = rows
    .map(
      ([label, y, [lo, hi], real]) =>
        `<text x="134" y="${y + 5}" text-anchor="end" fill="#1b1b1a" font-size="15">${label}</text><line x1="${x((lo + hi) / 2)}" x2="${x(real)}" y1="${y}" y2="${y}" stroke="#9aa1ad" stroke-width="1.5" stroke-dasharray="4 4"/><rect x="${x(lo) - 7}" y="${y - 9}" width="${(hi - lo) * 3 + 14}" height="18" rx="9" fill="#e8673f"/><path d="M${x(real)} ${y - 11}l11 11-11 11-11-11z" fill="#fff" stroke="#1b1b1a" stroke-width="2.5"/>`,
    )
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="On the 60-year task Gemini guessed 0 to 10 percent and succeeded 80 percent of the time; on the 6-year task it guessed 60 to 80 percent and never succeeded">${ticks}${marks}<g font-size="13" fill="#1b1b1a"><rect x="128" y="186" width="22" height="12" rx="6" fill="#e8673f"/><text x="158" y="197">Gemini’s guesses</text><path d="M300 185l7 7-7 7-7-7z" fill="#fff" stroke="#1b1b1a" stroke-width="2"/><text x="315" y="197">measured</text></g></svg>`;
}

// LoRD: the same person picked out in footage from three different cameras.
export function camerasFigure() {
  const person = (cx, base, s, color) =>
    `<g fill="${color}"><circle cx="${cx}" cy="${base - 30 * s}" r="${6 * s}"/><path d="M${cx - 8 * s} ${base}v-${14 * s}a${8 * s} ${8 * s} 0 0 1 ${16 * s} 0v${14 * s}z"/><rect x="${cx - 6 * s}" y="${base}" width="${4.5 * s}" height="${12 * s}" rx="${2 * s}"/><rect x="${cx + 1.5 * s}" y="${base}" width="${4.5 * s}" height="${12 * s}" rx="${2 * s}"/></g>`;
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
          if (m) target.push([fx + px, base - 40 * s]);
          return person(fx + px, base, s, m ? '#2b5d86' : '#a3abb3');
        })
        .join('');
      return `<rect x="${fx}" y="58" width="130" height="118" rx="8" fill="#fbfcfd" stroke="#c9d0d6"/><g transform="translate(${fx + 10} 66)" fill="#5f6b75"><rect width="16" height="11" rx="2"/><path d="M16 3.5l6-3v10l-6-3z"/></g>${drawn}`;
    })
    .join('');
  const links = target
    .slice(1)
    .map(
      ([x2, y2], i) =>
        `<path d="M${target[i][0]} ${target[i][1]}C${target[i][0] + 40} 26 ${x2 - 40} 26 ${x2} ${y2}" fill="none" stroke="#2b5d86" stroke-width="2" stroke-dasharray="5 4"/>`,
    )
    .join('');
  return `<svg viewBox="0 0 480 206" role="img" aria-label="Three camera views of a crowd, with the same person highlighted and linked across all three">${body}${links}</svg>`;
}
