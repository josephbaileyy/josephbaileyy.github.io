// Standalone reader for a staged ledger snapshot. Write only to the
// private checkout's ignored local directory, never to Vite's output.
import { build } from 'vite';
import { readFile, writeFile, realpath, rename } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../v4/', import.meta.url));
const ledger = await realpath(process.argv[2]);
const folder = join(ledger, 'local');
if (
  (await realpath(folder)) !== folder ||
  !(await realpath(join(ledger, 'record', 'released.json'))).startsWith(ledger + '/record/')
)
  throw Error('Select the private ledger checkout');
const json = await readFile(join(folder, 'record.preview.json'), 'utf8');
const data = JSON.parse(json);
if (data.scope !== 'preview' || data.version !== 1) throw Error('Expected a review snapshot');
const [{ output }] = await build({
  configFile: false,
  root,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: resolve(root, 'js/concept-space/explore.js'), name: 'review', formats: ['iife'] },
  },
});
const js = output.find((a) => a.type === 'chunk').code;
const font = await readFile(join(root, 'public/fonts/outfit-latin-variable.woff2'));
const css = output
  .find((a) => a.fileName.endsWith('.css'))
  .source.replaceAll(
    '/fonts/outfit-latin-variable.woff2',
    'data:font/woff2;base64,' + font.toString('base64'),
  );
const html = (await readFile(join(root, 'learning/space/index.html'), 'utf8'))
  .replace('href="./"', 'href="#c=fourier_transform"')
  .replace('href="../../"', 'href="https://josephrbailey.com/"')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () =>
      '<script type="application/json" id="snapshot">' +
      json.replaceAll('<', '\\u003c') +
      '</script><script>' +
      js.replaceAll('</script', '<\\/script') +
      '</script>',
  );
const path = join(folder, 'Concept-Space.html');
const temp = path + '.' + process.pid;
await writeFile(temp, html, { mode: 0o600, flag: 'wx' });
await rename(temp, path);
console.log(path);
