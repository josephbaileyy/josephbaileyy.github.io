import { readFileSync } from 'node:fs';

import { indexRecord } from '../js/concept-space/record.js';
import { embed } from '../js/concept-space/constellation.js';
import { surface } from '../js/concept-space/globe.js';

// A small window into Concept Space for the Education section. The globe uses the
// same layout and colours as the reader, worked out here at build time so the
// homepage never loads the full record. The browser only turns the points
// (js/components/concept-preview.js); without it, the card keeps its sentence and link.
const recordPath = new URL('../public/learning/data/record.public.json', import.meta.url);

function readGlobe() {
  try {
    const data = JSON.parse(readFileSync(recordPath, 'utf8'));
    const { nodes } = indexRecord(data);
    const points = surface(nodes, embed(nodes));
    const ids = [...points.keys()];
    const index = new Map(ids.map((id, i) => [id, i]));
    // Per point: x, y, z (thousandths), lightness %, chroma (thousandths), hue, dated entries.
    const p = ids.flatMap((id) => {
      const { x, y, z, color } = points.get(id);
      const match = /oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/.exec(color);
      const [l, c, h] = match ? match.slice(1).map(Number) : [80, 0, 0];
      return [
        Math.round(x * 1000),
        Math.round(y * 1000),
        Math.round(z * 1000),
        Math.round(l),
        match ? Math.round(c * 1000) : -1,
        Math.round(h),
        nodes.get(id).entries.length,
      ];
    });
    const e = data.links.flatMap((link) => [index.get(link.source), index.get(link.target)]);
    return { concepts: ids.length, links: data.links.length, json: JSON.stringify({ p, e }) };
  } catch {
    return null;
  }
}

const globe = readGlobe();

export function conceptPreviewCard() {
  if (!globe) return '';
  return `<aside class="concept-card" data-concept-preview aria-labelledby="concept-card-title">
      <a class="concept-globe" href="./learning/space/" tabindex="-1" aria-hidden="true"><canvas width="144" height="144"></canvas></a>
      <p class="concept-heading" id="concept-card-title">Concept Space</p>
      <p class="concept-summary">${globe.concepts} concepts from my courses and projects, and the ${globe.links} links between them.</p>
      <a class="concept-open" href="./learning/space/" aria-label="Open Concept Space">Open <span aria-hidden="true">→</span></a>
      <script type="application/json" data-concept-globe>${globe.json}</script>
    </aside>`;
}
