import { codexResearch, promptFor, publicLink } from './research.mjs';
import { checkFindings, download } from './evidence.mjs';
import { parsePage, publicURL, read } from '../worker/news.mjs';

export async function articleContext(url) {
  let s;
  try {
    s = await read(url);
  } catch {
    // Arbitrary publishers get the same public-only, address-pinned transport as citations.
    try {
      const { html } = await download(url, AbortSignal.timeout(8000));
      if (html) s = parsePage(html);
    } catch {}
  }
  if (!s) return { url, access: 'URL only. Verify identity before using related material.' };
  return {
    url,
    copy: s.copy,
    title: s.title,
    date: s.date,
    publisher: s.publisher,
    author: s.author,
    summary: s.description,
    outline: s.notes?.outline,
    quotes: s.notes?.claims,
    qualifications: s.notes?.qualifiers,
  };
}

export async function investigate(
  url,
  emit,
  signal,
  { getArticle = articleContext, run = codexResearch, verify = checkFindings } = {},
) {
  emit({
    type: 'stage',
    key: 'read',
    text: 'Reading the story and identifying the original source',
  });
  const article = await getArticle(url);
  signal.throwIfAborted();
  emit({
    type: 'article',
    title: article.title || '',
    limited: !article.title,
    summary: article.summary,
    publisher: article.publisher,
  });
  let prior;
  for (const [key, text] of [
    ['trace', 'Tracing earlier decisions, sponsors and financial records'],
    ['review', 'Looking for counter-evidence and alternative explanations'],
  ]) {
    emit({ type: 'stage', key, text });
    const report = await run(promptFor(article, prior), emit, signal);
    emit({
      type: 'stage',
      key: 'check',
      text: 'Checking cited pages and looking for matching passages',
    });
    const result = await verify(report, signal);
    signal.throwIfAborted();
    if (key === 'review') {
      const old = new Set(prior.findings.map((x) => x.url.split('#')[0]));
      result.newSources = new Set(
        result.findings.map((x) => x.url.split('#')[0]).filter((u) => !old.has(u)),
      ).size;
    }
    emit({ type: 'report', key, result });
    prior = result;
  }
  emit({ type: 'done' });
}

let busy = false;
export async function deepRequest(req, res) {
  if (
    req.method !== 'POST' ||
    req.headers['content-type'] !== 'application/json' ||
    req.headers['x-reader'] !== 'investigate'
  )
    return res.writeHead(400).end();
  if (busy) return res.writeHead(409).end();
  let url;
  try {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 4096) throw Error();
    }
    url = publicLink(publicURL(JSON.parse(body).url).href);
    if (!url || /[?&](?:token|session|signature|key|password|auth|access_token)=/i.test(url))
      throw Error();
  } catch {
    return res.writeHead(400).end();
  }
  if (busy) return res.writeHead(409).end();
  busy = true;
  const cancel = new AbortController();
  const timer = setTimeout(() => cancel.abort(), 360000);
  res.on('close', () => cancel.abort());
  res.writeHead(200, {
    'Content-Type': 'application/x-ndjson',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  function emit(data) {
    if (!res.destroyed) res.write(JSON.stringify(data) + '\n');
  }
  const heartbeat = setInterval(() => emit({ type: 'heartbeat' }), 12000);
  try {
    await investigate(url, emit, cancel.signal);
  } catch (err) {
    const message = cancel.signal.aborted
      ? 'Time limit reached. Completed results are kept.'
      : /^(Codex CLI|Run codex login|Model usage|Live search did|No live search|No usable public)/.test(
            err.message,
          )
        ? err.message
        : 'Could not complete the investigation. Try again or use the article checks.';
    emit({ type: 'error', text: message });
  } finally {
    clearInterval(heartbeat);
    clearTimeout(timer);
    busy = false;
    res.end();
  }
}
