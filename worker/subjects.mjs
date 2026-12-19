import nlp from '../vendor/nlp.cjs';
const orgNames = [
  'UnitedHealthcare',
  'UnitedHealth Group',
  'OpenAI',
  'Google',
  'Microsoft',
  'Amazon',
  'Meta Platforms',
  'Meta',
  'Alphabet',
  'DeepSeek',
  'SpaceX',
  'Netflix',
  'Tesla',
  'Apple Inc',
  'Apple',
  'Nvidia',
  'Alphabet Inc',
  'Anthropic',
  'ExxonMobil',
  'Pfizer',
  'Boeing',
  'TikTok',
  'ByteDance',
  'The Walt Disney Company',
  'Refinitiv',
  'Walton Family Foundation',
  'Gates Foundation',
  'Bill and Melinda Gates Foundation',
  'U.S. Agency for Global Media',
  'National Endowment for the Arts',
  'National Science Foundation',
  'Department of State',
  'Department of Defense',
  'Department of Education',
  'Department of Energy',
  'Department of Justice',
  'NASA',
  'Federal Trade Commission',
  'Federal Communications Commission',
];
const labelKey = (x) =>
  String(x || '')
    .toLowerCase()
    .replace(/^the /, '')
    .replace(/[^a-z0-9]/g, '');
const pattern = (x) => x.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
const has = (s, name) =>
  new RegExp('(?:^|[^\\p{L}\\d])' + pattern(name) + '(?=$|[^\\p{L}\\d])', 'iu').test(s);
const financial =
  /\b(paid|pays|payments?|funded|funding|grant|sponsor(?:ed|s|ship)?|received|invested|consulting fees|owns? shares|holds? shares|owns? stock|holds? stock|financial interest|compensation|compensated|donated|donation|contributed money|awarded)\b/i;
const boiler =
  /^(?:sign up|subscribe|follow us|copyright|related stories|share this|all rights reserved|advertisement|read more|more from|newsletter|recommended|skip to|by |reporting by|edited by|photograph:)/i;
