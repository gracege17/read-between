// The live investigation has its own state, separate from hand-reviewed examples.
let deepSession;
function stopDeep() {
  if (deepSession) deepSession.controller.abort();
  deepSession = null;
}
function deepPanel(s) {
  const panel = $('liveReport');
  panel.innerHTML =
    '<div class="label">AI investigation</div><h2>Follow the evidence</h2><p>Trace the story to earlier records, then search for evidence that could change the conclusion.</p><button id="runDeep" class="soft">Investigate this story</button><p><small>Uses two Codex web research passes and your account quota. Sends the public URL and extracted excerpts to the model.</small></p>';
  $('liveProof').innerHTML =
    '<h3>Sources</h3><p>Select a finding to see its citation, limits and source check.</p>';
  $('runDeep').onclick = () => beginDeep(s);
}
const checkLabels = {
  matched: 'Passage matched',
  pdf: 'PDF · check manually',
  unmatched: 'Passage unconfirmed',
  unavailable: 'Source unavailable',
};
function proofHtml(f) {
  const labels = {
    matched: 'Passage found in retrieved text',
    pdf: 'PDF reached · verify the passage manually',
    unmatched: 'Page reached · passage not matched',
    unavailable: 'Could not check the source page',
  };
  const rel =
    f.from && f.to && f.relationship
      ? '<div class="deepPath"><b>' +
        esc(f.from) +
        '</b><small>↓ ' +
        esc(f.relationship) +
        '</small><b>' +
        esc(f.to) +
        '</b></div>'
      : '';
  return (
    '<div class="label">Source evidence</div><h3>' +
    esc(f.source) +
    '</h3>' +
    link(new URL(f.url).hostname, f.url) +
    rel +
    '<p class="verify ' +
    f.check +
    '">' +
    labels[f.check] +
    '</p>' +
    (f.passage ? '<blockquote>' + esc(f.passage) + '</blockquote>' : '') +
    '<h4>What this cannot establish</h4><p>' +
    esc(f.limit || 'Verify the record and its context before drawing a conclusion.') +
    '</p><small>Text matching only checks whether the words appear on a page. It cannot validate the interpretation.</small>'
  );
}
function addPass(session, event) {
  const { result, key } = event;
  session.reports++;
  const review = key === 'review';
  const part = document.createElement('section');
  part.className = 'livePass';
  part.innerHTML =
    '<div class="label">' +
    (review ? '02 · Counter-evidence' : '01 · Origins & interests') +
    '</div>' +
    (!result.findings.some((x) => x.check === 'matched')
      ? '<p class="warning">No excerpts could be matched automatically. Treat these as leads and inspect each source.</p>'
      : '') +
    (result.conclusion ? '<p class="finding">' + esc(result.conclusion) + '</p>' : '') +
    (review && result.newSources
      ? '<small>' + result.newSources + ' additional source URLs in this review</small>'
      : '') +
    (review && !result.newSources
      ? '<p class="warning">This pass found no additional source URLs.</p>'
      : '') +
    '<div class="findingList"></div>' +
    (result.questions.length
      ? '<details><summary>What remains unknown</summary><ul>' +
        result.questions.map((t) => '<li>' + esc(t) + '</li>').join('') +
        '</ul></details>'
      : '');
  for (const item of result.findings) {
    const button = document.createElement('button');
    button.className = 'counterRow';
    button.setAttribute('aria-pressed', 'false');
    button.innerHTML =
      '<small>' +
      esc(
        [item.category, dateText(item.date), new URL(item.url).hostname, checkLabels[item.check]]
          .filter(Boolean)
          .join(' · '),
      ) +
      '</small>' +
      esc(item.headline) +
      '<span>→</span><div class="claim">' +
      esc(item.claim) +
      '</div>';
    button.onclick = () => {
      $('liveReport')
        .querySelectorAll('.counterRow')
        .forEach((b) => b.setAttribute('aria-pressed', String(button === b)));
      $('liveReport').querySelector('.inlineProof')?.remove();
      const inline = document.createElement('div');
      inline.className = 'inlineProof';
      inline.innerHTML = $('liveProof').innerHTML = proofHtml(item);
      button.after(inline);
    };
    part.querySelector('.findingList').append(button);
    session.sources.add(item.url.split('#')[0]);
  }
  $('passes').append(part);
  if (!review) part.querySelector('button')?.click();
  $('reviewJump').hidden = !review;
  $('reviewJump').onclick = () => {
    part.querySelector('button')?.click();
    part.scrollIntoView({ block: 'start' });
  };
}
async function beginDeep(s) {
  stopDeep();
  const session = (deepSession = {
    controller: new AbortController(),
    reports: 0,
    sources: new Set(),
  });
  const panel = $('liveReport');
  panel.innerHTML =
    '<div class="label">AI investigation · Live web</div><div class="liveTop"><h2>Follow the evidence</h2><button id="stopDeep">Stop</button></div><div class="track"><i></i><i></i><i></i><i></i></div><p id="deepStatus" role="status">Starting research…</p><button id="reviewJump" hidden>See counter-evidence ↓</button><details id="trace"><summary>Learn more · Research activity</summary><p>Two separate rounds of web research. The second tests the first report. Findings are AI interpretations, including any links shown between parties.</p><ol id="queries"></ol></details><div id="passes"></div>';
  $('liveProof').innerHTML =
    '<div class="label">Source evidence</div><h3>Waiting for records</h3><p>Results appear after each pass. You can explore the article while the search runs.</p>';
  const status = $('deepStatus'),
    control = $('stopDeep');
  control.onclick = () => session.controller.abort();
  let done = false,
    step = 0,
    searches = 0;
  const activity = document.createElement('small');
  status.after(activity);
  const start = Date.now();
  const clock = setInterval(() => {
    const elapsed = Math.floor((Date.now() - start) / 1000);
    activity.textContent = elapsed + 's elapsed · ' + searches + ' web actions · Up to 6 minutes';
  }, 1000);
  function receive(e) {
    if (deepSession !== session || session.controller.signal.aborted) return;
    if (e.type === 'search' || e.type === 'stage') {
      if (e.type === 'search') searches++;
      const line = document.createElement('li');
      line.textContent = e.text;
      $('queries').append(line);
      if (e.type === 'stage') {
        step = e.key === 'read' ? 1 : e.key === 'trace' ? 2 : e.key === 'review' ? 3 : step;
        status.textContent = e.text + '…';
      }
    }
    if (e.type === 'article' && e.title && s.failed && !s.via) {
      $('articleView').querySelector('h1').textContent = e.title;
      $('articleView').querySelector('.label').textContent =
        (e.publisher || s.publisher) + ' · Live article';
      $('articleView').querySelector('.warning').textContent =
        'Additional text found for AI research. Article-only checks have limited coverage.';
      if (e.summary) $('articleView').querySelector('.summary p').textContent = e.summary;
    }
    if (e.type === 'article' && e.limited)
      status.insertAdjacentHTML(
        'afterend',
        '<small>Limited access. Searching by public URL.</small>',
      );
    if (e.type === 'report') addPass(session, e);
    if (e.type === 'error') throw new Error(e.text);
    if (e.type === 'done') {
      done = true;
      step = 4;
      status.textContent =
        'Two passes complete · ' +
        session.sources.size +
        ' source URLs. Check the original records.';
    }
    panel.querySelectorAll('.track i').forEach((v, i) => v.classList.toggle('lit', i < step));
  }
  try {
    const response = await fetch('/api/investigate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Reader': 'investigate' },
      body: JSON.stringify({ url: s.url }),
      signal: session.controller.signal,
    });
    if (!response.ok)
      throw Error(
        response.status === 409
          ? 'Another investigation is running. Retry after it stops.'
          : response.status === 400
            ? 'Use a public news URL with no credentials.'
            : 'Start the local Node server to run AI research.',
      );
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = '';
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      const lines = (pending + part.value).split('\n');
      pending = lines.pop();
      for (const line of lines) if (line) receive(JSON.parse(line));
    }
    if (!done) throw Error('The connection ended before both passes finished.');
  } catch (error) {
    if (deepSession !== session) return;
    status.className = 'warning';
    status.textContent =
      (session.reports ? 'Partial report. ' : '') +
      (session.controller.signal.aborted ? 'Research stopped.' : error.message);
    if (!session.reports)
      $('liveProof').innerHTML =
        '<h3>No AI report</h3><p>Article checks are still available. For live research, install the Codex CLI, sign in and start the local reader.</p>' +
        link('Codex setup', 'https://developers.openai.com/codex/cli/');
  } finally {
    clearInterval(clock);
    activity.remove();
    if (deepSession === session) {
      control.textContent = done ? 'Run again' : 'Retry';
      control.onclick = () => beginDeep(s);
    }
  }
}
