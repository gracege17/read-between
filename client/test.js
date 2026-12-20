const assert = require('node:assert/strict');
const fs = require('node:fs'),
  vm = require('node:vm');
const read = (name) => fs.readFileSync(__dirname + '/' + name, 'utf8');
const html = read('index.html');
const nodes = {};
const ctx = vm.createContext({
  document: { getElementById: (id) => (nodes[id] ??= {}) },
  location: { protocol: 'https:' },
  URL,
});
for (const [, file] of html.matchAll(/<script src="([^"]+)"/g)) vm.runInContext(read(file), ctx);
assert.equal(ctx.mapped('fakewsj.com'), undefined);
assert.equal(ctx.mapped('www.wsj.com').owner, ctx.mapped('nypost.com').owner);
assert.doesNotMatch(html, /export notes|video|download/i);
for (const url of [
  'https://www.youtube.com/watch?v=a',
  'https://www.bbc.com/news/videos/123',
  'https://x.com/news/status/11',
]) {
  nodes.links.value = url;
  nodes.collect.onclick();
  assert.match(nodes.error.textContent, /news article/);
}
const testUrl =
  'https://finance.yahoo.com/technology/ai/articles/exclusive-google-pay-1-billion-154453529.html?guccounter=1';
assert(ctx.googleLink(testUrl));
assert(!ctx.googleLink(testUrl.replace('finance.yahoo.com', 'example.org')));
assert(!ctx.googleEvent({ url: 'https://apnews.com', title: 'Google invests $1 billion in AI' }));
const offline = ctx.prepareReport({ url: testUrl, failed: true });
assert(offline.saved && offline.publisher === 'Reuters');
const questions = ctx.googleChecks(offline);
assert.equal(questions.length, 3);
assert(questions.every((q) => q.cards.every((c) => c.limit && c.url.startsWith('https://'))));
assert.equal(
  ctx.articleChecks({
    url: 'https://example.com',
    notes: { qualifiers: ['The agency denied the claim.'] },
  }).length,
  1,
);
assert.equal(ctx.articleChecks({ url: 'https://example.com' }).length, 0);
assert(
  ctx
    .articleChecks({
      url: 'https://www.theguardian.com/',
      subjects: [{ name: 'OpenAI' }],
      date: '2024-12-15',
    })[0]
    .cards.some((x) => x.tag === 'Timing'),
);
const [funding, competition, order] = questions.map((q) => ctx.investigationDetails(q, true));
assert.match(funding, /How we investigated/);
assert.match(funding, /details class="howCheck" open/);
assert.match(funding, /Proton fundraiser/);
assert.doesNotMatch(competition, /Proton fundraiser/);
assert.match(competition, /OpenAI complaint/);
assert.match(order, /#page=2"/);
assert.match(order, /#page=21"/);
assert.doesNotMatch(order, /OpenAI complaint/);
const excerpts = ctx.articleChecks({
  url: 'https://example.com/news',
  notes: { qualifiers: ['Claim denied', 'A response is pending'] },
})[0];
const method = ctx.investigationDetails(excerpts, false);
assert.equal(method.match(/href=/g).length, 1);
assert.doesNotMatch(method, /Proton|undefined|class="howCheck" open/);
assert.match(method, /article text/);
assert.doesNotMatch(read('counter.js'), /Each check addresses the question selected above/);
