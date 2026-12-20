import { lookup } from './records.mjs';
import { inspectParties, readingNotes } from './subjects.mjs';
const hosts = new Set(
  'theguardian.com theguardian.org apnews.com ap.org reuters.com bbc.com bbc.co.uk cnn.com finance.yahoo.com abcnews.com phys.org english.elpais.com news.sky.com abcnews.go.com cbsnews.com nbcnews.com foxnews.com nytimes.com nypost.com wsj.com washingtonpost.com news.yahoo.com yahoo.com usatoday.com npr.org newsmax.com msn.com politico.com aljazeera.com dw.com pbs.org vox.com wired.com axios.com bloomberg.com propublica.org time.com latimes.com scmp.com usnews.com ft.com forbes.com cnbc.com theverge.com arstechnica.com techcrunch.com nypost.com businessinsider.com independent.co.uk sky.com news.sky.com abc.net.au smh.com.au cbc.ca euronews.com france24.com edition.cnn.com thehill.com washingtonexaminer.com newsweek.com scientificamerican.com nature.com science.org statnews.com nationalgeographic.com espn.com economist.com rollingstone.com variety.com theatlantic.com newyorker.com theconversation.com slate.com salon.com medium.com substack.com reason.com nbcnews.com huffpost.com gatesfoundation.org whitehouse.gov nasa.gov nih.gov who.int un.org sec.gov justice.gov fda.gov cdc.gov congress.gov sfchronicle.com sfgate.com nypost.com sfstandard.com mirror.co.uk telegraph.co.uk dailymail.co.uk politico.eu marketwatch.com fortune.com time.com breitbart.com dailywire.com theintercept.com aljazeera.net abc7news.com go.com globalnews.ca'.split(
    ' ',
  ),
);
const feeds = [
  ['BBC', 'https://feeds.bbci.co.uk/news/world/rss.xml'],
  ['The Guardian', 'https://www.theguardian.com/world/rss'],
  ['Al Jazeera', 'https://www.aljazeera.com/xml/rss/all.xml'],
  ['CBS News', 'https://www.cbsnews.com/latest/rss/main'],
  ['NPR', 'https://www.npr.org/rss/rss.php?id=1001'],
  ['ABC News', 'https://abcnews.com/abcnews/topstories'],
];
const plain = (s) =>
  String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]{1,2000}>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|nbsp|quot|apos|rsquo|lsquo|ndash|mdash);/gi, (_, k) =>
      k[0] === '#'
        ? String.fromCodePoint(
            Math.min(
              1114111,
              parseInt(k.slice(k[1] === 'x' ? 2 : 1), k[1] === 'x' ? 16 : 10) || 32,
            ),
          )
        : {
            amp: '&',
            lt: '<',
            gt: '>',
            nbsp: ' ',
            quot: '"',
            apos: "'",
            rsquo: '’',
            lsquo: '‘',
            ndash: '–',
            mdash: '—',
          }[k] || ' ',
    )
    .replace(/\s+/g, ' ')
    .trim();
