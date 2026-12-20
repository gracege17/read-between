let investigation;
function stopResearch() {
  stopDeep();
  investigation?.worker?.terminate();
  investigation = null;
  $('research').hidden = true;
}
const aboutGroup = 'https://www.theguardian.com/about';
function chain(r, s) {
  const steps = [r];
  if (r.actor === 'Guardian Media Group' && home(newsHost(s.url)) === 'theguardian.com') {
    steps.push({
      actor: s.publisher,
      role: 'Publisher',
      subject: r.actor,
      url: aboutGroup,
      detail:
        'Guardian Media Group identifies itself as the publisher of The Guardian. This describes the organization, not a payment.',
      kind: 'Publisher group',
      direction: 0,
      structure: true,
    });
  }
  return steps;
}
function mapPaths(state) {
  const { s, awards } = state;
  const data = compareParties(s, googleLink(s.url) ? 'reuters.com' : home(newsHost(s.url)), awards);
  state.matches = data.matched.map((r) => chain(r, s));
  state.background = data.other;
  state.subjects = data.subjects;
}
function showProof(state, r) {
  const title = r.context
    ? 'Background only'
    : r.lead
      ? 'Unverified lead'
      : r.federal
        ? 'Federal award'
        : r.quote
          ? 'Article disclosure'
          : r.structure
            ? 'Organization'
            : 'Curated public record';
  const amount = Number.isFinite(r.amount)
    ? moneyFmt(r.amount)
    : r.structure || r.context || r.lead
      ? ''
      : 'Not disclosed in record';
  $('proof').innerHTML =
    '<div class="label">Evidence</div><h3>' +
    esc(r.kind) +
    '</h3><small>' +
    esc(title) +
    '</small><p>' +
    esc(r.detail) +
    '</p>' +
    (r.quote ? '<blockquote>' + esc(r.quote) + '</blockquote>' : '') +
    '<dl><dt>Parties</dt><dd>' +
    esc(r.subject) +
    ' · ' +
    esc(r.actor) +
    '</dd><dt>Record date</dt><dd>' +
    esc(r.when || dateText(r.date) || 'Unknown') +
    '</dd>' +
    (amount ? '<dt>Amount</dt><dd>' + esc(amount) + '</dd>' : '') +
    '</dl>' +
    link(r.lead ? 'Open LittleSis record' : 'View original evidence', r.url) +
    (r.corroboration ? '<p>' + link('Project disclosure', r.corroboration) + '</p>' : '') +
    (r.mention
      ? '<details><summary>Learn more</summary><small>From the article</small><blockquote>' +
        esc(r.mention.excerpt) +
        '</blockquote>' +
        link('Open article', state.s.url) +
        '</details>'
      : '') +
    (r.lead
      ? '<small>LittleSis · CC BY-SA 4.0. Verify identities and the cited sources.</small>'
      : '');
}
function contextPaths(s, subjects) {
  const paths = [];
  const by = (s.bylines || []).join(' & ');
  if (by)
    paths.push([
      {
        subject: by,
        actor: s.publisher,
        sourceRole: 'Byline',
        role: 'Publisher',
        kind: 'Reported for',
        context: true,
        detail:
          'The credit line identifies the reporters. It does not disclose a payment from a story subject.',
        date: s.date,
        url: s.copy || s.url,
      },
    ]);
  const includes = (name) => subjects.some((x) => x.name === name);
  if (
    includes('UnitedHealthcare') &&
    includes('Brian Thompson') &&
    includes('UnitedHealth Group') &&
    Date.parse(s.date) >= Date.parse('2021-04-07')
  ) {
    const record = {
      context: true,
      date: '2021-04-07',
      url: 'https://www.unitedhealthgroup.com/newsroom/2021/2021-04-07-brian-thompson-named-uhc-ceo.html',
    };
    paths.push([
      {
        ...record,
        subject: 'Brian Thompson',
        actor: 'UnitedHealthcare',
        kind: 'Named CEO in 2021',
        role: 'Health insurer',
        detail:
          'UnitedHealth Group announced Thompson’s appointment as CEO of UnitedHealthcare. This historical role concerns the story subjects only.',
      },
      {
        ...record,
        subject: 'UnitedHealthcare',
        actor: 'UnitedHealth Group',
        kind: 'Business unit of',
        role: 'Parent company',
        detail:
          'The group identifies UnitedHealthcare as its health benefits business. This record does not link either company to the publisher.',
      },
    ]);
  }
  return paths;
}
function renderMap(state) {
  const { leads, s } = state;
  const matches = state.focus
    ? state.matches.filter(
        ([r]) =>
          partyKey(r.mention.name) === partyKey(state.focus.name) &&
          (r.role === 'Author' ? r.actor === state.focus.peer : state.focus.peer === s.publisher),
      )
    : state.matches;
  const paths = matches.concat(leads);
  if (!paths.length) paths.push(...contextPaths(s, state.subjects));
  const edges = paths.flat();
  let active = edges.findIndex((e) => e.url + '|' + e.kind === state.active);
  if (active < 0) active = 0;
  const node = (role, name) =>
    '<div class="party"><small>' + esc(role) + '</small><strong>' + esc(name) + '</strong></div>';
  const line = (r, i) =>
    '<button class="wire" aria-label="' +
    esc(r.kind + ' · ' + r.subject + ' / ' + r.actor) +
    '" data-edge="' +
    i +
    '" aria-pressed="' +
    (active === i) +
    '"><span>' +
    esc(r.kind) +
    '</span>' +
    (r.direction ? '<i>' + (r.direction === 1 ? '↓' : '↑') + '</i>' : '') +
    '</button>';
  let k = 0;
  $('graph').innerHTML =
    '<div class="label">Relationship map</div><h2>' +
    (matches.length
      ? matches.length + ' documented ' + (matches.length === 1 ? 'link' : 'links')
      : !s.scanned
        ? 'Limited article access'
        : state.pending
          ? 'Checking records…'
          : leads.length
            ? 'Unverified leads'
            : 'No matching financial tie found') +
    '</h2>' +
    (paths.length
      ? paths[0][0].context
        ? '<small>Background only. No payment between the two groups is established.</small>'
        : '<small>Select a line to see its source.</small>'
      : '<p>Only accessible text and available records can be checked.</p>') +
    paths
      .map(
        (path, j) =>
          '<div class="route ' +
          (path[0].lead ? 'lead' : '') +
          '">' +
          (path[0].lead ? '<small>Unverified lead · LittleSis</small>' : '') +
          node(path[0].sourceRole || 'In the story', path[0].subject) +
          path.map((r) => line(r, k++) + node(r.role, r.actor)).join('') +
          '</div>',
      )
      .join('') +
    '<small class="limit">A connection alone cannot establish editorial influence.</small>';
  const buttons = $('graph').querySelectorAll('.wire');
  function choose(i) {
    state.active = edges[i].url + '|' + edges[i].kind;
    buttons.forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.edge) === i));
    showProof(state, edges[i]);
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        choose(i);
        if (matchMedia('(max-width: 820px)').matches) $('proof').scrollIntoView({ block: 'start' });
      }),
  );
  if (edges.length) choose(active);
  else
    $('proof').innerHTML =
      '<div class="label">Evidence</div><h3>' +
      esc(s.publisher) +
      '</h3><p>' +
      esc(s.bylines?.join(', ') || 'Byline unavailable') +
      '</p>' +
      link('Open original article', s.url) +
      '<p>See the records checked below. No result does not rule out private arrangements.</p>';
  const sorted = edges
    .filter((e) => dateText(e.date) && !e.sourceRole)
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  $('timeline').innerHTML = sorted.length
    ? '<summary>Timeline</summary>' +
      [...sorted, { date: s.date, kind: 'Article published', url: s.url }]
        .filter((e) => dateText(e.date))
        .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
        .map((e) => '<p>' + esc(e.when || dateText(e.date)) + ' · ' + link(e.kind, e.url) + '</p>')
        .join('')
    : '';
  $('timeline').hidden = !sorted.length;
}
function updateAwards(state, rows, status) {
  state.awards = rows;
  state.pending = false;
  mapPaths(state);
  renderMap(state);
  const area = $('otherFunds');
  area.hidden = false;
  area.innerHTML =
    '<summary>Other publisher funding (' +
    state.background.length +
    ')</summary><p>Separate from the story. These records involve other parties or postdate publication.</p>' +
    state.background
      .map(
        (r) =>
          '<div class="backgroundRow"><b>' +
          esc(r.subject) +
          ' · ' +
          esc(r.actor) +
          '</b><small>' +
          esc(
            [
              r.kind,
              r.when || dateText(r.date),
              Number.isFinite(r.amount) ? moneyFmt(r.amount) : '',
              r.later ? 'After publication' : '',
            ]
              .filter(Boolean)
              .join(' · '),
          ) +
          '</small><p>' +
          esc(r.detail) +
          '</p>' +
          link('Source', r.url) +
          '</div>',
      )
      .join('') +
    '<small>' +
    esc(status) +
    '</small>';
  $('federal').textContent = 'USAspending · ' + status;
}
const databases = {
  sis: 'LittleSis',
  sec: 'SEC EDGAR',
  nonprofit: 'ProPublica Nonprofit Explorer',
  fec: 'FEC',
  companies: 'OpenCorporates',
  courts: 'CourtListener',
};
function publicLinks(name, peer) {
  const q = encodeURIComponent(name),
    both = encodeURIComponent('"' + name + '" AND "' + peer + '"');
  return {
    sis: 'https://littlesis.org/search?q=' + q,
    sec: 'https://www.sec.gov/edgar/search/#/q=' + both,
    nonprofit: 'https://projects.propublica.org/nonprofits/search?q=' + q,
    fec: 'https://www.fec.gov/data/receipts/?contributor_name=' + q,
    companies: 'https://opencorporates.com/companies?q=' + q,
    courts: 'https://www.courtlistener.com/?q=' + both,
    icij: 'https://offshoreleaks.icij.org/search?q=' + q,
  };
}
function initMap(s, name) {
  const state = (investigation = { s, awards: [], leads: [], pending: name.length >= 4, run: 0 });
  mapPaths(state);
  const options = (names) => names.map((n) => '<option>' + esc(n) + '</option>').join('');
  $('research').innerHTML =
    '<div class="picker"><b>Check public records</b><label>In this story<select id="person">' +
    options(
      [...state.subjects]
        .sort((a, b) => Number(b.type === 'Organization') - Number(a.type === 'Organization'))
        .map((x) => x.name),
    ) +
    '</select></label><label>Compare with<select id="counterparty">' +
    options([s.publisher, ...(s.bylines || [])]) +
    '</select></label><button class="soft" id="retry">Check again</button></div><small id="progress" aria-live="polite"></small><details id="sources"><summary>Learn more</summary><p>Search hits are leads, not proof of payment. Company, tax and campaign searches use the story name. SEC, court and LittleSis searches use both names. The map also checks the other article names against selected disclosures and publisher awards.</p><p id="federal">USAspending · Checking up to 12 grants and 12 contracts…</p><div id="hits"></div><div id="offshore"></div></details><details id="timeline"></details>';
  if (!state.pending) updateAwards(state, [], 'No reliable recipient name.');
  else renderMap(state);
  $('retry').onclick =
    $('person').onchange =
    $('counterparty').onchange =
      () => runChecks(state, true);
  runChecks(state);
  return state;
}
function leadPaths(state, paths, name, peer) {
  const results = [];
  for (const path of paths) {
    if (path.some((e) => Date.parse(e.date) > Date.parse(state.s.date))) continue;
    results.push(
      path.map((e, i) => ({
        ...e,
        lead: true,
        subject: i ? path[0].label : name,
        actor: i === path.length - 1 ? peer : e.label,
        role:
          i < path.length - 1
            ? 'Shared connection'
            : peer === state.s.publisher
              ? 'Publisher'
              : 'Author',
      })),
    );
  }
  return results;
}
function itemList(items, s) {
  return items
    .map(
      (x) =>
        '<p>' +
        link(x.title, x.url) +
        ' <small>' +
        esc(
          [
            dateText(x.date),
            Number.isFinite(x.amount) ? moneyFmt(x.amount) : '',
            Date.parse(x.date) > Date.parse(s.date) ? 'After publication' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        ) +
        '</small></p>',
    )
    .join('');
}
function runChecks(state, focus = false) {
  const name = $('person').value,
    peer = $('counterparty').value,
    n = ++state.run;
  state.worker?.terminate();
  state.focus = focus ? { name, peer } : null;
  state.active = null;
  state.leads = [];
  renderMap(state);
  if (!name) {
    $('progress').textContent = 'No story subjects identified.';
    $('person').disabled = $('retry').disabled = true;
    return;
  }
  const links = publicLinks(name, peer);
  const keys = Object.keys(databases);
  let done = 0,
    manual = 0,
    errors = 0;
  $('hits').innerHTML = keys
    .map(
      (k) =>
        '<details><summary>' +
        databases[k] +
        ' · <span id="status-' +
        k +
        '">Checking…</span></summary><div id="list-' +
        k +
        '"></div>' +
        link('Search directly', links[k]) +
        '</details>',
    )
    .join('');
  const progress = () => {
    $('progress').textContent =
      done < keys.length
        ? 'Checking indexes for ' + name + '…'
        : done -
          manual -
          errors +
          ' indexes checked · ' +
          manual +
          ' manual · ' +
          errors +
          ' unavailable · ' +
          state.leads.length +
          ' additional LittleSis paths';
  };
  progress();
  const current = () => investigation === state && n === state.run;
  for (const source of keys) {
    requestNews('records', name, { source, peer })
      .then((result) => {
        if (!current()) return;
        const items = result.items || [];
        if (result.manual) manual++;
        $('status-' + source).textContent = result.manual
          ? 'Manual search'
          : items.length
            ? items.length + ' records'
            : 'No results returned';
        $('list-' + source).innerHTML =
          '<p>' +
          esc(
            result.manual
              ? 'A server API token is required. Use the public search below.'
              : result.note,
          ) +
          '</p>' +
          itemList(items, state.s);
        if (source === 'sis') {
          state.leads = leadPaths(state, result.paths, name, peer);
          $('list-sis').innerHTML +=
            result.paths
              .flat()
              .map((e) => '<p>' + link(e.detail || e.kind, e.url) + '</p>')
              .join('') +
            link('LittleSis · CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/');
          renderMap(state);
        }
      })
      .catch(() => {
        if (current()) {
          errors++;
          $('status-' + source).textContent = 'Unavailable';
        }
      })
      .finally(() => {
        if (current()) {
          done++;
          progress();
        }
      });
  }
  $('offshore').innerHTML =
    '<h3>ICIJ Offshore Leaks</h3><p>Optional browser scan of about 73 MB. Exact name matches only. A listing does not imply wrongdoing.</p><button class="soft" id="scan">Scan archive</button> ' +
    link('ICIJ search', links.icij) +
    ' · ' +
    link('Data & license', 'https://offshoreleaks.icij.org/pages/database') +
    '<div id="archiveResults"></div>';
  $('scan').onclick = () => {
    const output = $('archiveResults');
    $('scan').disabled = true;
    output.textContent = 'Loading the public archive…';
    const worker = (state.worker = new Worker('/archive.js'));
    const finish = (html) => {
      worker.terminate();
      if (current()) {
        $('scan').disabled = false;
        output.innerHTML = html;
      }
    };
    worker.onerror = () => finish('Scan unavailable. Use ICIJ search.');
    worker.onmessage = ({ data }) => {
      if (data.progress) output.textContent = 'Checking ' + data.progress + '…';
      else
        finish(
          data.error
            ? 'Scan unavailable. Use ICIJ search.'
            : itemList(data.items, state.s) || 'No exact name matches in the scanned files.',
        );
    };
    worker.postMessage([name, peer]);
  };
}
