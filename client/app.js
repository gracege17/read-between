const $ = (id) => document.getElementById(id);
const safe = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const esc = (s) => safe(String(s || '')).replaceAll('"', '&quot;');
const link = (title, url) =>
  '<a target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(title) + ' ↗</a>';
function start() {
  document.body.classList.remove('compact');
  $('report').hidden = true;
  $('links').value = $('error').textContent = '';
  stopResearch();
  selected = null;
  window.scrollTo(0, 0);
}
function showAnalysis(s) {
  $('analysis').hidden = false;
  const sections = [
    'People & groups',
    'Key claims',
    'Roles & affiliations',
    'Story outline',
    'Financial ties',
    'Counter-evidence',
  ];
  const subjects = s.subjects || [],
    notes = s.notes || {};
  const copy = [
    'Names identified in the report. Open a name to see where it appears.',
    'Statements attributed to people or organizations in the report. The excerpts have not been independently verified.',
    'Passages describing a person’s job or affiliation. Check the original wording before inferring who they represent.',
    'Selected passages from the beginning, middle and end of the available text.',
  ];
  const sets = [[], notes.claims || [], notes.affiliations || [], notes.outline || []];
  $('sections').innerHTML = [5, 4, 0, 1, 2, 3]
    .map((i) => '<button aria-pressed="false" data-tab="' + i + '">' + sections[i] + '</button>')
    .join('');
  function view(i) {
    $('sections')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.tab) === i));
    $('graph').hidden = i !== 4;
    $('reading').hidden = i === 4;
    $('analysis').classList.toggle('explore', i === 4 || i === 5);
    $('proof').hidden = i !== 4;
    $('research').hidden = i !== 4;
    $('counterProof').hidden = i !== 5;
    if (i === 5) return renderCounter(s);
    if (i === 4) return;
    const rows =
      i === 0
        ? subjects.map(
            (x) =>
              '<details><summary>' +
              esc(x.name) +
              ' <small>' +
              esc(x.type) +
              '</small></summary><blockquote>' +
              esc(x.excerpt) +
              '</blockquote></details>',
          )
        : sets[i].map(
            (v, j) =>
              '<blockquote>' +
              (i === 3 && sets[i].length === 3
                ? '<b>' + ['Opening', 'Middle', 'Closing'][j] + '</b>'
                : '') +
              esc(v) +
              '</blockquote>',
          );
    $('reading').innerHTML =
      '<h2>' +
      sections[i] +
      '</h2><p>' +
      copy[i] +
      '</p>' +
      (rows.length ? rows.join('') : '<p>No clear match in the available article text.</p>') +
      link(s.copy ? 'Read the AP wire copy' : 'Read the original', s.copy || s.url);
  }
  $('sections')
    .querySelectorAll('button')
    .forEach((b) => (b.onclick = () => view(Number(b.dataset.tab))));
  view(googleEvent(s) ? 5 : 4);
}
