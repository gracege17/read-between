import assert from 'node:assert/strict';
import { checkFindings, checkText, publicAddress } from '../server/evidence.mjs';
import { publicLink } from '../server/research.mjs';
import { deepRequest, investigate } from '../server/investigate.mjs';

const signal = new AbortController().signal;
for (const url of [
  'http://example.org',
  'https://user@public.com',
  'https://localhost',
  'https://company.local',
  'https://127.0.0.1',
  'https://[::1]',
  'https://0x7f000001',
  'https://name.com:8123',
  'javascript:alert(1)',
])
  assert.equal(publicLink(url), '');
for (const ip of [
  '127.0.0.1',
  '169.254.169.254',
  '172.28.0.1',
  '192.168.1.5',
  '100.79.1.2',
  '::1',
  '0.0.0.0',
])
  assert.equal(publicAddress(ip), false);
assert.equal(publicAddress('8.8.8.8'), true);
const url = 'https://example.org/article';
assert.equal(publicLink(url + '?utm_source=mail'), url);
const passage = 'the grant started in the following year';
const html = '<b>The grant</b> started in the following year.';
assert.equal(checkText({ html }, passage), 'matched');
assert.equal(checkText({ html: '<script>' + passage + '</script>' }, passage), 'unmatched');
assert.equal(checkText({ html }, 'the grant'), 'unmatched');
const f = {
  headline: 'Public grant',
  claim: 'An award was announced.',
  source: 'Annual report',
  url,
  passage,
  date: 'not a date',
};
const report = { findings: [f], questions: ['Was the award restricted?'], conclusion: 'Unclear.' };
const checked = await checkFindings(
  {
    ...report,
    findings: [
      f,
      f,
      { ...f, url: 'file:///bad' },
      { ...f, url: url + '/pdf' },
      { ...f, url: url + '/404' },
    ],
  },
  signal,
  async (link) => {
    if (link.endsWith('404')) throw Error('unavailable');
    return link.endsWith('pdf') ? { pdf: true } : { html };
  },
);
assert.deepEqual(
  checked.findings.map((i) => i.check),
  ['matched', 'pdf', 'unavailable'],
);
assert.equal(checked.findings[0].date, '');
assert.equal(checked.findings[1].passage, undefined);
assert.equal(checked.conclusion, '');
await assert.rejects(checkFindings({ ...report, findings: [] }, signal), /No usable/);
const events = [],
  prompts = [];
const options = {
  getArticle: async (url) => ({ url, title: 'Example City Council' }),
  run: async (prompt) => {
    prompts.push(prompt);
    return prompts.length === 1
      ? report
      : { ...report, findings: [{ ...f, url: url + '/comparison', category: 'Comparison' }] };
  },
  verify: (r, s) => checkFindings(r, s, async () => ({ html })),
};
await investigate(url, (e) => events.push(e), signal, options);
assert.deepEqual(
  events.filter((e) => e.type === 'stage').map((e) => e.key),
  ['read', 'trace', 'check', 'review', 'check'],
);
assert.match(prompts[0], /Example City Council/);
assert.doesNotMatch(prompts[0], /Google|EPIC|Proton|Fairplay/);
assert.match(prompts[1], /Was the award restricted/);
assert.match(prompts[1], /disconfirming/);
assert.match(prompts[1], /"check":"matched"/);
assert.equal(events.at(-2).result.newSources, 1);
assert.equal(events.at(-1).type, 'done');
await assert.rejects(
  investigate(url, () => {}, AbortSignal.abort(), options),
  { name: 'AbortError' },
);
assert.equal(prompts.length, 2);

// A failed review must leave the first report visible and never signal completion.
const partial = [];
await assert.rejects(
  investigate(url, (e) => partial.push(e), signal, {
    ...options,
    run: async (prompt) => {
      if (prompt.includes('Challenge the previous investigation'))
        throw Error('second pass offline');
      return report;
    },
  }),
  /second pass offline/,
);
assert.deepEqual(
  partial.filter((e) => e.type === 'report').map((e) => e.key),
  ['trace'],
);
assert.ok(!partial.some((e) => e.type === 'done'));
const failedCheck = await checkFindings(report, signal, async () => ({
  html: 'A different source.',
}));
assert.equal(failedCheck.findings[0].check, 'unmatched');
assert.equal(failedCheck.findings[0].passage, undefined);

const headers = { 'content-type': 'application/json', 'x-reader': 'investigate' };
async function rejectedRequest(link, requestHeaders = headers) {
  let code;
  const req = {
    method: 'POST',
    headers: requestHeaders,
    async *[Symbol.asyncIterator]() {
      yield JSON.stringify({ url: link });
    },
  };
  const res = {
    writeHead(c) {
      code = c;
      return this;
    },
    end() {},
  };
  await deepRequest(req, res);
  assert.equal(code, 400);
}
await rejectedRequest(url, {});
await rejectedRequest('https://127.0.0.1/');
await rejectedRequest(url + '?access_token=private');
await rejectedRequest('https://youtube.com/watch?v=example');
console.log(
  'Live research orchestration, challenge pass, cancellation and source checks passed offline',
);
