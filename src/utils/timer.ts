// Hoe lang duurt een dare? 1 betekent: geen timer (zelfde afspraak als in de database).
export const NO_TIMER = 1;
const DEFAULT = 30; // staat in de database bij vrijwel elke kaart, ook waar geen tijd bij hoort

const WORDS: Record<string, number> = { a: 1, full: 1, next: 1, whole: 1, 'half a': 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, sixty: 60 };
const TIME = /\b(\d+|half a|a|full|next|whole|one|two|three|four|five|ten|fifteen|twenty|thirty|sixty)[\s-]*(?:full\s+|whole\s+|more\s+)?(seconds?|secs?|minutes?|mins?)\b/i;

// Dingen die je een tijdje doet, tegenover iets dat in één keer gebeurt (fluisteren, aanwijzen, ruilen)
const LASTING = /\b(massage|dance(?!-style|-off)|grind|explore|pleasure|tease|stroke|caress|lick|suck|finger|fingering|handjob|blowjob|oral|go down|ride|straddle|lap|cuddle|make out|making out|trail|rub|touch|eye contact|spoon|plank|squats?|stare|full control|nibble|toy|vibrator|hands? (?:roam|wander)|kiss(?:es|ing)|circles|sway|striptease)\b/i;
const MOMENT = /^(whisper|tell|say|describe|confess|pick|trade|point|swap|send|text|ask|share|show|name|reveal|admit|compliment|sing|give .{0,25}\b(nickname|compliment|high five)|let the group|let \S+ (pick|choose|decide|name|ask|tell)|place|do your best impression|play|sit)\b/i;

export const dareSeconds = (text: string, stored: number | null): number => {
  const m = text.match(TIME);
  if (m) {
    const n = /^\d+$/.test(m[1]) ? Number(m[1]) : WORDS[m[1].toLowerCase()];
    return Math.max(5, Math.min(600, Math.round(n * (/^m/i.test(m[2]) ? 60 : 1))));
  }
  if (/until (you|they|\S+) (say|tell|stop)/i.test(text) && !/timer/i.test(text)) return NO_TIMER; // de spelers bepalen zelf het einde
  if (/timer (runs out|says stop)/i.test(text)) return stored && stored > 1 ? stored : DEFAULT;
  if (stored === NO_TIMER) return NO_TIMER;
  // Geen tijd in de tekst: alleen een timer als je het ook echt een tijdje doet
  const lasts = LASTING.test(text) && !MOMENT.test(text) && !/rest of|until your next turn|for (one|the) round|piggyback|across the room/i.test(text);
  return lasts ? stored || DEFAULT : NO_TIMER;
};
