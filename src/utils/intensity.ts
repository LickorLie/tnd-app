// Hoe spannend is een kaart binnen haar level? Hoger = later in het level. Alleen de volgorde telt, niet het getal zelf.
const STEPS: [RegExp, number][] = [
  [/compliment|eye contact|\bgaze\b|\bwink|blush|nickname|favou?rite|memory|laugh/i, 1],
  [/\bhug|\bhand\b|\bhands\b|\bhold\b|shoulder|\bhair\b|\bback\b|crush|date\b|flirt/i, 2],
  [/danc|massage|\bsway|whisper|attract|seduc|sensual|turn(s|ed)? (you|me|them|someone) on|turn-on/i, 3],
  [/kiss|cheek|fantas|\bdare\b|dream/i, 4],
  [/\bneck\b|\blips?\b|\blap\b|collarbone|\bshots?\b|jealous|hook(ed|ing|up)|tease|teasing/i, 5],
  [/cloth|shirt|\bpants\b|unbutton|unzip|make out|making out|\bbite|hickey|foreplay|\bbed\b|bedroom/i, 6],
  [/underwear|lingerie|strip|thigh|blindfold|spank|\btie\b|wrists|role-?play|\bsex\b|lap ?dance|straddle|grind/i, 7],
  [/undress|naked|nude|topless|nothing on|tongue|\blick|nibble|threesome|kink|\btoys?\b|waistband|dominat|orgasm/i, 8],
  [/\*\*\*|\boral\b|go down|going down|handjob|finger(s\)|ing\b)|masturbat|pleasure|nipple|edge\b|edging|finish|squirt|orgy|swap|switch partners/i, 9],
];

export const intensity = (text: string): number => {
  const hits = STEPS.filter(([re]) => re.test(text)).map(([, n]) => n);
  const top = hits.length ? Math.max(...hits) : 0;
  // Bij gelijke stap: meer spannende woorden en langer duren wegen iets zwaarder
  const secs = /(\d+)[\s-]*seconds?/i.exec(text), long = /minutes?/i.test(text) ? 0.3 : secs ? Math.min(0.3, Number(secs[1]) / 200) : 0;
  return top + Math.min(0.5, hits.length * 0.1) + long;
};

// Heeft deze kaart meer dan twee spelers nodig?
const GROUP_DARE = /\bgroup\b|\bplayers\b|every(one|body) |(each|another|every) (player|couple)|\bcouple\b|threesome|\btwo others\b/i;
const GROUP_TRUTH = /\bwho (here|in (this|the) (room|group))|which (player|combination)|(two|\d) players|(this|the) (exact |friend )?group\b|(someone|anyone|person) (here|in this room|at this table)|of these players|each player/i;
export const needsGroup = (text: string, type: 'truth' | 'dare'): boolean => (type === 'dare' ? GROUP_DARE : GROUP_TRUTH).test(text);