function candidates(lines, entities, excluded) {
  const names = new Map();
  const add = (x, type) => {
    let name = String(x || '')
      .replace(/^(?:The |Dr\. |Mr\. |Ms\. )/, '')
      .replace(/(?:['’]s)?[.,:;!?]*$/, '')
      .trim();
    if (type === 'Person')
      name = name.replace(
        /^(Judge|Justice|Attorney|Executive|President|Senator|Governor|CEO) /,
        '',
      );
    if (
      /^[\w]+['’]?s [A-Z][a-z]+ [A-Z][a-z]+$/.test(name) &&
      orgNames.some((n) => name.startsWith(n))
    )
      return;
    if (
      /^AI (systems?|development|companies|firms|models?|agents?|technology|safety|tools?|industry|research|giants?)$/i.test(
        name,
      )
    )
      return;
    if (
      type === 'Organization' &&
      /['’]s /.test(name) &&
      orgNames.some((n) => name.endsWith(' ' + n))
    )
      return;
    if (
      /\b(Manager|Program|Executive Director|Spokesperson|Media Relations|Communications|Contact|Press Officer|CEO|CFO)\b/.test(
        name,
      )
    )
      return;
    if (
      !name ||
      name.length > 85 ||
      name.length < 3 ||
      !/[a-zA-Z]/.test(name) ||
      excluded.has(labelKey(name)) ||
      /^(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|United States|United Kingdom|New York|Washington|New York City|Los Angeles|Read More|Associated Press News|White House|The Guardian|News|Getty Images|Global Development|US|Global Media|U\.S\. Agency|Staff Writer|More News|Press Release)$/i.test(
        name,
      )
    )
      return;
    if (
      type === 'Person' &&
      (!name.includes(' ') ||
        /\b(?:News|Group|Foundation|Inc|Corp|Company|Bank|Agency|Press|Institute)\b/.test(name))
    )
      return;
    if (!names.has(labelKey(name))) names.set(labelKey(name), { name, type });
  };
  for (const e of entities)
    if (e && ['Organization', 'Corporation', 'Person'].includes(e['@type']))
      add(e.name, e['@type'] === 'Person' ? 'Person' : 'Organization');
  const body = lines.join('\n');
  if (body.includes('Jeff Bezos')) add('Jeff Bezos', 'Person');
  for (const org of orgNames) if (body.includes(org)) add(org, 'Organization');
  try {
    const doc = nlp(body.slice(0, 12500));
    for (const x of doc.organizations().out('array')) add(x, 'Organization');
    for (const x of doc.people().out('array')) add(x, 'Person');
  } catch {}
  for (const m of body.matchAll(
    /\b[A-Z][\w&-]*(?: [A-Z][\w&-]*){0,4} (?:Foundation|Corporation|Corp|Ltd|Inc|LLC|Group|Partners|Bank|Technologies|Enterprises|University|Company|PLC)\b/g,
  ))
    add(m[0], 'Organization');
  for (const m of body.matchAll(
    /\b([A-Z][a-z]+(?:[-'][A-Z][a-z]+)? [A-Z][a-z]+)(?= (?:said|says|spoke|announced|argued|paid|invested|donated|met|told|denied|was appointed|founded)\b)/g,
  ))
    add(m[1], 'Person');
  const found = [];
  for (const e of [...names.values()].slice(0, 120)) {
    const hits = lines.filter((l) => has(l, e.name));
    if (!hits.length) continue;
    const inHeadline = has(lines[0], e.name);
    const independent =
      inHeadline ||
      hits.some((l) =>
        l.split(/(?<=[.!?])\s+/).some((part) => has(part, e.name) && !financial.test(part)),
      );
    if (!independent) continue;
    const line = inHeadline ? lines[0] : hits.find((l) => !financial.test(l)) || hits[0],
      at = line.toLowerCase().indexOf(e.name.toLowerCase());
    found.push({
      ...e,
      where: inHeadline ? 'Headline' : 'Article',
      excerpt: line.slice(Math.max(0, at - 45), Math.max(0, at) + e.name.length + 64),
      rank: (inHeadline ? 100 : 0) + hits.length,
    });
  }
  return found
    .filter(
      (e) =>
        !(
          e.name === 'Gates Foundation' &&
          found.some((f) => f.name === 'Bill and Melinda Gates Foundation')
        ),
    )
    .filter(
      (e) =>
        !found.some(
          (f) =>
            f.name.length > e.name.length &&
            has(f.name, e.name) &&
            (!orgNames.includes(e.name) || orgNames.includes(f.name)) &&
            (e.type === 'Person' || f.rank >= e.rank),
        ),
    )
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 24);
}
export function inspectParties({
  title,
  description,
  publisher,
  author,
  authors = [],
  entities = [],
  paragraphs = [],
}) {
  const bylines = (authors.length ? authors : author.split(/, | and /))
    .map((x) => x.replace(/^By /i, '').trim())
    .filter(
      (x) =>
        x.includes(' ') &&
        !/staff|editorial|press office|desk|reporter|correspondent|associated press|reuters|news team/i.test(
          x,
        ) &&
        x.length < 70,
    );
  const lines = [
    ...new Set([title, description, ...paragraphs.filter((p) => !boiler.test(p))].filter(Boolean)),
  ].slice(0, 160);
  const end = lines.findIndex(
    (x, i) =>
      i > 1 &&
      /^(?:For (media |press )?(?:inquiries|questions)|About (?:the )?(?:Associated Press|AP|Walton Family Foundation)|Media contacts?|Press contacts?)\b/i.test(
        x,
      ),
  );
  if (end > 0) lines.splice(end);
  const excluded = new Set([publisher, author, ...bylines].map(labelKey));
  const subjects = candidates(lines, entities, excluded);
  const statements = [];
  const actors = [
    ...bylines.map((name) => ({ name, role: 'Author' })),
    ...(publisher.length >= 3 ? [{ name: publisher, role: 'Publisher' }] : []),
  ];
  const received =
    '(?:received|accepted|receives) (?:an? |[\\d$,.]+ (?:in )?)?(?:consulting fees|fees|compensation|funding|a grant|grant|payment|payments|money|sponsorship|donations|honoraria) from|(?:is |was |has been )?(?:funded|paid|sponsored|compensated) by';
  const paid =
    '(?:paid|pays|funded|sponsored|compensated|donated to|made payments to)(?: (?:US)?[$£€][\\d,.]+(?: (?:million|billion))?(?: to)?)?';
  const stock = '(?:owns|holds|held) (?:[\\d,.]+%? )?(?:stock|shares|a stake|an equity stake) in';
  for (const line of lines.filter((l) => financial.test(l)).slice(0, 45)) {
    for (const sentence of line.split(/(?<=[!?;])\s+|(?<=[a-z])\.\s+(?=[A-Z])/)) {
      if (
        sentence.length > 550 ||
        /\b(not|never|denied|denies|no|false|incorrect|misleading|alleged|allegedly|claim(?:ed|s)?|rumou?rs?|if|whether|might|may|could|would|reportedly|without|untrue|disputed|accused|unlikely|hypothetical|didn.t|hasn.t)\b|\?/i.test(
          sentence,
        )
      )
        continue;
      for (const e of subjects) {
        if (!has(sentence, e.name)) continue;
        for (const a of actors) {
          if (!has(sentence, a.name)) continue;
          const A = pattern(a.name),
            B = pattern(e.name);
          const test = (left, verb, right) =>
            new RegExp(
              '(?:^|[^a-z0-9])' +
                left +
                '\\s+(?:' +
                verb +
                ')\\s+(?:the )?' +
                right +
                '(?=$|[.,;:!]|\\s+(?:for|in|to|on|under|as|during|between|from|last|since|through|after|before|this|and)\\b)',
              'i',
            ).test(sentence);
          const kind =
            test(B, paid, A) || test(A, received, B)
              ? 'Support or payment to ' + a.name
              : test(A, paid, B) || test(B, received, A)
                ? 'Support or payment to ' + e.name
                : test(A, stock, B) || test(B, stock, A)
                  ? 'Equity interest'
                  : '';
          if (
            kind &&
            !statements.some((x) => x.actor === a.name && x.subject === e.name && x.kind === kind)
          )
            statements.push({
              actor: a.name,
              role: a.role,
              subject: e.name,
              kind,
              quote: sentence,
            });
        }
      }
    }
  }
  return { subjects, statements: statements.slice(0, 10), bylines };
}

// Extract short, attributed source passages. Never infer a role from proximity alone.
export function readingNotes(paragraphs, subjects) {
  const sentences = paragraphs
    .filter((x) => !boiler.test(x))
    .flatMap((p) => p.split(/(?<=[a-z”’!?]\.)\s+(?=[A-Z“])|(?<=[!?])\s+(?=[A-Z“])/))
    .filter((s) => s.length >= 36 && s.length < 650);
  const role =
    /\b(?:chief executive|CEO|founder|co-founder|director|spokesperson|president|vice-president|minister|chair(?:man|woman)?|professor|secretary|head of|partner at|analyst at|representative|employee of|lawyer for)\b/i;
  const excerpt = (s, at) => {
    const before = s.slice(0, at).trim().split(/\s+/).slice(-6).join(' ');
    const t = s
      .slice(at)
      .trim()
      .split(/\s+/)
      .slice(0, 24 - (before ? before.split(' ').length : 0))
      .join(' ');
    return (
      (at > before.length + 1 ? '…' : '') +
      (before ? before + ' ' : '') +
      t +
      (at + t.length < s.length ? '…' : '')
    );
  };
  const affiliations = [],
    claims = [],
    qualifiers = [];
  for (const line of sentences) {
    const named = subjects.filter((e) => has(line, e.name));
    const caution = line.search(
      /\b(?:did not admit|neither admits? nor denies?|den(?:y|ies|ied)|disputes?|disagrees?|could not (?:be )?(?:confirm|verif)\w*|no evidence|remains unclear|has not been verified|declined to comment)\b/i,
    );
    if (caution >= 0 && qualifiers.length < 4) {
      const passage = excerpt(line, caution);
      if (!qualifiers.includes(passage)) qualifiers.push(passage);
    }
    const says = line.search(
      /\b(?:says?|said|claimed|claims|argued|alleged|warned|announced|reported|according to|denied|estimates?|stated|told|wrote|expects?)\b/i,
    );
    if (says >= 0 && claims.length < 4 && named.length)
      claims.push(excerpt(line, Math.max(0, Math.min(says, line.indexOf(named[0].name)))));
    if (role.test(line) && named.some((e) => e.type === 'Person') && affiliations.length < 4) {
      const person = named.find((e) => e.type === 'Person');
      if (Math.abs(line.search(role) - line.indexOf(person.name)) < 95)
        affiliations.push(excerpt(line, Math.max(0, line.indexOf(person.name))));
    }
  }
  const outline = [];
  for (const ratio of [0, 0.5, 0.85]) {
    const line = sentences[Math.floor(sentences.length * ratio)];
    if (line && !outline.includes(excerpt(line, 0))) outline.push(excerpt(line, 0));
  }
  return {
    qualifiers,
    claims: [...new Set(claims)],
    affiliations: [...new Set(affiliations)],
    outline,
  };
}
