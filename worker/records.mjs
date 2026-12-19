// Only fixed upstream hosts are queried. A search hit is not a verified tie.
const enc = encodeURIComponent;
const normParty = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/^the /, '')
    .replace(/[^a-z0-9]/g, '');
const official = (s, domain) => {
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' && (u.hostname === domain || u.hostname.endsWith('.' + domain)))
      return u.href;
  } catch {}
};
async function jsonSource(url, headers = {}) {
  const res = await fetch(url, { redirect: 'error', headers, signal: AbortSignal.timeout(8400) });
  if (!res.ok) throw Error('Upstream unavailable');
  return res.json();
}
const sis = 'https://littlesis.org/api/';
async function sisNode(name) {
  const { data } = await jsonSource(sis + 'entities/search?q=' + enc(name));
  const exact = data.filter(({ attributes: a }) =>
    [a.name, ...(a.aliases || [])].some((n) => normParty(n) === normParty(name)),
  );
  if (exact.length !== 1) return { name, ambiguous: exact.length > 1, edges: [] };
  const n = exact[0],
    page = await jsonSource(sis + 'entities/' + Number(n.id) + '/relationships');
  const edges = [];
  for (const e of page.data) {
    const a = e.attributes;
    const kind = {
      1: 'Position',
      5: 'Contribution',
      6: 'Business tie',
      10: 'Ownership',
      11: 'Group link',
    }[a.category_id];
    if (!kind || ![a.entity1_id, a.entity2_id].includes(n.id) || !Number.isInteger(e.id)) continue;
    const peer = a.entity1_id === n.id ? a.entity2_id : a.entity1_id;
    const label = decodeURIComponent((e.related || '').split('/').pop())
      .replace(/^\d+-/, '')
      .replaceAll('_', ' ');
    const clean = (v) => (v && !v.includes('-00') ? v : '');
    edges.push({
      peer,
      label,
      kind,
      detail: a.description?.trim(),
      date: clean(a.start_date),
      end: clean(a.end_date),
      url: 'https://littlesis.org/relationships/' + e.id,
    });
  }
  return {
    name: n.attributes.name,
    id: n.id,
    url: 'https://littlesis.org/entities/' + n.id,
    edges,
  };
}
export function networkPaths(a, b) {
  const paths = [];
  if (!a.id || !b.id || a.id === b.id) return paths;
  const money = (e) => ['Contribution', 'Business tie', 'Ownership'].includes(e.kind);
  for (const edge of a.edges) {
    if (edge.peer === b.id && money(edge)) paths.push([edge]);
  }
  for (const edge of a.edges) {
    const other = b.edges.find((x) => x.peer === edge.peer && (money(x) || money(edge)));
    if (
      !other ||
      !edge.label ||
      !edge.peer ||
      (edge.end && other.date && edge.end < other.date) ||
      (other.end && edge.date && other.end < edge.date)
    )
      continue;
    paths.push([edge, other]);
  }
  return paths.slice(0, 5);
}
export async function lookup(source, name, peer, env = {}) {
  const q = enc(name);
  if (source === 'sis') {
    const [a, b] = await Promise.all([sisNode(name), sisNode(peer)]);
    const paths = networkPaths(a, b);
    return {
      paths,
      items: [a, b].filter((n) => n.id).map((n) => ({ title: n.name, url: n.url })),
      note: [a, b].some((n) => !n.id)
        ? 'Could not uniquely match both names.'
        : 'First page of links for each name. Shared connections do not imply a transaction.',
    };
  }
  if (source === 'sec') {
    const pair = enc([name, peer].map((n) => '"' + n.replaceAll('"', '') + '"').join(' '));
    const r = await jsonSource('https://efts.sec.gov/LATEST/search-index?q=' + pair);
    const items = [];
    for (const h of r.hits.hits) {
      const a = h._source,
        file = h._id.split(':')[1],
        id = Number(a.ciks?.[0]);
      if (!id || !/^\d{10}-\d\d-\d{6}$/.test(a.adsh) || !file || !/^[\w.-]+$/.test(file)) continue;
      items.push({
        title: a.form + ' · ' + a.display_names[0].split('  (')[0],
        date: a.file_date,
        url:
          'https://www.sec.gov/Archives/edgar/data/' +
          id +
          '/' +
          a.adsh.replaceAll('-', '') +
          '/' +
          file,
      });
      if (items.length === 5) break;
    }
    return {
      items,
      note: 'EDGAR full-text results for both names. A mention does not establish a financial tie.',
    };
  }
  if (source === 'nonprofit') {
    const base = 'https://projects.propublica.org/nonprofits/';
    const r = await jsonSource(base + 'api/v2/search.json?q=' + q);
    const items = r.organizations
      .filter((o) => normParty(o.name).includes(normParty(name)))
      .slice(0, 3)
      .map((o) => ({
        title: o.name + ' · EIN ' + o.strein,
        url: base + 'organizations/' + o.ein,
        id: o.ein,
      }));
    if (items.length) {
      const org = await jsonSource(base + 'api/v2/organizations/' + items[0].id + '.json');
      const filing = org.filings_with_data?.find((f) =>
        official(f.pdf_url, 'projects.propublica.org'),
      );
      if (filing)
        items.unshift({
          title: org.organization.name + ' · IRS filing ' + filing.tax_prd_yr,
          url: filing.pdf_url,
        });
    }
    return { items, note: 'Candidate nonprofit names and first available return. Verify the EIN.' };
  }
  if (source === 'fec') {
    const cycle = 2 * Math.ceil(new Date().getUTCFullYear() / 2);
    const r = await jsonSource(
      'https://api.open.fec.gov/v1/schedules/schedule_a/?api_key=' +
        enc(env.FEC_API_KEY || 'DEMO_KEY') +
        '&contributor_name=' +
        q +
        '&per_page=10&two_year_transaction_period=' +
        cycle,
    );
    const items = r.results
      .filter((x) => /^\d+$/.test(x.image_number) && x.committee?.name)
      .map((x) => ({
        title: x.contributor_name + ' → ' + x.committee.name,
        from: x.contributor_name,
        to: x.committee.name,
        date: x.contribution_receipt_date?.slice(0, 10),
        amount: x.contribution_receipt_amount,
        url: 'https://docquery.fec.gov/cgi-bin/fecimg/?' + x.image_number,
      }))
      .slice(0, 5);
    return {
      items,
      note:
        'Schedule A name search · ' +
        cycle +
        ' cycle. Check the original receipt and amendments. Similar names and employee donations do not identify a company payment.',
    };
  }
  if (source === 'companies') {
    if (!env.OPENCORPORATES_TOKEN) return { manual: true };
    const r = await jsonSource('https://api.opencorporates.com/v0.4/companies/search?q=' + q, {
      'X-API-TOKEN': env.OPENCORPORATES_TOKEN,
    });
    return {
      items: r.results.companies
        .slice(0, 4)
        .map(({ company: c }) => ({
          title: c.name + ' · ' + c.jurisdiction_code,
          url: official(c.opencorporates_url, 'opencorporates.com'),
        }))
        .filter((x) => x.url),
      note: 'Verify registration numbers with the local registry.',
    };
  }
  if (source === 'courts') {
    if (!env.COURTLISTENER_TOKEN) return { manual: true };
    const r = await jsonSource(
      'https://www.courtlistener.com/api/rest/v4/search/?type=o&q=' +
        enc('"' + name + '" AND "' + peer + '"'),
      { Authorization: 'Token ' + env.COURTLISTENER_TOKEN },
    );
    return {
      items: r.results
        .slice(0, 4)
        .map((c) => ({
          title: c.caseName,
          date: c.dateFiled,
          url: official(
            new URL(c.absolute_url, 'https://www.courtlistener.com/').href,
            'courtlistener.com',
          ),
        }))
        .filter((x) => x.url),
      note: 'Opinion search. A mention does not indicate wrongdoing.',
    };
  }
  throw Error('Unknown source');
}