const pick = (s, re) => plain(s.match(re)?.[1]);
export function publicURL(raw) {
  const u = new URL(raw);
  if (
    !['https:', 'http:'].includes(u.protocol) ||
    u.port ||
    u.username ||
    u.password ||
    !u.hostname.includes('.') ||
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)
  )
    throw Error('Invalid link');
  if (
    /(^|\.)(youtube\.com|youtu\.be|instagram\.com|facebook\.com|tiktok\.com|reddit\.com|x\.com|twitter\.com|vimeo\.com|threads\.net)$/i.test(
      u.hostname,
    ) ||
    /\/(videos?|watch|shorts)(\/|$)|\.(mp4|mov|webm)$/i.test(u.pathname)
  )
    throw Error('Article required');
  u.hash = '';
  u.protocol = 'https:';
  return u;
}
async function get(url, options = {}, limit = 2200000) {
  const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6500), ...options });
  if (r.status >= 300 && r.status < 400 && r.headers.get('location'))
    return { next: new URL(r.headers.get('location'), url).href };
  if (!r.ok || !r.body) throw Error('Unavailable');
  const reader = r.body.getReader(),
    decoder = new TextDecoder();
  let text = '',
    size = 0;
  while (size < limit) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.length;
    text += decoder.decode(part.value, { stream: true });
  }
  if (size >= limit) reader.cancel().catch(() => {});
  return { text };
}
export function parsePage(html) {
  const meta = {};
  for (const m of html.matchAll(/<meta\s[^>]{1,5000}>/gi)) {
    const a = {};
    for (const x of m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
      a[x[1].toLowerCase()] = plain(x[2] || x[3]);
    const name = (a.property || a.name || '').toLowerCase();
    if (name && a.content) meta[name] = a.content;
  }
  let article = {};
  for (const match of html.matchAll(
    /<script[^>]{0,800}application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const x = JSON.parse(match[1]);
      const found = [x]
        .flat()
        .flatMap((y) => y['@graph'] || [y])
        .find((y) => /Article|Posting|Reportage/i.test(y['@type']));
      if (found) {
        article = found;
        break;
      }
    } catch {}
  }
  const names = (x) =>
    [x]
      .flat()
      .map((a) => a?.name || (typeof a === 'string' ? a : ''))
      .filter(Boolean)
      .join(', ')
      .slice(0, 145);
  const title = plain(
    article.headline || meta['og:title'] || pick(html, /<title[^>]*>([\s\S]*?)<\/title>/i),
  ).slice(0, 230);
  if (
    !title ||
    /just a moment|access denied|robot check|captcha|attention required|^error|page not found|please enable javascript|^403|^404|^sign in/i.test(
      title,
    )
  )
    throw Error('No readable title');
  const cleaned = html.replace(/<(script|style|nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const visible = cleaned.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1] || cleaned;
  const paras = Array.from(visible.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi), (x) =>
    plain(x[1]),
  ).filter((x) => x.length > 12 && x.length < 3000);
  const story = {
    title,
    publisher: names(article.publisher) || meta['og:site_name'] || '',
    author: names(article.author) || meta.author || '',
    date: article.datePublished || meta['article:published_time'] || '',
    description: plain(
      article.description || meta['og:description'] || meta.description || paras[0],
    ).slice(0, 355),
    scanned: paras.length,
  };
  const entities = [article.about, article.mentions].flat().filter(Boolean);
  const authors = [article.author]
    .flat()
    .filter(Boolean)
    .map((x) => names(x))
    .filter(Boolean);
  const parties = inspectParties({ ...story, entities, authors, paragraphs: paras });
  return { ...story, ...parties, notes: readingNotes(paras, parties.subjects) };
}
async function directRead(raw) {
  let u = publicURL(raw);
  for (let i = 0; i < 4; i++) {
    if (!hosts.has(u.hostname.replace(/^www\./, ''))) throw Error('Unlisted domain');
    const r = await get(u.href);
    if (r.next) {
      u = publicURL(r.next);
      continue;
    }
    return { ...parsePage(r.text), url: u.href };
  }
  throw Error('Too many redirects');
}
// A pointer speeds up lookup, but an ID on the live wire copy must match.
const wireIndex = {
  ee1e853f43af4cd3f3f21c3b84447299:
    'https://www.opb.org/article/2026/12/18/luigi-mangione-gets-more-than-35-years-in-prison-in-the-killing-of-unitedhealthcare-s-brian-thompson/',
};
export function wireCopy(html, id, original, copy) {
  if (
    !/^[a-f0-9]{32}$/.test(id) ||
    !html.includes('"source":{"name":"AP","source_id":"' + id + '","source_type":"wires"')
  )
    throw Error('Unverified copy');
  const story = parsePage(html);
  story.title = pick(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i) || story.title;
  const paragraphs = Array.from(
    html.matchAll(/<p class="article-body__text[^"]*">([\s\S]*?)<\/p>/g),
    (m) => plain(m[1]),
  );
  if (!paragraphs.length) throw Error('No wire text');
  const authors = story.author
    .split(/, | and /i)
    .map((n) =>
      n === n.toUpperCase() ? n.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : n,
    );
  const data = {
    ...story,
    publisher: 'Associated Press',
    author: authors.join(', '),
    description: paragraphs[0].slice(0, 355),
    scanned: paragraphs.length,
    url: original,
    copy,
    via: 'AP wire · via OPB',
  };
  const people = inspectParties({ ...data, authors, paragraphs });
  return { ...data, ...people, notes: readingNotes(paragraphs, people.subjects) };
}
export async function read(raw) {
  const u = publicURL(raw);
  try {
    return await directRead(raw);
  } catch (err) {
    const id = u.pathname.match(/(?:-|\/)([a-f0-9]{32})\/?$/)?.[1];
    if (!id || !/^([w]{3}\.)?apnews\.com$/.test(u.hostname) || !u.pathname.startsWith('/article/'))
      throw err;
    let candidates = [wireIndex[id]].filter(Boolean);
    if (!candidates.length) {
      const slug = u.pathname.split('/')[2].replace(id, '').replaceAll('-', ' ').trim();
      const r = await get(
        'https://www.bing.com/news/search?format=rss&q=' +
          encodeURIComponent('site:opb.org ' + (slug || id)),
        { signal: AbortSignal.timeout(2600) },
        600000,
      );
      candidates = rss(r.text || '', '')
        .map((x) => x.url)
        .filter((x) => x.startsWith('https://www.opb.org/article/'))
        .slice(0, 3);
    }
    return Promise.any(
      candidates.map(async (copy) => wireCopy((await get(copy)).text, id, u.href, copy)),
    );
  }
}
export function rss(xml, publisher) {
  const list = [];
  for (const match of xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const row = match[1];
    try {
      const title = pick(row, /<title>([\s\S]*?)<\/title>/i),
        uri = new URL(pick(row, /<link>([\s\S]*?)<\/link>/i));
      const url = publicURL(
        uri.hostname === 'www.bing.com' ? uri.searchParams.get('url') : uri.href,
      );
      const name =
        publisher || pick(row, /<News:Source>([\s\S]*?)<\/News:Source>/i) || url.hostname;
      if (title)
        list.push({
          title: title.slice(0, 220),
          url: url.href,
          publisher: name,
          date: pick(row, /<pubDate>(.*?)<\/pubDate>/i),
          description: plain(pick(row, /<description>([\s\S]*?)<\/description>/i)).slice(0, 210),
          via: publisher ? 'Publisher RSS' : 'Bing News RSS',
        });
    } catch {}
  }
  return list;
}
const stop = new Set(
  'what when where does about there these their after over into with from have will more news this that they them could would here been says than were your other most live updates latest first should being some which report reports said amid before under why how only between'.split(
    ' ',
  ),
);
const terms = (q) => [
  ...new Set(
    (q.toLowerCase().match(/[\p{L}\d]+/gu) || []).filter(
      (t) => (t.length >= 3 && !stop.has(t)) || /^\d\d$|^us$|^uk$|^eu$|^ai$/.test(t),
    ),
  ),
];
async function search(query, omit) {
  const q = query.trim().slice(0, 155),
    keys = terms(q);
  if (!q) return [];
  const urls = [
    ['', 'https://www.bing.com/news/search?format=rss&q=' + encodeURIComponent(q)],
    ...feeds,
  ];
  const results = await Promise.all(
    urls.map(async ([name, url]) => {
      try {
        const r = await get(url, { signal: AbortSignal.timeout(4600) }, 600000);
        return rss(r.text || '', name);
      } catch {
        return [];
      }
    }),
  );
  if (!results.flat().length) throw Error();
  const data = results
    .flat()
    .map((item) => {
      const words = new Set(terms(item.title + ' ' + item.description)),
        matched = keys.filter((k) => words.has(k));
      return { ...item, matched, score: matched.length + (item.via === 'Bing News RSS' ? 0.2 : 0) };
    })
    .filter(
      (r) =>
        r.matched.length >= Math.min(2, keys.length || 1) ||
        (r.via === 'Bing News RSS' && (!keys.length || r.matched.length)),
    );
  const seen = new Set([omit]),
    unique = [];
  for (const row of data.sort((a, b) => b.score - a.score)) {
    const host = new URL(row.url).hostname.replace(/^www\./, '');
    const network = host.replace(/^(finance|news)\.yahoo\.com$/, 'yahoo.com');
    if (
      seen.has(network) ||
      seen.has(host) ||
      seen.has(row.publisher.toLowerCase()) ||
      unique.some((x) => x.title === row.title)
    )
      continue;
    seen.add(network);
    seen.add(host);
    seen.add(row.publisher.toLowerCase());
    unique.push(row);
  }
  return unique.slice(0, 8);
}
const agencyURL = 'https://api.usaspending.gov/api/v2/search/spending_by_award/';
async function contracts(name, grant = false) {
  const n = name.trim().slice(0, 100);
  if (n.length < 4) throw Error();
  const fields = [
    'Award ID',
    'Recipient Name',
    'Award Amount',
    'Awarding Agency',
    'Start Date',
    'End Date',
    'Description',
  ];
  const r = await get(agencyURL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filters: {
        recipient_search_text: [n],
        award_type_codes: grant ? ['02', '03', '04', '05'] : ['A', 'B', 'C', 'D'],
      },
      fields,
      page: 1,
      limit: 12,
      sort: 'Start Date',
      order: 'desc',
    }),
  });
  const norm = (x) =>
    String(x || '')
      .toLowerCase()
      .replace(/^the /, '')
      .replace(/[^a-z0-9]/g, '');
  if (norm(n).length < 3) throw Error();
  return JSON.parse(r.text)
    .results.filter((x) => norm(x['Recipient Name']) === norm(n))
    .map((x) => ({
      payer: x['Awarding Agency'],
      recipient: x['Recipient Name'],
      amount: x['Award Amount'],
      reason: x.Description,
      start: x['Start Date'],
      end: x['End Date'],
      url: 'https://www.usaspending.gov/award/' + encodeURIComponent(x.generated_internal_id),
    }));
}
export default {
  async fetch(request, env = {}) {
    const u = new URL(request.url);
    if (
      u.pathname === '/api/offshore' &&
      request.method === 'POST' &&
      request.headers.get('x-reader') === 'archive'
    ) {
      const file = await fetch(
        'https://offshoreleaks-data.icij.org/offshoreleaks/csv/full-oldb.LATEST.zip',
        { redirect: 'error' },
      );
      if (!file.ok || Number(file.headers.get('content-length')) > 110000000)
        return new Response('Archive unavailable', { status: 503 });
      return new Response(file.body, {
        headers: { 'Content-Type': 'application/zip', 'Cache-Control': 'no-store' },
      });
    }
    if (u.pathname === '/api/news') {
      if (
        request.method !== 'POST' ||
        request.headers.get('content-type') !== 'application/json' ||
        Number(request.headers.get('content-length')) > 5000
      )
        return new Response('Invalid request', { status: 400 });
      try {
        const { action, input, omit } = await request.json();
        if (typeof input !== 'string' || input.length > 2500) throw Error();
        if (action === 'records') {
          const { source, peer } = omit || {};
          if (
            ![input, peer].every(
              (x) =>
                typeof x === 'string' &&
                x.trim().length >= 2 &&
                x.length <= 105 &&
                !/[<>\r\n]/.test(x),
            )
          )
            throw Error();
          return Response.json(
            { data: await lookup(source, input, peer, env) },
            { headers: { 'Cache-Control': 'no-store' } },
          );
        }
        const data =
          action === 'read'
            ? await read(input)
            : ['contracts', 'grants'].includes(action)
              ? await contracts(input, action === 'grants')
              : action === 'search'
                ? await search(input, omit)
                : null;
        return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
      } catch {
        return Response.json({ error: 'No record retrieved' }, { status: 422 });
      }
    }
    const path = u.pathname === '/' ? '/index.html' : u.pathname;
    if (!Object.hasOwn(assets, path)) return new Response('Not found', { status: 404 });
    return new Response(assets[path], {
      headers: {
        'content-type':
          (path.endsWith('.js')
            ? 'text/javascript'
            : path.endsWith('.css')
              ? 'text/css'
              : 'text/html') + '; charset=utf-8',
        'referrer-policy': 'no-referrer',
        'cache-control': 'no-cache',
      },
    });
  },
};
