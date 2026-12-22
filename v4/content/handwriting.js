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

// Handwriting styles: glyph changes (a looped 2, a crossed 7, a 1 with a
// foot, a closed 4) and how the hand moves (lean, width, wobble, pen size,
// spacing). `base` is the default.
const STYLES = {
  base: {},
  loopy: {
    xScale: 0.86,
    slant: 0.18,
    wobble: 0.38,
    pen: 1.75,
    gap: 1.6,
    glyphs: {
      2: {
        w: 7.2,
        s: [
          [
            [0.8, 3.4],
            [1.9, 1.1],
            [4.2, 0.3],
            [6.3, 1.4],
            [6.6, 4],
            [5.2, 7],
            [2.8, 10.3],
            [0.9, 12.6],
            [1.2, 13.6],
            [2.6, 13.1],
            [3.2, 12.2],
            [3, 13.2],
            [4.6, 13.6],
            [7.2, 13.2],
          ],
        ],
      },
      0: {
        w: 6.4,
        s: [
          [
            [3.6, 0.4],
            [1, 2.6],
            [0.5, 7.4],
            [1.6, 12.2],
            [3.4, 13.6],
            [5.6, 11.8],
            [6.3, 6.6],
            [5.4, 1.8],
            [3.4, 0.3],
            [2.2, 1.2],
          ],
        ],
      },
      6: {
        w: 6.6,
        s: [
          [
            [5.6, 0.4],
            [2.6, 3],
            [0.8, 7.4],
            [0.8, 11.4],
            [2.6, 13.6],
            [5, 13.2],
            [6.2, 10.8],
            [5, 8.8],
            [2.8, 9],
            [1, 11],
          ],
        ],
      },
    },
  },
  scrawl: {
    xScale: 1.12,
    slant: 0.24,
    wobble: 0.6,
    pen: 1.5,
    gap: 1.1,
    drift: 0.6,
    glyphs: {
      7: {
        w: 7.4,
        s: [
          [
            [0.4, 0.9],
            [3.9, 0.4],
            [7.4, 0.3],
          ],
          [
            [7.4, 0.3],
            [5.4, 4.8],
            [3.6, 9.4],
            [2.6, 13.7],
          ],
          [
            [2.6, 7.2],
            [4.6, 6.9],
            [6.6, 6.8],
          ],
        ],
      },
    },
  },
  print: {
    xScale: 1,
    slant: 0,
    wobble: 0.24,
    pen: 2.3,
    gap: 2.5,
    drift: 0.2,
    glyphs: {
      1: {
        w: 6,
        s: [
          [
            [1.4, 2.8],
            [3.2, 1.3],
            [3.9, 0.3],
          ],
          [
            [3.9, 0.3],
            [3.9, 7],
            [3.9, 13.6],
          ],
          [
            [1.2, 13.7],
            [3.9, 13.6],
            [6.6, 13.6],
          ],
        ],
      },
      4: {
        w: 7.6,
        s: [
          [
            [5.6, 0.3],
            [3, 4.8],
            [0.4, 9.4],
          ],
          [
            [0.4, 9.4],
            [4, 9.3],
            [7.6, 9.2],
          ],
          [
            [5.6, 0.3],
            [5.6, 7],
            [5.6, 13.7],
          ],
        ],
      },
      7: {
        w: 7.4,
        s: [
          [
            [0.4, 0.5],
            [3.9, 0.5],
            [7.4, 0.5],
          ],
          [
            [7.4, 0.5],
            [5.2, 5],
            [3.4, 9.4],
            [2.6, 13.7],
          ],
          [
            [2.8, 7],
            [4.8, 7],
            [6.6, 7],
          ],
        ],
      },
    },
  },
};

// Returns an inline SVG of `text` written in marker. `height` is the drawn
// height of a digit in CSS pixels.
export function handwrite(text, seed, { height = 13, ink = '#1e2126', style = 'base' } = {}) {
  const hand = STYLES[style] || {};
  const glyphs = { ...GLYPHS, ...hand.glyphs };
  const wobble = hand.wobble ?? 0.42;
  const xScale = hand.xScale ?? 1;
  const rand = rng(seed);
  const jitter = (amount) => (rand() * 2 - 1) * amount;
  const unit = height / 14;
  const slant = (hand.slant ?? 0.07) + jitter(0.05); // the whole date leans a little
  const width = (hand.pen ?? 1.95) + jitter(0.2);
  let x = 1.2;
  let drift = jitter(hand.drift ?? 0.6); // baseline wanders up or down across the date
  const paths = [];
  for (const ch of text) {
    const glyph = glyphs[ch];
    if (!glyph) continue;
    const size = 1 + jitter(0.1);
    const lean = slant + jitter(0.08);
    const lift = drift + jitter(0.5);
    drift += jitter(0.35);
    for (const stroke of glyph.s) {
      const shift = [jitter(0.25), jitter(0.25)];
      const points = stroke.map(([px, py]) => {
        const sx = px * size * xScale + jitter(wobble) + shift[0];
        const sy = 14 - (14 - py) * size + jitter(wobble) + shift[1] + lift;
        return [x + sx + (14 - sy) * lean, sy + 1];
      });
      const w = glyph.dot ? width * 1.6 : width * (1 + jitter(0.12));
      const alpha = 0.86 + jitter(0.08);
      paths.push(
        `<path d="${smooth(points)}" stroke-width="${r2(w)}" stroke-opacity="${r2(alpha)}"/>`,
      );
    }
    x += glyph.w * size * xScale + (hand.gap ?? 2) + jitter(0.6);
  }
  const vw = r2(x + 1.5 + 14 * Math.max(0, slant));
  const vh = 17;
  return `<svg class="ig-hand" viewBox="0 0 ${vw} ${vh}" width="${r2(vw * unit)}" height="${r2(vh * unit)}" fill="none" stroke="${ink}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.join('')}</svg>`;
}
