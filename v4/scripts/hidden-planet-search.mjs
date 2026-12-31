// Fits the object's orbit with the hidden planet held at each spot of its search, for /hidden-planet/.
// Run it again if data.json changes: node v4/scripts/hidden-planet-search.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { firstGuess, kepler, lm, objSteps, simulate } from '../public/hidden-planet/orbits.js';

const folder = new URL('../public/hidden-planet/', import.meta.url);
const { obs60, candidates } = JSON.parse(readFileSync(new URL('data.json', folder), 'utf8'));
const { m, a, e, omega, M } = candidates.find((c) => c.truth).planet;
const RAD = Math.PI / 180;
const SPAN = 270; // degrees of mean anomaly the planet travels before it reaches the real spot
const EVERY = 5;
const times = obs60.map((o) => o[0]);
let v = lm((q) => times.map((t) => kepler(q, t)), obs60, firstGuess(obs60), objSteps).v;
const spots = [];
for (let back = SPAN; back >= 0; back -= EVERY) {
  const planet = { m, a, e, w: omega * RAD, M: (M - back) * RAD };
  v = lm((q) => simulate([planet], q, times, 0.05), obs60, v, objSteps).v;
  spots.push([-back, ...v.map((x) => +x.toFixed(7))]);
}
writeFileSync(
  new URL('search.js', folder),
  `// Made by v4/scripts/hidden-planet-search.mjs: degrees from the real spot, then the object's best orbit there.\nexport default ${JSON.stringify(spots)};\n`,
);
