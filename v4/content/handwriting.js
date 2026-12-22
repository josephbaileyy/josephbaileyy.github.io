// Hand-drawn dates for the Instagram prints. Each digit is a few marker strokes
// drawn on a 8 x 14 grid (y grows downward, 14 is the baseline). Every time a
// digit is written, its points, slant, size, ink and spacing are nudged by a
// seeded random number generator, so no two copies of a digit match, but the
// same post always gets the same handwriting.

const GLYPHS = {
  0: {
    w: 7.6,
    s: [
      [
        [4.2, 0.4],
        [1.5, 2.2],
        [0.5, 7],
        [1.4, 11.8],
        [3.9, 13.6],
        [6.4, 12.2],
        [7.4, 7.2],
        [6.7, 2.4],
        [4.6, 0.3],
        [3.2, 0.9],
      ],
    ],
  },
  1: {
    w: 4.6,
    s: [
      [
        [1.3, 3],
        [3.2, 1.4],
        [4.3, 0.3],
      ],
      [
        [4.3, 0.3],
        [4.2, 5],
        [4.1, 9.5],
        [4, 13.7],
      ],
    ],
  },
  2: {
    w: 7.4,
    s: [
      [
        [0.7, 3.4],
        [1.8, 1.2],
        [4.2, 0.3],
        [6.4, 1.4],
        [6.8, 4],
        [5.4, 7],
        [3, 10.2],
        [0.6, 13.5],
      ],
      [
        [0.6, 13.5],
        [3.6, 13.3],
        [7.3, 13.5],
      ],
    ],
  },
  3: {
    w: 7.2,
    s: [
      [
        [0.8, 1.7],
        [3.4, 0.3],
        [6, 1],
        [6.4, 3.8],
        [4.6, 5.8],
        [3.2, 6.5],
      ],
      [
        [3.2, 6.5],
        [5.6, 7],
        [7, 9.6],
        [6.4, 12.4],
        [4, 13.7],
        [1.6, 13.3],
        [0.4, 11.9],
      ],
    ],
  },
  4: {
    w: 7.6,
    s: [
      [
        [5.2, 0.3],
        [3.3, 4],
        [1.6, 7],
        [0.4, 9.4],
      ],
      [
        [0.4, 9.4],
        [4, 9.3],
        [7.6, 9],
      ],
      [
        [5.8, 4.2],
        [5.7, 8.8],
        [5.5, 13.7],
      ],
    ],
  },
  5: {
    w: 7.3,
    s: [
      [
        [6.9, 0.5],
        [4.2, 0.3],
        [1.5, 0.6],
      ],
      [
        [1.5, 0.6],
        [1.2, 3.6],
        [0.9, 6.5],
      ],
      [
        [0.9, 6.5],
        [3.2, 5.4],
        [6, 6.2],
        [7.1, 9.2],
        [6, 12.6],
        [3.4, 13.7],
        [0.6, 12.5],
      ],
    ],
  },
  6: {
    w: 7.2,
    s: [
      [
        [5.9, 0.3],
        [3.1, 2.4],
        [1.1, 6.2],
        [0.6, 10.2],
        [2, 13.2],
        [4.5, 13.7],
        [6.7, 11.8],
        [6.7, 8.8],
        [4.4, 7.2],
        [1.8, 8],
        [0.7, 9.9],
      ],
    ],
  },
  7: {
    w: 7.4,
    s: [
      [
        [0.4, 0.7],
        [3.9, 0.4],
        [7.4, 0.5],
      ],
      [
        [7.4, 0.5],
        [5.4, 4.8],
        [3.6, 9.4],
        [2.6, 13.7],
      ],
    ],
  },
  8: {
    w: 7.4,
    s: [
      [
        [6.3, 2.3],
        [4, 0.3],
        [1.5, 1.4],
        [1.5, 4.3],
        [4, 6.5],
        [6.5, 8.7],
        [6.8, 11.9],
        [4.1, 13.7],
        [1.2, 12.5],
        [1.1, 9.5],
        [3.5, 7.1],
        [6.1, 4.7],
        [6.4, 2.3],
        [4.8, 0.5],
      ],
    ],
  },
  9: {
    w: 7.2,
    s: [
      [
        [6.5, 3.1],
        [4.6, 0.4],
        [1.7, 1],
        [0.7, 3.9],
        [2.3, 6.5],
        [5, 6.3],
        [6.6, 3.6],
      ],
      [
        [6.7, 1.6],
        [6.6, 6.8],
        [6.1, 13.7],
      ],
    ],
  },
  '.': {
    w: 2.4,
    s: [
      [
        [1.1, 13.1],
        [1.4, 13.3],
      ],
    ],
    dot: true,
  },
  '/': {
    w: 5.6,
    s: [
      [
        [5.4, 2],
        [3, 7.6],
        [0.6, 13.2],
      ],
    ],
  },
  '-': {
    w: 3.4,
    s: [
      [
        [0.3, 8],
        [1.7, 7.8],
        [3.1, 7.7],
      ],
    ],
  },
  '–': {
    w: 5,
    s: [
      [
        [0.3, 8],
        [2.4, 7.8],
        [4.7, 7.6],
      ],
    ],
  },
};

// Small seeded generator (mulberry32) from a string.
function rng(seed) {
  let a = 2166136261;
  for (const ch of String(seed)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r2 = (n) => Math.round(n * 100) / 100;

// A smooth path through the points (Catmull-Rom turned into cubic Béziers).
function smooth(points) {
  if (points.length === 2) return `M${points[0].map(r2)}L${points[1].map(r2)}`;
  let d = `M${points[0].map(r2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1.map(r2)} ${c2.map(r2)} ${p2.map(r2)}`;
  }
  return d;
}

// Returns an inline SVG of `text` written in marker. `height` is the drawn
// height of a digit in CSS pixels.
export function handwrite(text, seed, { height = 13, ink = '#1e2126' } = {}) {
  const rand = rng(seed);
  const jitter = (amount) => (rand() * 2 - 1) * amount;
  const unit = height / 14;
  const slant = 0.07 + jitter(0.05); // the whole date leans forward a little
  const width = 1.95 + jitter(0.2);
  let x = 1.2;
  let drift = jitter(0.6); // baseline wanders up or down across the date
  const paths = [];
  for (const ch of text) {
    const glyph = GLYPHS[ch];
    if (!glyph) continue;
    const size = 1 + jitter(0.1);
    const lean = slant + jitter(0.08);
    const lift = drift + jitter(0.5);
    drift += jitter(0.35);
    for (const stroke of glyph.s) {
      const shift = [jitter(0.25), jitter(0.25)];
      const points = stroke.map(([px, py]) => {
        const sx = px * size + jitter(0.42) + shift[0];
        const sy = 14 - (14 - py) * size + jitter(0.42) + shift[1] + lift;
        return [x + sx + (14 - sy) * lean, sy + 1];
      });
      const w = glyph.dot ? width * 1.6 : width * (1 + jitter(0.12));
      const alpha = 0.86 + jitter(0.08);
      paths.push(
        `<path d="${smooth(points)}" stroke-width="${r2(w)}" stroke-opacity="${r2(alpha)}"/>`,
      );
    }
    x += glyph.w * size + 2 + jitter(0.6);
  }
  const vw = r2(x + 1.5);
  const vh = 17;
  return `<svg class="ig-hand" viewBox="0 0 ${vw} ${vh}" width="${r2(vw * unit)}" height="${r2(vh * unit)}" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.join('')}</svg>`;
}
