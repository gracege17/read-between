import './scripts/build.mjs';
import { deepRequest } from './server/investigate.mjs';
import http from 'node:http';
import fs from 'node:fs';
import { execFile } from 'node:child_process';
const { default: app } = await import(
  'data:text/javascript;base64,' + fs.readFileSync('dist/server/index.js').toString('base64')
);
const srv = http.createServer(async (req, res) => {
  try {
    if (!/^127\.0\.0\.1:\d+$/.test(req.headers.host)) return res.writeHead(403).end();
    const url = 'http://' + req.headers.host + req.url;
    if (req.method === 'POST' && req.headers.origin !== new URL(url).origin)
      return res.writeHead(403).end();
    if (req.url === '/api/investigate') return await deepRequest(req, res);
    const response = await app.fetch(
      new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(req.method === 'POST' ? { body: req, duplex: 'half' } : {}),
      }),
      process.env,
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    console.error(e.message);
    res.writeHead(500).end();
  }
});
srv.listen(Number(process.env.PORT || 0), '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  console.log('Read Between · ' + url);
  if (process.argv.includes('--open') && process.platform === 'darwin') execFile('open', [url]);
});
