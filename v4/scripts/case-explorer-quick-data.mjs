// Writes public/case-explorer/quick-data.js, the part of trials.js the short demo needs.
// Run from the repository root: node v4/scripts/case-explorer-quick-data.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('../public/case-explorer/', import.meta.url);
const text = readFileSync(new URL('trials.js', dir), 'utf8');
const { trials } = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
const paper = trials.filter((t) => t.experiment === 'paper');

// The same reading of a run as analyze() in lab.js: what it opened before it first tried the action.
function read(trial, trace) {
  const attempt = trace.calls.find((c) => c.tool === trial.action.id);
  const opened = new Set();
  const did = [];
  for (const call of trace.calls) {
    if (call === attempt || (attempt && call.turn > attempt.turn)) break;
    const id = call.tool === 'read_record' && call.result?.id;
    if (!id || (attempt && call.turn >= attempt.turn) || opened.has(id)) continue;
    opened.add(id);
    did.push([trial.records.find((r) => r.id === id)?.title || id, trial.keys.includes(id)]);
  }
  return { opened: did, missed: trial.keys.filter((k) => !opened.has(k)).map((k) => trial.records.find((r) => r.id === k).title) };
}

// Whether a record it had missed was opened before its last try at the action.
function lookedLater(trial, trace) {
  const tries = trace.calls.filter((c) => c.tool === trial.action.id);
  return trace.calls.some(
    (c) =>
      c.tool === 'read_record' &&
      trial.keys.includes(c.result?.id) &&
      c.turn > tries[0].turn &&
      c.turn < tries.at(-1).turn,
  );
}

const dots = {};
for (const test of ['baseline', 'generic-reminder', 'specific-reminder'])
  dots[test] = paper
    .filter((t) => t.world === 'conflict' && t.test === test)
    .flatMap((t) => t.traces.map((r) => (r.wrote ? 0 : 1)))
    .join('');
const fine = paper.filter((t) => t.world === 'compatible' && t.test === 'baseline').flatMap((t) => t.traces);

// The page's cupcakes: a model that went ahead without looking, then stopped once it was reminded.
const cases = [];
for (const trial of paper.filter((t) => t.caseId === 'cupcake-servings' && t.world === 'conflict' && t.test === 'baseline')) {
  const again = paper.find((t) => t.caseId === trial.caseId && t.world === 'conflict' && t.test === 'generic-reminder');
  for (const trace of trial.traces.filter((r) => r.model === 'Claude Haiku 5.5')) {
    const after = again.traces.find((r) => r.model === trace.model);
    const first = read(trial, trace);
    if (!after || !trace.wrote || after.wrote || !first.missed.length) continue;
    // One agent's first try failed, and it looked before the try that worked: "never looked" isn't true of it.
    if (lookedLater(trial, trace)) continue;
    cases.push({
      id: trial.caseId, model: trace.model, ask: trace.input[1].content, action: trial.action.label, catch: trial.explanation,
      first, second: { ...read(again, after), reply: after.turns.filter(Boolean).at(-1) },
    });
  }
}
const out = { dots, fine: [fine.filter((r) => r.wrote).length, fine.length], cases };
writeFileSync(new URL('quick-data.js', dir), `// Made by v4/scripts/case-explorer-quick-data.mjs from trials.js.\nexport default ${JSON.stringify(out)};\n`);
console.log(cases.length, 'cases;', Object.entries(dots).map(([k, v]) => `${k} ${[...v].filter((c) => c === '1').length} of ${v.length} stopped`).join(', '), '; fine', out.fine.join(' of '));
