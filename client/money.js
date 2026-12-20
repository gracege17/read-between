const demoURL =
  'https://www.theguardian.com/technology/2025/aug/07/openai-chatgpt-upgrade-big-step-forward-human-jobs-gpt-5';
const sampleNews = {
  title: 'OpenAI introduces GPT-5 and describes its limits',
  url: demoURL,
  publisher: 'The Guardian',
  author: 'Dan Milmo',
  date: '2025-08-07',
  description:
    'OpenAI highlighted improved coding and writing while acknowledging that the system still cannot learn continuously.',
  via: 'Saved example summary',
};
const comparison = [
  {
    title: 'OpenAI launches GPT-5 free to all ChatGPT users',
    publisher: 'Ars Technica',
    url: 'https://arstechnica.com/ai/2025/08/openai-launches-gpt-5-free-to-all-chatgpt-users/',
    date: '2025-08-07',
    via: 'Same event',
    description: 'Availability and features of the new model.',
  },
  {
    title: 'OpenAI’s GPT-5 is here',
    publisher: 'TechCrunch',
    url: 'https://techcrunch.com/2025/08/07/openais-gpt-5-is-here/',
    date: '2025-08-07',
    via: 'Same event',
    description: 'The launch of GPT-5 and how it works.',
  },
  { ...sampleNews, via: 'Same event' },
];
const labels = {
  'bbc.com': 'BBC',
  'bbc.co.uk': 'BBC',
  'aljazeera.com': 'Al Jazeera',
  'cnbc.com': 'CNBC',
  'nbcnews.com': 'NBC News',
  'foxnews.com': 'Fox News',
  'propublica.org': 'ProPublica',
  'nasa.gov': 'NASA',
  'techcrunch.com': 'TechCrunch',
  'arstechnica.com': 'Ars Technica',
};
const known = {
  'apnews.com': 'THE ASSOCIATED PRESS',
  'ap.org': 'THE ASSOCIATED PRESS',
  'reuters.com': 'REUTERS NEWS & MEDIA INC.',
  'nytimes.com': 'THE NEW YORK TIMES COMPANY',
  'npr.org': 'NATIONAL PUBLIC RADIO INC',
  'theguardian.com': 'Guardian News & Media',
  'wsj.com': 'DOW JONES & COMPANY INC',
};
let epoch = 0,
  searchRows = [],
  originalSearch = '',
  selected = null;
const dateText = (x) =>
  x && Number.isFinite(Date.parse(x))
    ? new Date(x).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '';
const moneyFmt = (x) =>
  Number.isFinite(x)
    ? new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2,
      }).format(x)
    : 'Amount not shown';
const newsHost = (url) => new URL(url).hostname.replace(/^www\./, '');
const home = (host) =>
  Object.keys({ ...known, ...labels }).find((x) => host === x || host.endsWith('.' + x)) || host;
