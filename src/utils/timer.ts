// Hoe lang duurt een dare? 1 betekent: geen timer (zelfde afspraak als in de database).
export const NO_TIMER = 1;

const WORDS: Record<string, number> = { a: 1, full: 1, next: 1, whole: 1, 'half a': 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, sixty: 60 };
const TIME = /\b(\d+|half a|a|full|next|whole|one|two|three|four|five|ten|fifteen|twenty|thirty|sixty)[\s-]*(?:full\s+|whole\s+|more\s+)?(seconds?|secs?|minutes?|mins?)\b/i;

export const dareSeconds = (text: string, stored: number | null): number => {
  const m = text.match(TIME);
  if (m) {
    const n = /^\d+$/.test(m[1]) ? Number(m[1]) : WORDS[m[1].toLowerCase()];
    return Math.max(5, Math.min(600, Math.round(n * (/^m/i.test(m[2]) ? 60 : 1))));
  }
  // Zonder tijd op de kaart bepalen de spelers zelf hoe lang het duurt
  return /timer (runs out|says stop)/i.test(text) && stored && stored > NO_TIMER ? stored : NO_TIMER;
};
