import { GameLevel } from '../types';

// Bonus-ronde: een korte, fysieke dare die een speler bij een partner uitvoert
// terwijl de level-up advertentie op de achtergrond loopt. Geen dare voor 'Sweet':
// dat is het startlevel, er wordt nooit naar Sweet "op" geleveld.
// [partner] wordt vervangen door de gekozen partner, of weggelaten bij een solo-variant.
export const BONUS_DARES: Partial<Record<GameLevel, string[]>> = {
  Hot: [
    'Fluister iets verleidelijks in het oor van [partner], zolang de advertentie duurt.',
    'Geef [partner] een korte nekmassage, zolang de advertentie duurt.',
    'Streel zacht over de arm van [partner], zolang de advertentie duurt.',
  ],
  Sexy: [
    'Masseer de schouders van [partner], zolang de advertentie duurt.',
    'Geef [partner] kusjes in de nek, zolang de advertentie duurt.',
    'Trek [partner] dicht tegen je aan en fluister wat je met ze wilt doen, zolang de advertentie duurt.',
  ],
  Spicy: [
    'Verleid [partner] met kusjes op de dijen, zolang de advertentie duurt.',
    'Geef [partner] een sensuele massage, zolang de advertentie duurt.',
    'Doe een verleidelijke dans voor [partner], zolang de advertentie duurt.',
  ],
  'Wet & Wild': [
    'Verleid [partner] zoals jij wilt, zolang de advertentie duurt 😈',
    'Geef [partner] een orale aanzet, zolang de advertentie duurt 😈',
    'Doe met [partner] wat bij jullie past, zolang de advertentie duurt 😈',
  ],
};

export const SOLO_BONUS_DARE = 'Doe een verleidelijke dans voor de groep, zolang de advertentie duurt.';

export const pickBonusDare = (level: GameLevel): string | null => {
  const pool = BONUS_DARES[level];
  if (!pool || pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
};
