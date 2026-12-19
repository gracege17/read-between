// Evidence is scoped to a specific inference. Editorial records are separate
// from text extracted at runtime. Never infer a payment from a donor list.
const googleTest =
  'https://finance.yahoo.com/technology/ai/articles/exclusive-google-pay-1-billion-154453529.html?guccounter=1';
function googleLink(url) {
  const u = new URL(url);
  return (
    ['finance.yahoo.com', 'sg.finance.yahoo.com', 'uk.finance.yahoo.com'].includes(u.hostname) &&
    /^\/(?:technology\/ai\/articles|news)\/exclusive-google-pay-1-billion-154453529\.html\/?$/.test(
      u.pathname,
    )
  );
}
function googleEvent(s) {
  const t = s.title || '';
  return (
    googleLink(s.url) ||
    (/\bGoogle\b/i.test(t) &&
      /\bFTC\b/i.test(t) &&
      /\b(?:AI|Gemini)\b/i.test(t) &&
      /\b(?:school|schools|children|kids)\b/i.test(t) &&
      /\b1\s*(?:billion|bn|b)\b/i.test(t) &&
      /^2026-12/.test(s.date || ''))
  );
}
function prepareReport(s) {
  if (!googleLink(s.url)) return s;
  if (!s.scanned) {
    return {
      url: s.url,
      title: 'Google agrees to $1 billion FTC settlement over children’s privacy',
      date: '2026-12-16',
      publisher: 'Reuters',
      author: 'Jody Godoy',
      bylines: ['Jody Godoy'],
      via: 'Yahoo Finance · Saved summary',
      saved: true,
      scanned: 0,
      description:
        'The agreement includes a search option without AI features for schools and families. The FTC alleged failures to obtain parental consent.',
      subjects: [
        {
          name: 'Google',
          type: 'Organization',
          where: 'Saved summary',
          excerpt: 'The settlement concerns Google and its search and Gemini services.',
        },
      ],
    };
  }
  return {
    ...s,
    publisher: 'Reuters',
    via: 'Published on Yahoo Finance',
    author: (s.author || '').replace(/^By /i, ''),
  };
}
function evidenceCard(title, detail, source, url, limit, tag = 'Context') {
  return { title, detail, source, url, limit, tag };
}
function googleChecks(s) {
  const request = evidenceCard(
    'EPIC and Fairplay requested an investigation',
    'On May 21, 2025, a coalition asked the FTC to investigate Gemini’s rollout to children under 13.',
    'Coalition letter · May 2025',
    'https://fairplayforkids.org/wp-content/uploads/2025/05/Letter-to-FTC-re-Google-Gemini_EPIC-and-Fairplay_5.21.25.pdf',
    'A request is separate from the FTC’s decision to bring a case.',
  );
  const youtube = evidenceCard(
    'A similar complaint predates the fundraiser',
    'In 2018, EPIC and Fairplay’s predecessor joined a complaint about Google’s collection of children’s data on YouTube.',
    'YouTube complaint · 2018',
    'https://democraticmedia.org/assets/resources/youtube_complaint_combined_final_4-5-18_1515.pdf#page=2',
    'This shows an earlier policy position. It cannot rule out later influence.',
    'Against',
  );
  const openai = evidenceCard(
    'EPIC also challenged OpenAI',
    'In October 2024, EPIC asked the FTC to investigate custom GPTs and third-party integrations. It sought audits and restrictions on data use.',
    'OpenAI complaint · pp. 30–32',
    'https://epic.org/wp-content/uploads/2024/10/EPIC-FTC-OpenAI-complaint.pdf#page=30',
    'The complaint concerns different practices. OpenAI also competes with Proton, so this alone cannot establish independence.',
    'Against',
  );
  const amazon = evidenceCard(
    'Both groups challenged Amazon',
    'In 2019, EPIC and Fairplay’s predecessor asked the FTC to investigate how Alexa handled children’s information.',
    'Amazon complaint · 2019',
    'https://fairplayforkids.org/alexa-what-are-you-doing-with-kids-data/',
    'This is a close comparison on children’s privacy, though the product was a voice assistant.',
    'Against',
  );
  const questions = [
    {
      q: 'Did Proton drive the complaint against Google?',
      answer:
        'The funding link is documented. The records reviewed do not show that Proton directed this complaint.',
      gap: 'The amount and date of any separate 2025 gift are unknown. No instruction, grant condition or correspondence tying funding to this complaint was found in these records.',
      cards: [
        youtube,
        amazon,
        evidenceCard(
          'Proton named EPIC as a beneficiary',
          'Proton added $100,000 to $684,670 from raffle sales in December 2022. Ten organizations were named.',
          'Proton fundraiser · Dec 2022',
          'https://proton.me/blog/2022-lifetime-fundraiser-results',
          'The $784,670 total is for all beneficiaries. EPIC’s share and payment date are not stated.',
          'Funding',
        ),
        evidenceCard(
          'EPIC described broad uses for the gift',
          'EPIC listed privacy, AI accountability and surveillance oversight among the intended uses of the fundraiser proceeds.',
          'EPIC statement · Jan 2023',
          'https://epic.org/epic-will-expand-work-on-privacy-and-tech-oversight-in-2023/',
          'This statement does not name Google or Gemini.',
          'Funding',
        ),
        request,
        evidenceCard(
          'Lumo launched after the request',
          'Proton announced its AI assistant on July 23, 2025, 63 days after the coalition’s letter.',
          'Proton launch · July 2025',
          'https://proton.me/blog/lumo-ai',
          'A public launch date does not establish when development or planning began.',
          'Timing',
        ),
        evidenceCard(
          'Proton appears in EPIC’s 2025 report',
          'EPIC lists Proton among major donors and donor-advised funds.',
          'EPIC annual report · p. 21',
          'https://epic.org/wp-content/uploads/2026/10/v2-2025-annual-report-1.pdf#page=21',
          'An annual listing cannot establish whether a new payment preceded the complaint.',
          'Funding',
        ),
      ],
    },
    {
      q: 'Did EPIC single out Google?',
      answer:
        'EPIC also asked regulators to act against other companies. These records contradict the claim that it targeted only Google.',
      gap: 'The cases involve different conduct. To test equal treatment, compare age groups, default settings, consent rules and remedies.',
      cards: [
        openai,
        amazon,
        evidenceCard(
          'The coalition also challenged Meta',
          'In October 2025, EPIC and Fairplay joined a request to halt Meta’s proposed use of chatbot conversations for ad targeting.',
          'Joint letter · Oct 2025',
          'https://epic.org/press-release-advocates-urge-ftc-to-halt-metas-plan-to-use-ai-chatbot-data-for-ads/',
          'This was an advocacy letter after the Google complaint, not a finding by the FTC.',
          'Against',
        ),
        request,
      ],
    },
    {
      q: 'Did the settlement amount to an admission?',
      answer: 'The proposed order separates payment from admission of the allegations.',
      gap: 'The settlement language does not decide the truth of each allegation.',
      cards: [
        evidenceCard(
          'The order limits what Google admits',
          'Section 3 of the findings says the defendant neither admits nor denies the allegations except as specified in the order.',
          'Stipulated order · p. 2',
          'https://www.ftc.gov/system/files/ftc_gov/pdf/2423011-Alphabet-StipulatedOrder.pdf#page=2',
          'The order separately addresses facts needed for jurisdiction.',
          'Against',
        ),
        evidenceCard(
          'The $1 billion is a civil penalty',
          'The stipulated order directs payment to the US Treasury.',
          'Stipulated order · p. 21',
          'https://www.ftc.gov/system/files/ftc_gov/pdf/2423011-Alphabet-StipulatedOrder.pdf#page=21',
          'The order does not allocate the penalty to EPIC or Fairplay.',
          'Context',
        ),
      ],
    },
  ];
  return questions;
}
function articleChecks(s) {
  const checks = [],
    url = s.copy || s.url;
  const excerpts = s.notes?.qualifiers || [];
  if (excerpts.length)
    checks.push({
      q: 'What qualifies the claims in this story?',
      answer: 'These passages flag denials, disputes or limits stated in the report.',
      gap: 'A denial is evidence of a disagreement. It does not establish which account is correct.',
      cards: excerpts.map((x) =>
        evidenceCard(
          'Read the qualification',
          x,
          'Article text',
          url,
          'Check the speaker and surrounding paragraphs in the original.',
          'Excerpt',
        ),
      ),
    });
  const { matched, other } = compareParties(
    s,
    googleLink(s.url) ? 'reuters.com' : home(newsHost(s.url)),
  );
  const cards = matched.map((r) =>
    evidenceCard(
      r.kind + ' · ' + r.subject,
      r.detail,
      r.quote ? 'Article disclosure' : 'Public record',
      r.url,
      'The record alone does not show that anyone paid for this specific story or directed its coverage.',
      r.indirect ? 'Indirect' : 'Scope',
    ),
  );
  for (const r of other.filter(
    (x) =>
      x.later &&
      x.date &&
      x.subject &&
      s.subjects?.some((y) => partyKey(y.name) === partyKey(x.subject)),
  )) {
    cards.push(
      evidenceCard(
        'This record postdates publication',
        r.subject + ' · ' + r.kind + ' · ' + dateText(r.date),
        'Later record',
        r.url,
        'The date cannot establish an arrangement before publication. Earlier agreements would need separate evidence.',
        'Timing',
      ),
    );
  }
  if (cards.length)
    checks.push({
      q: 'Does the relationship explain this coverage?',
      answer: 'Check who the record names, its date and what it actually covers.',
      gap: 'Further evidence would be needed to connect a financial arrangement to editorial decisions.',
      cards,
    });
  return checks;
}
function renderCounter(s) {
  const curated = googleEvent(s);
  const list = [...(curated ? googleChecks(s) : []), ...articleChecks(s)];
  const box = $('reading'),
    side = $('counterProof');
  box.innerHTML =
    '<div class="label">Counter-evidence</div><h2>Test an assumption</h2><small>' +
    (curated
      ? 'The first three questions use manually reviewed sources beyond this report.'
      : 'Checks based on accessible text and indexed disclosures.') +
    '</small>';
  if (!list.length) {
    box.innerHTML +=
      '<p>No applicable counter-evidence was found in the available material. This does not confirm the story’s claims.</p>';
    side.innerHTML =
      '<h3>What to check next</h3><p>Look for a response from the subject, earlier records or an independent account of the same event.</p>' +
      link('Read the source', s.copy || s.url) +
      '<p><button id="goCompare">Compare coverage ↓</button></p>';
    $('goCompare').onclick = () => $('coverage').scrollIntoView();
    return;
  }
  box.innerHTML +=
    '<div id="questions">' +
    list
      .map((e, i) => '<button aria-pressed="false" data-q="' + i + '">' + esc(e.q) + '</button>')
      .join('') +
    '</div><section id="answer"></section>';
  function select(i) {
    const check = list[i];
    box
      .querySelectorAll('[data-q]')
      .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.q) === i));
    $('answer').innerHTML =
      '<p class="finding">' +
      esc(check.answer) +
      '</p><div class="label">What the records show</div>' +
      check.cards
        .map(
          (c, j) =>
            '<button class="counterRow" data-card="' +
            j +
            '" aria-pressed="false"><small>' +
            esc(c.tag) +
            ' · ' +
            esc(c.source) +
            '</small>' +
            esc(c.title) +
            ' <span>→</span></button>',
        )
        .join('') +
      '<details><summary>Learn more</summary><p>Each check addresses the question selected above. A different conclusion may require different evidence. Excerpts are selected automatically from phrases that signal a denial or qualification. Funding records alone do not establish motive.</p></details>';
    function proof(j) {
      const c = check.cards[j];
      box
        .querySelectorAll('[data-card]')
        .forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.card) === j));
      side.innerHTML =
        '<div class="label">Evidence · ' +
        (j + 1) +
        ' / ' +
        check.cards.length +
        '</div><h3>' +
        esc(c.title) +
        '</h3><p>' +
        esc(c.detail) +
        '</p>' +
        link(c.source, c.url) +
        '<h4>What this cannot tell us</h4><p>' +
        esc(c.limit) +
        '</p><h4>Still open</h4><p>' +
        esc(check.gap) +
        '</p>';
      box.querySelector('.inlineProof')?.remove();
      const inline = document.createElement('div');
      inline.className = 'inlineProof';
      inline.innerHTML = side.innerHTML;
      box.querySelector('[data-card][aria-pressed="true"]').after(inline);
    }
    box
      .querySelectorAll('[data-card]')
      .forEach((b) => (b.onclick = () => proof(Number(b.dataset.card))));
    proof(0);
  }
  box.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => select(Number(b.dataset.q))));
  select(0);
}
