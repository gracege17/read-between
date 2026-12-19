// Only direct matches are drawn. The rest stay in the publisher background.
const records = [
  {
    domains: ['apnews.com', 'ap.org'],
    subject: 'Walton Family Foundation',
    actor: 'Associated Press',
    date: '2021-04-13',
    kind: 'Reporting grant',
    direction: 1,
    detail:
      'AP announced a two-year grant for three US water reporting positions. The announcement does not establish a fee for this article.',
    url: 'https://www.ap.org/media-center/press-releases/2021/ap-to-cover-us-water-issues-with-walton-family-foundation-grant/',
  },
  {
    domains: ['apnews.com', 'ap.org'],
    subject: 'OpenAI',
    actor: 'Associated Press',
    date: '2023-07-13',
    kind: 'Archive license',
    direction: 0,
    detail:
      'AP granted access to part of its text archive and described access to OpenAI technology. Financial terms were not specified.',
    url: 'https://www.ap.org/media-center/press-releases/2023/ap-open-ai-agree-to-share-select-news-content-and-technology-in-new-collaboration/',
  },
  {
    domains: ['apnews.com', 'ap.org'],
    subject: 'Google',
    actor: 'Associated Press',
    date: '2025-01-15',
    kind: 'Content agreement',
    direction: 0,
    detail:
      'AP announced a news feed agreement for Gemini. The record does not establish payment for this report.',
    url: 'https://www.ap.org/media-center/ap-in-the-news/2025/google-signs-deal-with-ap-to-deliver-up-to-date-news-through-its-gemini-ai-chatbot/',
  },
  {
    domains: ['theguardian.com'],
    subject: 'Gates Foundation',
    alias: ['Bill and Melinda Gates Foundation', 'Bill & Melinda Gates Foundation'],
    actor: 'theguardian.org',
    indirect: true,
    date: '2023-08-01',
    when: 'August 2023',
    kind: 'Series grant',
    amount: 4300000,
    direction: 1,
    detail:
      'The grant committed funds for 44 months to the US nonprofit theguardian.org for the Guardian’s Global Development series. This is an indirect project connection, not a payment to the author. The Guardian says it retains editorial control.',
    url: 'https://www.gatesfoundation.org/about/committed-grants/2023/08/inv-055778',
    corroboration: 'https://www.theguardian.com/global-development/2010/sep/14/about-this-site',
  },
  {
    domains: ['theguardian.com'],
    subject: 'OpenAI',
    actor: 'Guardian Media Group',
    indirect: true,
    date: '2025-02-14',
    kind: 'Content agreement',
    direction: 0,
    detail:
      'The publisher’s group announced a partnership with OpenAI. This record does not specify a fee for the story.',
    url: 'https://www.theguardian.com/gnm-press-office/2025/feb/14/guardian-media-group-announces-strategic-partnership-with-openai',
  },
  {
    domains: ['washingtonpost.com'],
    subject: 'Jeff Bezos',
    actor: 'The Washington Post',
    date: '2013-10-01',
    kind: 'Acquisition',
    amount: 250000000,
    direction: 0,
    detail:
      'Bezos acquired the newspaper and other assets through Nash Holdings. The amount was the price of the transaction, not a payment for coverage. Amazon was not the buyer.',
    url: 'https://www.washingtonpost.com/business/economy/washington-post-closes-sale-to-amazon-founder-jeff-bezos/2013/10/01/fca3b16a-2acf-11e3-97a3-ff2758228523_story.html',
  },
  {
    domains: ['reuters.com'],
    subject: 'Refinitiv',
    actor: 'Reuters News',
    date: '2018-10-01',
    kind: 'News supply',
    direction: 1,
    detail:
      'The 2018 annual report describes a 30-year agreement with a minimum of US$325 million per year. Later terms may have changed.',
    url: 'https://ir.thomsonreuters.com/static-files/b32e0ad2-b992-46da-890d-2a28f21b6aec#page=157',
  },
];
function partyKey(x) {
  return String(x || '')
    .toLowerCase()
    .replace(/^the /, '')
    .replace(/[^a-z0-9]/g, '');
}
function compareParties(s, host, awards = []) {
  const subjects = [...(s.subjects || [])];
  const matched = [],
    other = [];
  const subjectFor = (r) => {
    const accepted = [r.subject, ...(r.alias || [])];
    const named = subjects.find((x) => accepted.some((v) => partyKey(v) === partyKey(x.name)));
    if (named) return named;
    const literal = accepted.find(
      (x) =>
        x &&
        x.length > 3 &&
        (
          ' ' +
          String(s.title || '')
            .toLowerCase()
            .replace(/[^\p{L}\d]+/gu, ' ') +
          ' '
        ).includes(' ' + x.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ') + ' '),
    );
    if (literal) {
      const h = { name: literal, where: 'Headline', excerpt: s.title };
      subjects.push(h);
      return h;
    }
  };
  for (const r of [...records.filter((x) => x.domains.includes(host)), ...awards]) {
    const subject = subjectFor(r);
    const later = Date.parse(r.date) > Date.parse(s.date);
    if (!subject || later) {
      other.push({ ...r, later });
      continue;
    }
    matched.push({
      ...r,
      mention: subject,
      role: r.indirect ? 'Project / group' : r.federal ? 'Recipient name' : 'Publisher',
    });
  }
  for (const e of s.statements || []) {
    const mention = subjects.find((x) => x.name === e.subject);
    if (
      !mention ||
      matched.some((r) => partyKey(r.actor) === partyKey(e.actor) && r.mention === mention)
    )
      continue;
    matched.push({
      ...e,
      mention,
      date: s.date,
      kind: e.kind === 'Equity interest' ? 'Equity interest' : 'Financial disclosure',
      direction: e.kind === 'Equity interest' ? 0 : e.kind.endsWith(e.actor) ? 1 : -1,
      url: s.url,
      detail: 'This is a statement on the article page. It has not been independently verified.',
    });
  }
  return { subjects, matched, other };
}
if (typeof module !== 'undefined') module.exports = { compareParties };
