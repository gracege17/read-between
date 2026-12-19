import assert from 'node:assert/strict';
import api, { parsePage, rss } from '../worker/news.mjs';
const article = parsePage(
  '<meta content="Local paper" property="og:site_name"><title>A &amp; B</title><article><p>Our series was funded by Example Foundation.</p></article>',
);
assert.equal(article.statements.length, 0);
assert.equal(article.publisher, 'Local paper');
assert.equal(article.title, 'A & B');
assert.throws(() => parsePage('<title>Just a moment...</title>'));
assert.equal(
  rss('<item><title>Story</title><link>https://example.com/test</link></item>', 'Outlet').length,
  1,
);
const post = async (action, input) =>
  api.fetch(
    new Request('http://localhost/api/news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, input }),
    }),
  );
assert.equal((await post('read', 'https://unlisted.invalid/news')).status, 422);
globalThis.fetch = async () =>
  Response.json({
    results: [
      { 'Recipient Name': 'Example News Services' },
      { 'Recipient Name': 'THE EXAMPLE NEWS', 'Award Amount': 14 },
    ],
  });
for (const type of ['contracts', 'grants'])
  assert.equal((await (await post(type, 'Example News')).json()).data.length, 1);
console.log('Metadata, disclosure detection, feed parsing, domain policy and name matching passed');
import { inspectParties } from '../worker/subjects.mjs';
import relationships from '../client/relations.js';
const { compareParties } = relationships;
const sample = (title, paragraph, author = 'Jane Smith', publisher = 'Daily Paper') => ({
  title,
  date: '2025-05-01',
  ...inspectParties({ title, author, publisher, description: '', paragraphs: [paragraph] }),
});
const match = (title, text) => compareParties(sample(title, text), 'paper.example').matched;
assert.equal(
  match('Acme Corp opens a store', 'Jane Smith received consulting fees from Acme Corp.')[0].role,
  'Author',
);
assert.equal(
  match('Acme Corp opens a store', 'Daily Paper received funding from Acme Corp.')[0].role,
  'Publisher',
);
assert.equal(
  match('Acme Corp opens a store', 'Acme Corp paid Jane Smith for speaking.')[0].direction,
  1,
);
assert.equal(
  match('Acme Corp opens a store', 'Acme Corp paid Jane Smithson for speaking.').length,
  0,
);
assert.equal(
  match('Acme Corp opens a store', 'Jane Smith never received compensation from Acme Corp.').length,
  0,
);
assert.equal(
  match('Apple announces quarterly earnings', 'Jane Smith received consulting fees from Acme Corp.')
    .length,
  0,
);
assert.equal(
  match('Acme Corp opens a store', 'Alice Jones received compensation from Acme Corp.').length,
  0,
);
const water = sample('US water reporting', 'The river flooded recently.');
const unrelated = compareParties(water, 'apnews.com');
assert.equal(unrelated.matched.length, 0);
assert.ok(unrelated.other.length >= 3);
const grant = sample(
  'Walton Family Foundation funds water coverage',
  'The river flooded recently.',
);
assert.equal(compareParties(grant, 'apnews.com').matched.length, 1);
assert.equal(compareParties({ ...grant, date: '2019-04-01' }, 'apnews.com').matched.length, 0);
assert.equal(compareParties(grant, 'another.example').matched.length, 0);
assert.equal(
  compareParties(sample('Amazon buys a building', 'More details.'), 'washingtonpost.com').matched
    .length,
  0,
);
assert.equal(
  compareParties(sample('Jeff Bezos buys a building', 'More details.'), 'washingtonpost.com')
    .matched.length,
  1,
);
assert.equal(
  compareParties(water, 'unknown.com', [{ subject: 'NASA', actor: 'Daily Paper', federal: true }])
    .matched.length,
  0,
);
console.log(
  'Article, party, author, publisher, date, negation and background separation tests passed',
);
for (const url of ['https://x.com/news', 'https://example.com/video/1', 'https://youtu.be/id']) {
  assert.equal(
    rss('<item><title>Story</title><link>' + url + '</link></item>', 'Outlet').length,
    0,
  );
}
import { wireCopy } from '../worker/news.mjs';
import { networkPaths, lookup } from '../worker/records.mjs';
const wid = 'e'.repeat(32);
const copyPage =
  '<title>Wire news</title><meta name="author" content="JANE DOE and BOB SMITH"><p class="article-body__text">UnitedHealthcare issues an update.</p><script>{"source":{"name":"AP","source_id":"' +
  wid +
  '","source_type":"wires"}}</script>';
assert.throws(() => wireCopy(copyPage, 'b'.repeat(32), '', ''));
assert.throws(() => wireCopy(copyPage.replace('"AP"', '"Other"'), wid, '', ''));
const wire = wireCopy(copyPage, wid, '', '');
assert.deepEqual(wire.bylines, ['Jane Doe', 'Bob Smith']);
assert.equal(wire.publisher, 'Associated Press');
assert(wire.subjects.some((x) => x.name === 'UnitedHealthcare'));
const endpoint = (id, kind, extra = {}) => ({
  id,
  edges: [{ peer: 3, label: 'Example', kind, ...extra }],
});
assert.equal(networkPaths(endpoint(1, 'Position'), endpoint(2, 'Position')).length, 0);
assert.equal(networkPaths(endpoint(1, 'Ownership'), endpoint(2, 'Position')).length, 1);
assert.equal(
  networkPaths(
    endpoint(1, 'Ownership', { end: '2001-01-01' }),
    endpoint(2, 'Position', { date: '2010-01-01' }),
  ).length,
  0,
);
for (const provider of ['companies', 'courts'])
  assert.equal((await lookup(provider, 'Example', 'Example Media')).manual, true);
console.log('Wire ID, bylines, network and manual searches passed');
import { readingNotes } from '../worker/subjects.mjs';
assert.equal(
  readingNotes(['Google did not admit to the allegations as part of the settlement.'], [])
    .qualifiers.length,
  1,
);
assert.equal(
  readingNotes(['A new agreement was announced on Wednesday in San Francisco.'], []).qualifiers
    .length,
  0,
);
