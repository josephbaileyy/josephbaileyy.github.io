// Small pictures for the projects' own pages, drawn at build time. They hold no words: the
// page sets every caption and label as text, so it stays readable on a phone.
// A page's accent color (styles/project.css) is what counts; everything else is grey.
import { readFileSync } from 'node:fs';

const n = (value) => +value.toFixed(1);
const svg = (width, height, label, body) =>
  `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${body}</svg>`;

// One dot for each of `total` things, the first `marked` of them in the accent color.
export function dots({ total, marked, across, label }) {
  const gap = 20;
  const dot = (i) =>
    `<circle cx="${(i % across) * gap + 10}" cy="${Math.floor(i / across) * gap + 10}" r="7"/>`;
  const row = (from, to) => Array.from({ length: to - from }, (_, i) => dot(from + i)).join('');
  return svg(
    across * gap,
    Math.ceil(total / across) * gap,
    label,
    `<g class="counted">${row(0, marked)}</g><g class="rest">${row(marked, total)}</g>`,
  );
}

// A balance with 33 electrons on one side and one X17 on the other: about 17 MeV against
// 0.511 MeV. The sizes are drawn, not to scale.
export function balance() {
  const electrons = [11, 9, 7, 4, 2]
    .flatMap((count, row) =>
      Array.from({ length: count }, (_, i) => [112 + (i - (count - 1) / 2) * 15, 121 - row * 13.4]),
    )
    .map(([x, y]) => `<circle cx="${n(x)}" cy="${n(y)}" r="7"/>`)
    .join('');
  return svg(
    480,
    190,
    'A balance: 33 small electrons on one side weigh as much as one X17 on the other',
    `<path class="plain" d="M240 134l22 46h-44z"/><path class="ink" d="M24 131H456" stroke-width="5" stroke-linecap="round"/><g class="plain">${electrons}</g><circle class="counted" cx="368" cy="88" r="40"/>`,
  );
}

// 100 squares for GPT-2’s 124 million parameters. The 1.33 million that were trained are one.
export function oneInAHundred() {
  const square = (i) => {
    const x = (i % 20) * 22 + 21;
    const y = Math.floor(i / 20) * 22 + 45;
    return `<rect x="${x}" y="${y}" width="18" height="18" rx="3"${i === 47 ? ' class="counted"' : ''}/>`;
  };
  return svg(
    480,
    206,
    '100 squares, one of them colored: the part of the model that was trained',
    `<g class="rest">${Array.from({ length: 100 }, (_, i) => square(i)).join('')}</g>`,
  );
}

// The two problems given to Gemini, from the task’s own data (public/hidden-planet/data.json).
const planet = JSON.parse(
  readFileSync(new URL('../public/hidden-planet/data.json', import.meta.url), 'utf8'),
);

// Every position measured in the first 6 years, or in all 60, around the star.
export function measuredOrbit(years) {
  const seen = years === 6 ? planet.obs6 : planet.obs60;
  const at = ([, x, y]) => `<circle cx="${n(150 + x * 24)}" cy="${n(150 - y * 24)}" r="2.6"/>`;
  return svg(
    300,
    300,
    `Positions measured over ${years} years, around a star in the middle`,
    `<g class="counted">${seen.map(at).join('')}</g><circle class="star" cx="150" cy="150" r="9"/>`,
  );
}

// How far each of 13 other planets that fit the first 6 years puts the object from where it
// really goes, year by year.
export function driftingForecasts() {
  const x = (year) => n(20 + year * 7.3);
  const y = (au) => n(180 - au * 470);
  const lines = planet.candidates
    .filter(({ truth }) => !truth)
    .map(
      ({ dist }) =>
        `<path d="M${dist.map((au, i) => `${x(planet.driftT[i])} ${y(au)}`).join('L')}"/>`,
    )
    .join('');
  return svg(
    480,
    200,
    'Thirteen lines that agree for the first 6 years and then drift up to a third of the Earth-Sun distance away from the truth',
    `<rect class="known" x="${x(0)}" y="10" width="${n(6 * 7.3)}" height="170"/><g class="lines">${lines}</g><path class="ink" d="M${x(0)} 180H${x(60)}" stroke-width="1.5"/>`,
  );
}
