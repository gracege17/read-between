import fs from 'node:fs';
const files = {};
for (const f of fs.readdirSync('client'))
  if (/\.(js|css|html)$/.test(f) && f !== 'test.js')
    files['/' + f] = fs.readFileSync('client/' + f, 'utf8');
fs.mkdirSync('dist/server', { recursive: true });
const nlp =
  'const nlp=(()=>{const module={exports:{}},exports=module.exports;' +
  fs.readFileSync('vendor/nlp.cjs', 'utf8') +
  '\nreturn module.exports})();\n';
const embed = (p) => fs.readFileSync('worker/' + p, 'utf8').replace(/^import .+$/gm, '');
fs.writeFileSync(
  'dist/server/index.js',
  'const assets=' +
    JSON.stringify(files) +
    ';\n' +
    nlp +
    embed('subjects.mjs') +
    '\n' +
    embed('records.mjs') +
    '\n' +
    embed('news.mjs'),
);
