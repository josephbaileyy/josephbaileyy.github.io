// Work out where each idea sits on the planet, so a visitor's phone doesn't have to. It takes
// about a minute.
// Run it after any change to record.public.json, to `arrange` in globe.js or to untangle.js.
import { readFile, writeFile } from 'node:fs/promises';
import { arrange, pack } from '../v4/js/concept-space/globe.js';
import { indexRecord } from '../v4/js/concept-space/record.js';
import { crossings, untangle } from '../v4/js/concept-space/untangle.js';

const data = new URL('../v4/public/learning/data/', import.meta.url);
const { nodes } = indexRecord(JSON.parse(await readFile(new URL('record.public.json', data))));
const first = arrange(nodes);
const places = untangle(nodes);
await writeFile(new URL('places.json', data), JSON.stringify(pack(nodes, places)) + '\n');
console.log(nodes.size, 'ideas placed.');
console.log('Lines cross', crossings(nodes, places), 'times, down from', crossings(nodes, first));
