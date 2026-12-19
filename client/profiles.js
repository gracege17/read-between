// Public disclosures. Keep historic contracts dated and distinguish support from control.
const profiles = [
  {
    domains: ['theguardian.com'],
    name: 'The Guardian',
    purpose:
      'The Guardian describes its mission as holding power to account and amplifying less heard voices.',
    ties: 'The Scott Trust is the sole shareholder of Guardian Media Group. Its endowment invests to support the journalism.',
    refs: [['Ownership disclosure', 'https://www.theguardian.com/about']],
  },
  {
    domains: ['apnews.com', 'ap.org'],
    name: 'Associated Press',
    purpose: 'AP describes its mission as informing people fairly and accurately.',
    ties: 'Nonprofit cooperative. AP lists philanthropic supporters and collaborators including the Gates Foundation. The list alone does not specify terms or a particular story.',
    refs: [
      [
        'AP structure',
        'https://www.ap.org/the-definitive-source/behind-the-news/what-is-ap-ceo-explains-in-op-ed/',
      ],
      ['Supporters and collaborators', 'https://www.ap.org/about/supporting-ap/'],
    ],
  },
  {
    domains: ['reuters.com'],
    name: 'Reuters',
    purpose: 'No mission included in this record.',
    ties: 'Historical contract · Thomson Reuters reported a 30-year news supply agreement with Refinitiv from October 2018 at a minimum of US$325 million annually. Check later filings for changes.',
    refs: [
      [
        '2018 annual report · p. 157',
        'https://ir.thomsonreuters.com/static-files/b32e0ad2-b992-46da-890d-2a28f21b6aec#page=157',
      ],
    ],
  },
];
function profile(host) {
  return profiles.find((p) => p.domains.some((d) => host === d || host.endsWith('.' + d)));
}
