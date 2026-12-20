import https from 'node:https';
import { lookup } from 'node:dns/promises';
import { isIPv4 } from 'node:net';
import { publicLink } from './research.mjs';

// Pin each connection to one public IPv4 address. Never follow an unchecked redirect.
export function publicAddress(ip) {
  if (!isIPv4(ip)) return false;
  const [a, b, c] = ip.split('.').map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}
export async function download(raw, signal, hops = 0) {
  const address = publicLink(raw);
  if (!address || hops > 3) throw Error('Unsupported URL');
  const url = new URL(address);
  const ips = await lookup(url.hostname, { family: 4, all: true });
  if (!ips.length || !ips.every((x) => publicAddress(x.address))) throw Error('Non-public address');
  signal.throwIfAborted();
  const res = await new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        signal,
        agent: false,
        family: 4,
        servername: url.hostname,
        lookup: (_host, _opts, done) => done(null, ips[0].address, 4),
        headers: {
          'User-Agent': 'ReadBetween/0.2 article evidence checker',
          Accept: 'text/html, application/pdf, text/plain',
          'Accept-Encoding': 'identity',
        },
      },
      resolve,
    );
    req.on('error', reject);
  });
  if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
    res.destroy();
    return download(new URL(res.headers.location, url).href, signal, hops + 1);
  }
  if (res.statusCode !== 200) {
    res.destroy();
    throw Error('Unavailable');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of res) {
    if (!size && chunk.subarray(0, 5).toString() === '%PDF-') return { pdf: true };
    chunks.push(chunk);
    size += chunk.length;
    if (size > 2200000) break;
  }
  return { html: Buffer.concat(chunks).toString() };
}
function words(str) {
  return str
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim();
}
export function checkText(doc, passage) {
  if (doc.pdf) return 'pdf';
  const page = doc.html
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]{1,1500}>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (_, m) => (m === 'amp' ? ' and ' : ' '));
  const quote = words(passage);
  return quote.length >= 22 &&
    quote.split(' ').length >= 5 &&
    (' ' + words(page) + ' ').includes(' ' + quote + ' ')
    ? 'matched'
    : 'unmatched';
}
export async function checkFindings(result, signal, fetchDoc = download) {
  const findings = [],
    seen = new Set();
  for (const raw of result.findings.slice(0, 10)) {
    const url = publicLink(raw.url);
    if (!url || !raw.claim || !raw.headline || !raw.source || seen.has(url + raw.claim)) continue;
    seen.add(url + raw.claim);
    const f = { url };
    for (const key of [
      'category',
      'date',
      'headline',
      'claim',
      'limit',
      'source',
      'from',
      'relationship',
      'to',
    ])
      f[key] = String(raw[key] || '')
        .trim()
        .slice(0, 800);
    if (
      !/^\d{4}-\d\d-\d\d$/.test(f.date) ||
      !Number.isFinite(Date.parse(f.date)) ||
      new Date(f.date).toISOString().slice(0, 10) !== f.date
    )
      f.date = '';
    findings.push({
      ...f,
      passage: String(raw.passage || '')
        .trim()
        .slice(0, 240),
    });
  }
  let next = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (next < findings.length) {
        const item = findings[next++];
        try {
          item.check = checkText(
            await fetchDoc(item.url, AbortSignal.any([signal, AbortSignal.timeout(9000)])),
            item.passage,
          );
        } catch {
          signal.throwIfAborted();
          item.check = 'unavailable';
        }
        if (item.check === 'matched' && item.passage.split(/\s+/).length > 18)
          item.check = 'unmatched';
        if (item.check !== 'matched') delete item.passage;
      }
    }),
  );
  if (!findings.length) throw Error('No usable public sources for this pass.');
  return {
    title: String(result.title || '').slice(0, 250),
    conclusion:
      findings.length === result.findings.length
        ? String(result.conclusion || '').slice(0, 1100)
        : '',
    findings,
    questions: result.questions.slice(0, 4).map((x) => String(x).slice(0, 380)),
  };
}
