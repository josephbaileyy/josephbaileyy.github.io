// Small drawing kit: easing, random numbers, limbs, and the two illustrated figures.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const io = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
export const out = (x) => 1 - (1 - x) ** 3;
export const inn = (x) => x ** 3;
export const back = (x, s = 1.6) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
export const TAU = Math.PI * 2;
export const RAD = Math.PI / 180;
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const mix = (a, b, k) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return (
    '#' +
    x
      .map((v, i) =>
        Math.round(lerp(v, y[i], clamp(k)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export const rgba = (h, a) =>
  `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
export function circle(c, x, y, r, fill) {
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
export function glow(c, x, y, r, color, a = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.35, rgba(color, a * 0.35));
  g.addColorStop(1, rgba(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
// A limb that narrows from r1 to r2, with round ends.
export function limb(c, x1, y1, r1, x2, y2, r2, fill) {
  const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2,
    s = Math.sin(a),
    k = Math.cos(a);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(x1 + k * r1, y1 + s * r1);
  c.lineTo(x2 + k * r2, y2 + s * r2);
  c.arc(x2, y2, r2, a, a + Math.PI, true);
  c.lineTo(x1 - k * r1, y1 - s * r1);
  c.arc(x1, y1, r1, a + Math.PI, a, true);
  c.fill();
}
const path = (c, d, fill) => {
  c.fillStyle = fill;
  c.fill(new Path2D(d));
};

export const SKIN = '#d79b74',
  SKIN2 = '#bd7d58',
  HAIR = '#1f1a1b',
  HAIR2 = '#3a3233';

// Jo from the waist up, facing us. Origin at the base of the neck.
// o: { shirt, shade, look:[x,y], blink 0..1, smile 0..1, tilt, left:[x,y], right:[x,y], sax, puff }
export function jo(c, o) {
  const shirt = o.shirt || '#892b20',
    shade = o.shade || mix(shirt, '#200808', 0.28);
  const look = o.look || [0, 0],
    tilt = o.tilt || 0;
  // An arm is { u, f, h } (upper arm, forearm and hand, in degrees from hanging straight
  // down, positive away from the body) or { elbow, hand, h }. curl closes the fingers.
  const arm = (side, A, part) => {
    const sx = side * 138,
      sy = 62;
    const [ex, ey] = A.elbow || [
      sx + side * Math.sin(A.u * RAD) * 158,
      sy + Math.cos(A.u * RAD) * 158,
    ];
    const [hx, hy] = A.hand || [
      ex + side * Math.sin(A.f * RAD) * 146,
      ey + Math.cos(A.f * RAD) * 146,
    ];
    if (part !== 'hand') {
      limb(c, ex, ey, 29, hx, hy, 20, SKIN);
      limb(c, sx, sy, 42, ex, ey, 30, SKIN);
      limb(c, sx, sy, 50, lerp(sx, ex, 0.6), lerp(sy, ey, 0.6), 45, side < 0 ? shade : shirt); // sleeve
      // A bent arm comes toward us: elbow and forearm are in front of the sleeve.
      if (A.elbow || A.f - A.u > 45) limb(c, ex, ey, 29, hx, hy, 20, SKIN);
    }
    if (part === 'arm') return;
    const h = A.h ?? A.f,
      curl = A.curl ?? 0,
      spread = A.spread ?? 1,
      L = lerp(34, 12, curl);
    c.save();
    c.translate(hx, hy);
    c.rotate(Math.atan2(Math.cos(h * RAD), side * Math.sin(h * RAD)));
    c.fillStyle = SKIN;
    c.beginPath();
    c.ellipse(15, 0, 27, 23, 0, 0, TAU);
    c.fill();
    [-15, -5, 5.5, 15].forEach((y, k) => {
      const q = y * spread,
        tap = A.tap ? 5 * Math.max(0, Math.sin(A.tap * 9 + k * 2.3)) : 0;
      limb(
        c,
        24,
        q,
        7.8,
        32 + L * [0.86, 1.05, 1, 0.78][k] - tap,
        q * lerp(1.4, 1.05, curl),
        6.6,
        SKIN,
      );
    });
    if (!A.noThumb) limb(c, 6, side * -15, 9, 25, side * -lerp(40, 25, curl), 7, SKIN);
    c.restore();
  };
  // torso
  path(
    c,
    'M-60 4 C-110 14 -150 24 -176 62 C-190 100 -168 180 -150 250 L-150 1700 L150 1700 L150 250 C168 180 190 100 176 62 C150 24 110 14 60 4 Z',
    shirt,
  );
  path(
    c,
    'M-60 4 C-110 14 -150 24 -176 62 C-190 100 -168 180 -150 250 L-150 1700 L-70 1700 C-96 520 -92 190 -112 90 Z',
    shade,
  );
  // neck
  path(c, 'M-46 -52 L-50 10 C-30 46 30 46 50 10 L46 -52 Z', SKIN2);
  path(c, 'M-62 3 C-40 58 40 58 62 3 L50 -2 C32 40 -32 40 -50 -2 Z', shade);
  c.save();
  c.translate(0, -40);
  c.rotate(tilt);
  c.translate(0, 40);
  const lx = look[0] * 7,
    ly = look[1] * 5;
  // ears
  [-1, 1].forEach((s) => {
    c.fillStyle = s < 0 ? SKIN2 : SKIN;
    c.beginPath();
    c.ellipse(s * 86 - lx * 0.6, -122 + ly * 0.4, 15, 25, s * 0.12, 0, TAU);
    c.fill();
  });
  // back of the hair
  path(
    c,
    'M-92 -128 C-108 -214 -66 -262 0 -262 C66 -262 108 -214 92 -128 L70 -150 L-70 -150 Z',
    HAIR,
  );
  // face
  const face = new Path2D(
    'M-84 -160 C-88 -96 -76 -56 -44 -30 C-22 -13 22 -13 44 -30 C76 -56 88 -96 84 -160 C80 -214 -80 -214 -84 -160 Z',
  );
  c.fillStyle = SKIN;
  c.fill(face);
  c.save();
  c.clip(face);
  path(c, 'M-96 -220 L-96 0 L-10 0 C-52 -26 -72 -84 -66 -220 Z', rgba(SKIN2, 0.55));
  c.restore();
  c.save();
  c.translate(lx, ly);
  // cheeks
  [-1, 1].forEach((s) => {
    c.fillStyle = 'rgba(190,86,62,.20)';
    c.beginPath();
    c.ellipse(s * 48, -84, 17, 11, 0, 0, TAU);
    c.fill();
  });
  // eyes and brows
  const shut = clamp(o.blink || 0);
  [-1, 1].forEach((s) => {
    c.save();
    c.translate(s * 33, -119);
    if (shut > 0.6) {
      c.strokeStyle = HAIR;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, -6, 13, 0.18 * Math.PI, 0.82 * Math.PI);
      c.stroke();
    } else {
      c.scale(1, 1 - shut);
      c.fillStyle = '#fffaf3';
      c.beginPath();
      c.ellipse(0, 1, 14.5, 9.4, 0, 0, TAU);
      c.fill();
      c.save();
      c.clip();
      circle(c, look[0] * 5, look[1] * 3.2, 9.4, '#2c1c17');
      circle(c, look[0] * 5 + 3, look[1] * 3.2 - 3, 2.6, '#fff');
      c.restore();
      c.strokeStyle = HAIR;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.ellipse(0, 2, 16, 11.5, 0, 1.08 * Math.PI, 1.92 * Math.PI);
      c.stroke();
    }
    c.restore();
    c.strokeStyle = HAIR;
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.beginPath();
    const up = (o.brow || 0) * -7;
    c.moveTo(s * 15, -143 + up);
    c.quadraticCurveTo(s * 34, -153 + up, s * 53, -141 + up * 0.5);
    c.stroke();
  });
  // nose
  c.strokeStyle = SKIN2;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(3, -110);
  c.quadraticCurveTo(13, -88, 2, -84);
  c.quadraticCurveTo(-5, -82, -9, -85);
  c.stroke();
  // mouth
  const sm = o.smile ?? 1;
  if (o.sax) {
    c.strokeStyle = '#8a4436';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-15, -57);
    c.quadraticCurveTo(0, -62, 15, -57);
    c.stroke();
  } else if (sm > 0.35) {
    const w = 20 + 14 * sm,
      d = 23 * sm;
    c.beginPath();
    c.moveTo(-w, -66);
    c.quadraticCurveTo(0, -57, w, -66);
    c.quadraticCurveTo(w * 0.62, -66 + d + 7, 0, -66 + d + 8);
    c.quadraticCurveTo(-w * 0.62, -66 + d + 7, -w, -66);
    c.closePath();
    c.fillStyle = '#7c2f29';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#fffaf3';
    c.fillRect(-w, -70, w * 2, 8 + d * 0.62);
    c.restore();
  } else {
    c.strokeStyle = '#8a4436';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-17, -59);
    c.quadraticCurveTo(0, -59 + 22 * sm, 17, -60);
    c.stroke();
  }
  c.restore();
  // front of the hair: loose, falling to one side
  path(
    c,
    'M-95 -130 C-104 -168 -102 -206 -82 -230 C-78 -256 -46 -272 -20 -266 C4 -286 42 -280 60 -260 C88 -252 106 -214 97 -170 C98 -154 95 -142 92 -130 C84 -146 82 -162 76 -182 C68 -192 58 -196 50 -198 C54 -184 50 -170 40 -160 C36 -178 22 -190 8 -194 C14 -180 10 -164 -4 -154 C-6 -172 -20 -184 -34 -188 C-30 -174 -36 -160 -48 -152 C-50 -164 -58 -172 -66 -176 C-78 -164 -88 -148 -95 -130 Z',
    HAIR,
  );
  c.strokeStyle = HAIR2;
  c.lineWidth = 6;
  c.lineCap = 'round';
  [
    'M-54 -232 C-36 -252 -14 -252 0 -240',
    'M-66 -206 C-56 -222 -44 -226 -34 -224',
    'M22 -250 C44 -252 62 -236 68 -216',
    'M8 -222 C24 -232 40 -226 48 -212',
  ].forEach((d) => c.stroke(new Path2D(d)));
  c.restore();
  // The saxophone hangs in front of the arms, and the hands close over its keys.
  const arms = (part) => {
    if (o.left) arm(-1, o.left, part);
    if (o.right) arm(1, o.right, part);
  };
  if (o.sax) {
    arms('arm');
    o.sax(c);
    arms('hand');
  } else arms();
}

// A smooth line through points [x, y, half-width], as closely spaced steps.
export function smooth(points, steps = 14) {
  const all = [],
    at = (i) => points[Math.min(points.length - 1, Math.max(0, i))];
  for (let i = 0; i < points.length - 1; i++)
    for (let n = 0; n < steps; n++) {
      const u = n / steps,
        [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      all.push(
        b.map(
          (_, k) =>
            0.5 *
            (2 * b[k] +
              (d[k] - a[k]) * u +
              (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * u * u +
              (3 * b[k] - a[k] - 3 * d[k] + e[k]) * u ** 3),
        ),
      );
    }
  all.push(points.at(-1).slice());
  return all;
}
function tube(c, steps, fill, inset = 0, share = 1) {
  const side = (sign) =>
    steps.map(([x, y, r], i) => {
      const p = steps[Math.max(0, i - 1)],
        n = steps[Math.min(steps.length - 1, i + 1)],
        d = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
      return [
        x - ((n[1] - p[1]) / d) * (r * share * sign + inset),
        y + ((n[0] - p[0]) / d) * (r * share * sign + inset),
      ];
    });
  c.beginPath();
  [...side(1), ...side(-1).reverse()].forEach((q) => c.lineTo(...q));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
// An alto saxophone from the front. The mouthpiece is at the origin, the horn hangs to the
// player's right hip and the bell comes back up in the middle.
const HORN = smooth([
  [12, 66, 8],
  [-4, 150, 12],
  [-22, 236, 16.5],
  [-36, 306, 21],
  [-28, 362, 25],
  [12, 386, 28],
  [52, 362, 31],
  [72, 312, 34],
  [84, 262, 42],
  [90, 240, 52],
]);
export function sax(c) {
  const g = c.createLinearGradient(-70, 0, 130, 40);
  g.addColorStop(0, '#f8d684');
  g.addColorStop(0.5, '#dfa440');
  g.addColorStop(1, '#b0702a');
  c.lineCap = c.lineJoin = 'round';
  c.strokeStyle = '#d9a040';
  c.lineWidth = 14;
  c.stroke(new Path2D('M12 70 C16 44 20 28 8 16'));
  c.strokeStyle = '#17120f';
  c.lineWidth = 17;
  c.stroke(new Path2D('M1 2 L8 16'));
  tube(c, HORN, g);
  tube(c, HORN.slice(4, 78), 'rgba(255,243,205,.55)', 0, 0.18);
  c.save();
  c.translate(92, 236);
  c.rotate(12 * RAD);
  c.fillStyle = '#6b3b10';
  c.beginPath();
  c.ellipse(0, 0, 55, 25, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#4a270a';
  c.beginPath();
  c.ellipse(2, 6, 38, 14, 0, 0, TAU);
  c.fill();
  c.strokeStyle = '#fbe0a0';
  c.lineWidth = 7;
  c.beginPath();
  c.ellipse(0, 0, 55, 25, 0, 0, TAU);
  c.stroke();
  c.restore();
  const key = (x, y, r) => {
    circle(c, x, y, r + 3.5, '#8a5318');
    circle(c, x, y, r, '#fbe7b4');
  };
  c.strokeStyle = '#8a5318';
  c.lineWidth = 4;
  c.stroke(new Path2D('M22 96 L-6 300'));
  [12, 19, 26, 37, 44].forEach((i) => key(HORN[i][0], HORN[i][1], 9.5));
  key(-4, 372, 14);
  key(66, 334, 14);
}

// ---- The hurdler, from the side, running to the right. ----
// Angles in degrees: 0 hangs straight down, positive swings forward. thigh, shin, foot are absolute.
const CYCLE = [
  // phase, thigh, shin, foot
  [0.0, 32, 6, 94],
  [0.12, 5, -16, 88],
  [0.27, -32, -50, 44],
  [0.42, -20, -104, -12],
  [0.57, 32, -94, 0],
  [0.72, 84, -20, 70],
  [0.87, 62, 26, 104],
  [1.0, 32, 6, 94],
];
const cycle = (p) => {
  p = ((p % 1) + 1) % 1;
  const n = CYCLE.length;
  let i = 0;
  while (i < n - 2 && CYCLE[i + 1][0] <= p) i++;
  const get = (j) => {
    const q = ((j % (n - 1)) + (n - 1)) % (n - 1);
    return CYCLE[q];
  };
  const [a, b, z, d] = [get(i - 1), CYCLE[i], CYCLE[i + 1], get(i + 2)],
    u = (p - b[0]) / (z[0] - b[0]);
  return [1, 2, 3].map((k) => {
    // Catmull-Rom
    const [p0, p1, p2, p3] = [a[k], b[k], z[k], d[k]];
    return (
      0.5 *
      (2 * p1 +
        (p2 - p0) * u +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u +
        (3 * p1 - p0 - 3 * p2 + p3) * u ** 3)
    );
  });
};
export function runPose(p) {
  const s = Math.sin(TAU * p + 0.6);
  return {
    lean: 14,
    lead: cycle(p),
    trail: cycle(p + 0.5),
    armL: [-46 * s - 4, 78 - 46 * s],
    armT: [46 * s - 4, 78 + 46 * s],
    head: 4,
    y: -9 * Math.sin(2 * TAU * (p - 0.03)),
  };
}
// Over the bar. q from 0 (toe-off) to 1 (landing).
const OVER = [
  // q, lean, lead thigh shin foot, trail thigh shin foot, armLead(up,fore), armTrail
  [0.0, 14, 78, -30, 60, -30, -46, 36, -52, 30, 40, 118],
  [0.22, 30, 96, 58, 140, -42, -74, 0, -46, 44, 74, 116],
  [0.45, 46, 88, 84, 172, -18, -104, -14, -30, 58, 88, 98],
  [0.62, 42, 66, 58, 150, 26, -92, 0, -44, 40, 58, 78],
  [0.8, 28, 34, 16, 112, 70, -40, 50, -58, 18, 14, 74],
  [1.0, 14, 8, -6, 88, 78, -14, 72, -50, 34, 40, 116],
];
export function overPose(q) {
  q = clamp(q);
  let i = 0;
  while (i < OVER.length - 2 && OVER[i + 1][0] <= q) i++;
  const a = OVER[i],
    b = OVER[i + 1],
    u = (q - a[0]) / (b[0] - a[0]),
    k = u * u * (3 - 2 * u);
  const v = a.map((x, j) => lerp(x, b[j], lerp(u, k, 0.45)));
  return {
    lean: v[1],
    lead: v.slice(2, 5),
    trail: [...v.slice(5, 8), 1 - 0.68 * Math.sin(Math.PI * clamp((q - 0.12) / 0.78)) ** 1.5],
    armL: [v[8], v[9]],
    armT: [v[10], v[11]],
    head: v[1] * 0.45,
    y: 0,
  };
}
export const START = {
  lean: 74,
  lead: [82, -22, 88],
  trail: [35, -78, 24],
  armL: [-6, 2],
  armT: [-14, -4],
  head: 40,
  y: 0,
};
export function mixPose(a, b, k) {
  const m = (x, y) =>
    Array.isArray(x)
      ? Array.from({ length: Math.max(x.length, y.length) }, (_, i) =>
          lerp(x[i] ?? 1, y[i] ?? 1, k),
        )
      : lerp(x, y, k);
  return Object.fromEntries(Object.keys(a).map((key) => [key, m(a[key], b[key])]));
}
const D = (a) => [Math.sin(a * RAD), Math.cos(a * RAD)];
// hip at (x, y). flat: a single colour, for the trail of ghosts.
export function runner(c, x, y, P, s = 1, flat = null, rim = '#ff6a4a') {
  c.save();
  c.translate(x, y + P.y * s);
  c.scale(s, s);
  const kit = flat || '#120507',
    skin = flat || '#c98560',
    far = flat || '#8d4a35',
    hair = flat || '#0d0708',
    shoe = flat || '#f4ece6';
  const [T, S, F] = [104, 108, 30];
  const tx = Math.sin(P.lean * RAD),
    ty = -Math.cos(P.lean * RAD),
    sh = [tx * 128, ty * 128];
  const leg = (A, tone, near) => {
    const [a, b] = D(A[0]),
      fold = A[3] ?? 1,
      k = [a * T * fold, b * T * fold],
      [p, q] = D(A[1]),
      f = [k[0] + p * S, k[1] + q * S],
      [m, n] = D(A[2]);
    limb(c, f[0] - m * 9, f[1] - n * 9 + 2, 9, f[0] + m * F, f[1] + n * F, 6.5, shoe);
    limb(c, k[0], k[1], 17, f[0], f[1], 9, tone);
    limb(
      c,
      lerp(k[0], f[0], 0.12),
      lerp(k[1], f[1], 0.12),
      16.5,
      lerp(k[0], f[0], 0.42),
      lerp(k[1], f[1], 0.42),
      14.5,
      tone,
    );
    limb(c, 0, 0, 27, k[0], k[1], 17, tone);
    limb(c, 0, 0, 29, k[0] * 0.62, k[1] * 0.62, 23, near ? kit : flat || '#090304');
  };
  const armD = (A, tone) => {
    const [a, b] = D(A[0]),
      e = [sh[0] + a * 62, sh[1] + 8 + b * 62],
      [p, q] = D(A[1]),
      h = [e[0] + p * 58, e[1] + q * 58];
    limb(c, sh[0], sh[1] + 8, 15, e[0], e[1], 11, tone);
    limb(c, e[0], e[1], 11.5, h[0], h[1], 8, tone);
    circle(c, h[0] + p * 5, h[1] + q * 5, 10, tone);
  };
  armD(P.armL, far);
  leg(P.trail, far, false);
  leg(P.lead, skin, true);
  limb(c, 0, -4, 27, sh[0] * 0.92, sh[1] * 0.92, 31, kit);
  // neck, head, hair
  const hd = (P.lean + -P.head * 0.9) * RAD,
    hx = sh[0] + Math.sin(hd) * 52 + 4,
    hy = sh[1] - Math.cos(hd) * 52;
  limb(c, sh[0], sh[1] - 4, 13, hx - 3, hy + 10, 12, skin);
  c.save();
  c.translate(hx, hy);
  c.rotate((P.lean * 0.55 - P.head * 0.4) * RAD);
  c.fillStyle = skin;
  c.beginPath();
  c.ellipse(2, 0, 24, 28, 0.1, 0, TAU);
  c.fill();
  c.beginPath();
  c.moveTo(24, -6);
  c.lineTo(32, 6);
  c.lineTo(23, 9);
  c.fill();
  c.fillStyle = hair;
  c.fill(
    new Path2D(
      'M20 -14 C26 -26 16 -40 0 -38 C-20 -42 -34 -24 -30 -4 C-28 10 -20 16 -14 14 C-14 4 -12 -4 -6 -6 C0 -4 2 -12 6 -16 C12 -12 16 -12 20 -14 Z',
    ),
  );
  if (!flat) {
    c.strokeStyle = hair;
    c.lineWidth = 3.4;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(15, -4);
    c.lineTo(19, -4);
    c.stroke();
  }
  c.restore();
  armD(P.armT, skin);
  if (!flat && rim) {
    c.strokeStyle = rgba(rim, 0.85);
    c.lineWidth = 3.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-ty * -26 + tx * 10, -tx * 26 + ty * 10);
    c.lineTo(sh[0] + ty * 30, sh[1] - tx * 30);
    c.stroke();
  }
  c.restore();
}
