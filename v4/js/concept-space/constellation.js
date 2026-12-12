import { field } from './record.js';

export const colors = {
  Analysis: '#54e3cc',
  Probability: '#bd99ff',
  Physics: '#ffb263',
  Algebra: '#f78ba9',
  Other: '#b1bfce',
  Computing: '#75adff',
};
export const color = (n) => colors[field(n)];
const tau = 2 * Math.PI;
// A bounded breadth-first tree allocates angular sectors. Draw additional
// real links between visible nodes, never inferred links based on proximity.
export function neighborhood(nodes, root, mobile) {
  const center = nodes.get(root);
  const near = [...center.edges.keys(), ...center.together.keys()];
  const direct = near.slice(0, mobile ? 4 : 8);
  const points = new Map([[root, { id: root, x: 0, y: 0, depth: 0 }]]);
  const positions = [-0.57, 0.68, 1.68, 3.57, 2.66];
  const put = (id, a, r, depth, span) => {
    points.set(id, { id, x: r * Math.cos(a), y: r * Math.sin(a), a, depth, span });
  };
  direct.forEach((id, i) => {
    const angle = direct.length === 5 ? positions[i] : -0.8 + (i * tau) / direct.length;
    put(id, angle, [0.55, 0.56, 0.58, 0.61, 0.56][i % 5], 1, tau / direct.length);
  });
  for (let depth = 1; depth < 4; depth++) {
    for (const p of [...points.values()].filter((x) => x.depth === depth)) {
      const n = nodes.get(p.id);
      const next = [...n.edges.keys()]
        .filter((k) => !points.has(k) && !near.includes(k))
        .slice(0, depth === 1 ? 7 : 4);
      const span = Math.min(1.24, p.span);
      next.forEach((k, j) => {
        const a = p.a + span * ((j + 0.5) / next.length - 0.5);
        const r = [0, 0.86, 1.12, 1.32, 1.53][depth] + 0.14 * Math.sin(13 * j + 7 * p.a);
        put(k, a, r, depth + 1, (span / next.length) * 1.14);
      });
    }
  }
  return points;
}

export function drawChart(host, nodes, root, escape, zoom, offset) {
  const w = host.clientWidth,
    h = host.clientHeight;
  if (!w || !h) return;
  const mobile = w < 570;
  const points = neighborhood(nodes, root, mobile);
  const rx = w * 0.47 * zoom,
    ry = Math.min(h * 0.46, w * 0.52) * zoom;
  const cx = w / 2 + offset.x,
    cy = h * 0.49 + offset.y;
  const lines = [],
    dots = [],
    labels = [],
    boxes = [];
  const center = nodes.get(root);
  const arc = (a, b, kind) => {
    const x = (a.x + b.x) / 2 + (a.y - b.y) * 0.06,
      y = (a.y + b.y) / 2 + (b.x - a.x) * 0.06;
    lines.push(
      '<path d="M' +
        a.x +
        ' ' +
        a.y +
        ' Q' +
        x +
        ' ' +
        y +
        ' ' +
        b.x +
        ' ' +
        b.y +
        '" stroke="' +
        color(nodes.get(b.id)) +
        '" ' +
        kind +
        '/>',
    );
  };
  for (const p of points.values()) {
    p.x = cx + p.x * rx;
    p.y = cy + p.y * ry;
  }
  for (const p of points.values()) {
    const n = nodes.get(p.id),
      c = color(n),
      d = p.depth;
    if (d === 1)
      arc(points.get(root), p, center.edges.has(p.id) ? 'class="strong"' : 'class="shared"');
    for (const id of n.edges.keys()) {
      const q = points.get(id);
      if (q && d && q.depth && p.id < id)
        arc(p, q, 'opacity="' + (0.38 / Math.max(d, q.depth)) * 1.38 + '"');
    }
    const size = [13, 7, 4, 2.7, 1.9][d] * (mobile ? 0.8 : 1);
    const label = escape(n.name);
    dots.push(
      '<g transform="translate(' +
        p.x +
        ',' +
        p.y +
        ')" style="color:' +
        c +
        '" ' +
        (d ? 'data-id="' + escape(p.id) + '"' : '') +
        '><title>' +
        label +
        '</title>' +
        (d === 0 ? '<circle r="35" class="pulse"/><circle r="25" class="halo"/>' : '') +
        '<circle fill="currentColor" r="' +
        size * 3.6 +
        '" opacity="' +
        (d < 2 ? 0.17 : 0.09) +
        '" filter="url(#blur)"/>' +
        '<circle r="' +
        size +
        '" class="star d' +
        d +
        '"/><circle r="' +
        Math.max(10, size) +
        '" fill="transparent"/></g>',
    );
    const name = n.name
      .replace('Mode expansion of a free field', 'Mode expansion')
      .replace('Momentum-space Feynman rules', 'Feynman rules');
    const width = Math.min(
      mobile ? 109 : 176,
      name.length * (d === 0 ? 9 : d === 1 ? 7.6 : 6.9) + 16,
    );
    const top = p.y + (d === 0 ? 37 : d === 1 ? 14 : 10);
    const x = Math.max(width / 2 + 4, Math.min(w - width / 2 - 4, p.x));
    const box = {
      left: x - width / 2,
      right: x + width / 2,
      top,
      bottom: top + (name.length * 7 > width - 14 ? 39 : 22),
    };
    const overlaps = boxes.some(
      (b) =>
        box.left < b.right + 6 &&
        box.right > b.left - 6 &&
        box.top < b.bottom + 3 &&
        box.bottom > b.top - 3,
    );
    if (
      d > 2 ||
      (d === 1 && overlaps) ||
      (d === 2 &&
        (mobile ||
          overlaps ||
          top < 80 ||
          top > h - 108 ||
          Math.abs(p.x - x) > 22 ||
          name.length > 25)) ||
      Math.abs(p.x - x) > 100
    )
      continue;
    boxes.push(box);
    labels.push(
      '<button class="label level' +
        d +
        '" style="left:' +
        x +
        'px;top:' +
        top +
        'px;width:' +
        width +
        'px;--c:' +
        c +
        '" ' +
        (d ? 'data-id="' + escape(p.id) + '"' : 'disabled') +
        '>' +
        escape(name) +
        '</button>',
    );
  }
  host.innerHTML =
    '<svg width="100%" height="100%" aria-hidden="true"><defs><filter id="blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="7"/></filter></defs><g fill="none">' +
    lines.join('') +
    '</g>' +
    dots.reverse().join('') +
    '</svg>' +
    labels.join('');
}
