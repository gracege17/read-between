// Adapted from jonasfroeller/us-media-map (CC BY 4.0), Wikidata snapshot, 2026-04-24.
// https://github.com/jonasfroeller/us-media-map/blob/main/DATA_LICENSE.md
const mediaMap = {
  'cnn.com': {
    name: 'CNN',
    owner: 'Warner Bros. Discovery',
    id: 'Q48340',
    parent: 'Q107074885',
  },
  'news.yahoo.com': {
    name: 'Yahoo! News',
    owner: 'Yahoo',
    id: 'Q3044717',
    parent: 'Q37093',
  },
  'abcnews.go.com': {
    name: 'ABC News',
    owner: 'Disney Entertainment',
    id: 'Q287171',
    parent: 'Q116873491',
  },
  'cbsnews.com': {
    name: 'CBS News',
    owner: 'Paramount Global',
    id: 'Q18643692',
    parent: 'Q76846862',
  },
  'nytimes.com': {
    name: 'New York Times',
    owner: 'The New York Times Company',
    id: 'Q9684',
    parent: 'Q2529982',
  },
  'usatoday.com': {
    name: 'USA Today',
    owner: 'USA Today Co.',
    id: 'Q39681',
    parent: 'Q1345971',
  },
  'washingtonpost.com': {
    name: 'Washington Post',
    owner: 'Jeff Bezos',
    id: 'Q166032',
    parent: 'Q312556',
  },
  'msn.com': {
    name: 'MSN News',
    owner: 'Microsoft',
    id: 'Q192845',
    parent: 'Q2283',
  },
  'wsj.com': {
    name: 'Wall Street Journal',
    owner: 'News Corp',
    id: 'Q164746',
    parent: 'Q14289857',
  },
  'nypost.com': {
    name: 'The New York Post',
    owner: 'News Corp',
    id: 'Q211374',
    parent: 'Q14289857',
  },
  'newsmax.com': {
    name: 'Newsmax',
    owner: 'Newsmax Media',
    id: 'Q27037115',
    parent: 'Q11991273',
  },
};
function mapped(host) {
  return Object.entries(mediaMap).find(([d]) => host === d || host.endsWith('.' + d))?.[1];
}
