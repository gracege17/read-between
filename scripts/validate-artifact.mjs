import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const workerPath = resolve(projectRoot, 'dist/server/index.js');
const source = await readFile(workerPath, 'utf8');

// A data URL forces ESM parsing for the bundled worker.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  'function',
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log('Artifact is valid ESM and exports default.fetch');

const app = workerModule.default;
const get = (path) => app.fetch(new Request('http://localhost' + path));
const page = await (await get('/')).text();
assert.match(page, /Read Between/);
for (const [, file] of page.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
  const res = await get('/' + file);
  assert.equal(res.status, 200, file);
  assert((await res.text()).length > 0);
}
assert.equal((await get('/.env')).status, 404);
assert.equal((await get('/test.js')).status, 404);
console.log('Homepage and bundled browser assets passed');
