// Work out where each idea sits on the planet, so a visitor's phone doesn't have to.
// Run it after any change to record.public.json or to `arrange` in globe.js.
import { readFile, writeFile } from 'node:fs/promises';
import { pack } from '../v4/js/concept-space/globe.js';
import { indexRecord } from '../v4/js/concept-space/record.js';

const data = new URL('../v4/public/learning/data/', import.meta.url);
const { nodes } = indexRecord(JSON.parse(await readFile(new URL('record.public.json', data))));
await writeFile(new URL('places.json', data), JSON.stringify(pack(nodes)) + '\n');
console.log(nodes.size, 'ideas placed');
