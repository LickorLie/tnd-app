// Kleine affiliate-tip onder een kaart als de opdracht een product noemt.
// Alleen tonen in landen waar de partner levert en we een actief programma hebben.

const AWIN_AFF = '2094875';
const EASYTOYS_NL = '19132';

type CardDeal = { match: RegExp; label: string; path: string };

const RULES: CardDeal[] = [
  { match: /blindfold|tie (up|him|her|them)|handcuff/i, label: 'No blindfold at hand?', path: '/bondage' },
  { match: /lingerie|underwear/i, label: 'Need something sexy to wear?', path: '/lingerie' },
  { match: /\btoys?\b|vibrat/i, label: 'No toy at hand?', path: '/koppel-toys' },
  { match: /massage|\boil\b/i, label: 'Need massage oil?', path: '/erotische-massage-olie' },
];

export type CardDealLink = { label: string; url: string; partner: string; path: string };

export function cardDealFor(text: string, country: string | null | undefined): CardDealLink | null {
  if (country !== 'NL') return null;
  const rule = RULES.find(r => r.match.test(text));
  if (!rule) return null;
  const target = encodeURIComponent('https://www.easytoys.nl' + rule.path);
  return {
    label: rule.label,
    url: `https://www.awin1.com/cread.php?awinmid=${EASYTOYS_NL}&awinaffid=${AWIN_AFF}&ued=${target}`,
    partner: 'Easytoys',
    path: rule.path,
  };
}