async function requestNews(action, input, omit = '') {
  const res = await fetch('/api/news', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, input, omit }),
    signal: AbortSignal.timeout(12500),
  });
  if (!res.ok) throw Error();
  return (await res.json()).data;
}
function openReport() {
  stopResearch();
  $('split').classList.remove('hasStory');
  $('graph').replaceChildren();
  $('otherFunds').replaceChildren();
  $('otherFunds').hidden = true;
  $('analysis').hidden = true;
  selected = null;
  $('report').hidden = false;
  document.body.classList.add('compact');
  window.scrollTo(0, 0);
}
function headlineQuery(text) {
  const stop =
    /^(the|and|about|after|from|what|will|with|that|this|before|when|into|over|their|they|were|have|more|news|amid|says|live|updates|reports|why|how|who|where|which|been|your|than|would|there|could|should|latest|here)$/i;
  return [
    ...new Set(
      (text.match(/[\p{L}0-9]+/gu) || []).filter(
        (w) => !stop.test(w) && (w.length > 2 || /^[A-Z0-9]{2}$/.test(w)),
      ),
    ),
  ]
    .slice(0, 6)
    .join(' ');
}
function awardRecord(r, kind) {
  return {
    subject: r.payer,
    actor: r.recipient,
    amount: r.amount,
    date: r.start,
    kind,
    direction: 1,
    federal: true,
    url: r.url,
    detail: [
      r.reason || 'No purpose supplied.',
      r.end ? 'End date ' + r.end + '.' : '',
      'Recipient matched by name only. An award is not proof of disbursement or payment for this coverage.',
    ].join(' '),
  };
}
async function displayStory(s, host) {
  selected = s;
  const key = googleLink(s.url) ? 'reuters.com' : home(host);
  const name =
    known[key] ||
    ((!s.failed || s.via) && s.publisher !== host && s.publisher !== 'MSN' ? s.publisher : '');
  const fallback = s.saved
    ? '<div class="warning">Live article unavailable. Showing a saved summary and reviewed external sources.</div>'
    : s.copy
      ? '<small class="wireNote">AP blocked automated access. ' +
        link('Read the OPB copy', s.copy) +
        ' · Matched by AP story ID. Date shown is the republication date.</small>'
      : s.failed
        ? '<div class="warning">Original page unavailable. ' +
          (s.via ? 'Showing the feed summary.' : 'Search by event below.') +
          '</div>'
        : '';
  $('articleView').innerHTML =
    '<div class="label">' +
    esc(s.publisher) +
    ' · ' +
    esc(s.via || (s.failed ? 'Domain only' : 'Publisher page')) +
    '</div><h1>' +
    esc(s.title || 'Article unavailable') +
    '</h1>' +
    fallback +
    '<div class="byline">' +
    esc(
      [partyKey(s.author) === partyKey(s.publisher) ? '' : s.author, dateText(s.date)]
        .filter(Boolean)
        .join(' · '),
    ) +
    '</div><div class="summary"><b>Summary</b><p>' +
    esc(s.description || 'No summary was available from this publisher.') +
    '</p></div>' +
    link('Open original', s.url) +
    '<small id="checkStatus"></small>';
  $('graph').innerHTML = '';
  $('otherFunds').open = false;
  showAnalysis(s);
  const session = initMap(s, name);
  if (name.length < 4) return;
  const results = await Promise.allSettled(
    ['grants', 'contracts'].map((action) => requestNews(action, name)),
  );
  if (selected !== s || session !== investigation) return;
  const rows = results.flatMap((r, i) =>
    r.status === 'fulfilled'
      ? r.value
          .filter((v) => v.payer && v.recipient && v.url)
          .map((v) => awardRecord(v, i ? 'Federal contract' : 'Federal grant'))
      : [],
  );
  const failures = results.flatMap((r, i) =>
    r.status === 'rejected' ? [i ? 'contracts' : 'grants'] : [],
  );
  updateAwards(
    session,
    rows,
    failures.length
      ? 'Federal lookup unavailable for ' + failures.join(' and ') + '.'
      : 'US awards checked for ' + name + '.',
  );
}
function asQuery(text) {
  const words = text
    .replace(/[-_]/g, ' ')
    .split(' ')
    .filter((x) => x.length < 23 && !/^\d{4,}$/.test(x));
  return headlineQuery(words.join(' '));
}
async function story(url, topic = '', row = null, deep = false) {
  const n = ++epoch;
  $('links').value = url;
  openReport();
  $('toResults').hidden = !originalSearch;
  $('articleView').innerHTML =
    '<p class="load">Reading the publisher’s page and checking funding disclosures…</p>';
  const keepList = !!(
    row &&
    $('coverage').querySelector('.result') &&
    $('keywords')?.value === topic
  );
  if (!keepList) $('coverage').replaceChildren();
  let s;
  try {
    s = await requestNews('read', url);
  } catch {
    s = { ...row, url, failed: true };
    if (url === demoURL) s = { ...sampleNews, bylines: ['Dan Milmo'] };
  }
  if (n !== epoch) return;
  s = { ...prepareReport(s), deep };
  const host = newsHost(s.url);
  s.publisher =
    s.publisher || profile(host)?.name || mapped(host)?.name || labels[home(host)] || host;
  $('split').classList.add('hasStory');
  $('otherFunds').hidden = false;
  displayStory(s, host);
  const slug =
    new URL(url).pathname
      .split('/')
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)[0] || '';
  const q =
    topic ||
    (googleEvent(s)
      ? 'Google FTC Gemini schools settlement'
      : s.copy
        ? asQuery(slug) || asQuery(s.title)
        : asQuery(s.title || slug));
  if (keepList) {
    $('coverage').querySelector('h2').textContent = 'Other coverage';
    $('coverage')
      .querySelectorAll('.result')
      .forEach((el, j) => el.classList.toggle('reading', searchRows[j]?.url === row.url));
  } else related(q, n, host);
}
async function related(q, n, omit = '') {
  const box = $('coverage');

  box.innerHTML =
    '<h2>' +
    (omit ? 'Coverage from other publishers' : 'Choose a story to check') +
    '</h2><form id="refine" class="lookup"><input aria-label="Event keywords" id="keywords" placeholder="Type the event or subject" value="' +
    esc(q) +
    '"><button>Search news</button></form><div id="newsRows" aria-live="polite"></div>';
  $('refine').onsubmit = (e) => {
    e.preventDefault();
    const value = $('keywords').value.trim();
    if (value) {
      if (!omit) originalSearch = value;
      related(value, ++epoch, omit);
    }
  };
  if (!q) {
    $('newsRows').textContent = 'No reliable title was available. Search by the name of the event.';
    return;
  }
  const area = $('newsRows');
  area.innerHTML = '<p class="load">Looking for reporting from different publishers…</p>';
  let rows;
  if (q === 'OpenAI GPT-5 launch' && comparison.some((r) => r.url === selected?.url))
    rows = comparison;
  else
    try {
      rows = await requestNews('search', q, omit);
    } catch {}
  if (n !== epoch) return;
  searchRows = rows || [];
  if (!searchRows.length) {
    area.innerHTML =
      '<p>' +
      (rows
        ? 'No matching headlines returned. Try two or three names or keywords.'
        : 'The news search could not be reached.') +
      '</p>' +
      link('Search Google News', 'https://news.google.com/search?q=' + encodeURIComponent(q));
    return;
  }
  area.innerHTML =
    (rows === comparison
      ? '<small>Three selected reports on the August 2025 launch. Select a headline to switch publishers.</small>'
      : '<small>Matched by keywords. Check the dates to confirm the same event.</small>') +
    '<div class="results">' +
    searchRows
      .map(
        (r, i) =>
          '<div class="result ' +
          (r.url === selected?.url ? 'reading' : '') +
          '"><div class="label">' +
          esc(r.publisher) +
          ' · ' +
          esc(dateText(r.date)) +
          '</div><h3><button onclick="followStory(' +
          i +
          ')">' +
          esc(r.title) +
          '</button></h3><p>' +
          esc(r.description) +
          '</p><div class="row"><button class="soft" onclick="followStory(' +
          i +
          ')">Read analysis</button>' +
          link('Original', r.url) +
          '</div><small>' +
          esc(r.via) +
          ' · ' +
          esc(newsHost(r.url)) +
          '</small></div>',
      )
      .join('') +
    '</div>';
}
function followStory(i) {
  const r = searchRows[i],
    q = $('keywords').value.trim();
  if (!originalSearch && !selected) originalSearch = q;
  story(r.url, q, r, $('liveAI').checked);
}
async function multiStory(urls) {
  const n = ++epoch;
  originalSearch = '';
  openReport();
  $('toResults').hidden = true;
  $('coverage').replaceChildren();
  const el = $('articleView');
  el.innerHTML =
    '<h1>Check each publisher</h1><p>Choose a report for financial records and related coverage.</p>' +
    urls
      .map(
        (u, i) =>
          '<div class="result" id="pending' + i + '">Reading ' + esc(newsHost(u)) + '…</div>',
      )
      .join('');
  searchRows = [];
  for (let i = 0; i < urls.length; i++) {
    let r;
    try {
      r = await requestNews('read', urls[i]);
    } catch {
      r = { url: urls[i] };
    }
    if (n !== epoch) return;
    $('pending' + i).innerHTML =
      '<div class="label">' +
      esc(r.publisher || newsHost(r.url)) +
      '</div><h3>' +
      esc(r.title || 'Only the link is available') +
      '</h3><p>' +
      esc(r.description) +
      '</p><button>Read analysis</button>';
    $('pending' + i).querySelector('button').onclick = () => {
      story(r.url, '', null, $('liveAI').checked);
      $('toResults').hidden = false;
      $('toResults').onclick = () => {
        resetBack();
        multiStory(urls);
      };
    };
  }
}
function resetBack() {
  $('toResults').onclick = () => topicSearch(originalSearch);
}
function topicSearch(q) {
  resetBack();
  $('links').value = q;
  openReport();
  selected = null;
  originalSearch = q;
  $('toResults').hidden = true;
  $('articleView').replaceChildren();
  related(q, ++epoch);
}
$('toResults').onclick = () => topicSearch(originalSearch);
$('searchAgain').onclick = () => {
  resetBack();
  epoch++;
  originalSearch = '';
  start();
  $('links').focus();
  $('links').select();
};
$('collect').onclick = () => {
  const t = $('links').value.trim();
  if (!t) {
    $('error').textContent = 'Enter a public link or the event you want to check.';
    return;
  }
  if (location.protocol === 'file:') {
    $('error').textContent = 'Open this app with the included launcher to enable live search.';
    return;
  }
  resetBack();
  $('error').textContent = '';
  originalSearch = '';
  if (
    /(?:https?:\/\/|www\.)\S*\/(?:videos?|watch|shorts)(?:[/?#]|$)|(?:^|\s)(?:https?:\/\/)?(?:[a-z0-9-]+\.)*(?:youtube\.com|youtu\.be|instagram\.com|facebook\.com|tiktok\.com|reddit\.com|x\.com|twitter\.com|vimeo\.com|threads\.net)(?:[/?#]|$)|\.(?:mp4|mov|webm)(?:[?#]|$)/i.test(
      t,
    )
  ) {
    $('error').textContent = 'Please use a news article link or search for the event by name.';
    return;
  }
  const match =
    t.match(/(?:https?:\/\/|www\.)[^\s]+/i) || t.match(/^(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/i);
  if (!match) {
    if (t.length > 220) {
      topicSearch(headlineQuery(t) || t.slice(0, 120));
      return;
    }
    topicSearch(t);
    return;
  }
  try {
    const u = new URL(/^http/i.test(match[0]) ? match[0] : 'https://' + match[0]);
    if (u.username || u.password || u.port || !u.hostname.includes('.')) throw Error();
    u.hash = '';
    for (const key of [...u.searchParams.keys()])
      if (/^(utm_|fbclid|gclid)/i.test(key)) u.searchParams.delete(key);
    const other = t.replace(match[0], '').trim();
    if (/https?:\/\//i.test(other)) {
      const urls = [...new Set(t.match(/https?:\/\/[^\s]+/gi))].slice(0, 8);
      if (urls.length > 1) {
        const data = urls.map((x) => new URL(x));
        if (data.some((y) => !y.hostname.includes('.') || y.username || y.password || y.port))
          throw Error();
        multiStory(data.map((y) => y.href));
        return;
      }
    }
    story(u.href, other.slice(0, 150), null, $('liveAI').checked);
  } catch {
    $('error').textContent = 'Check the public link and try again.';
  }
};
$('sample').onclick = () => {
  $('links').value = demoURL;
  originalSearch = '';
  story(demoURL, 'OpenAI GPT-5 launch', null, $('liveAI').checked);
};
$('links').oninput = () => {
  $('error').textContent = '';
};
$('links').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('collect').click();
  }
};
$('method').onclick = () => {
  $('heading').textContent = 'Methodology';
  $('content').innerHTML =
    '<h3>Live research</h3><p>Two searches use your Codex quota. The first looks for original records and financial ties. The second looks for evidence that could change the conclusion. Matching a passage only confirms that the words appear on the page.</p>' +
    '<h3>Article checks</h3><p>Each check tests one question. We automatically select excerpts with phrases that signal a denial or qualification. A denial tells us someone disputes a claim. The first three Google example questions use manually reviewed records.</p>' +
    '<h3>Financial ties</h3><p>We compare names with disclosures, selected announcements and federal awards. A name match can refer to someone else. Funding alone cannot establish motive or payment for coverage. Choose a pair under Financial ties to check public indexes.</p>' +
    '<h3>Privacy</h3><p>Use public links only. Article excerpts go to Codex during deep investigation. News feeds receive search terms and selected registries receive names.</p>' +
    link(
      'Full methodology and data sources',
      'https://github.com/gracege17/read-between/blob/main/METHODOLOGY.md',
    );
  $('modal').showModal();
};

$('hot').onclick = () => {
  $('links').value =
    'https://apnews.com/article/mangione-thompson-unitedhealthcare-ceo-killing-ee1e853f43af4cd3f3f21c3b84447299';
  $('collect').click();
};

$('googleDemo').onclick = () => {
  $('links').value = googleTest;
  $('collect').click();
};
$('liveAI').onchange = () => {
  $('collect').textContent = $('liveAI').checked ? 'Investigate' : 'Check';
  $('quota').textContent = $('liveAI').checked
    ? 'Uses Codex quota. Public URL and excerpts go to AI search.'
    : 'Article and registry checks only. No AI search.';
};
if (['#ap-test', '#google-test'].includes(location.hash)) {
  $('liveAI').checked = false;
  $('liveAI').onchange();
  $(location.hash === '#ap-test' ? 'hot' : 'googleDemo').click();
}
