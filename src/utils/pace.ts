import { GameLevel } from '../types';

// Tempo van beide spellen: wanneer het level omhoog gaat en wanneer er een bonusronde (met advertentie) komt.
const ORDER: GameLevel[] = ['Sweet', 'Hot', 'Sexy', 'Spicy', 'Wet & Wild'];
const MIN = 60_000;
export const PACE = {
  turnsPerPlayer: 3, bigGroup: 6, bigGroupTurns: 2, minCards: 10, maxLevelMs: 20 * MIN, minCardsOnTime: 5, // level omhoog
  bonusMs: 12 * MIN, bonusCards: 6, // bonusronde tussendoor, gerekend vanaf de vorige advertentie
  heatCards: 5, // pas daarna mag de groep stemmen
};

export type Pace = { played: number; levelCards: number; levelAt: number; adCards: number; adAt: number };
export const freshPace = (now = Date.now()): Pace => ({ played: 0, levelCards: 0, levelAt: now, adCards: 0, adAt: now });

export const nextLevel = (level: GameLevel): GameLevel | null => ORDER[ORDER.indexOf(level) + 1] ?? null;
// Zoveel kaarten duurt een level; bij een grote groep minder beurten per speler
const cardsNeeded = (players: number) => Math.max(PACE.minCards, players * (players >= PACE.bigGroup ? PACE.bigGroupTurns : PACE.turnsPerPlayer));
// Het laatste level duurt hooguit even lang als de andere; daarna is het spel klaar
export const isOver = (p: Pace, level: GameLevel, now = Date.now()): boolean =>
  !nextLevel(level) && now - p.levelAt >= PACE.maxLevelMs && p.played - p.levelCards >= PACE.minCardsOnTime;
// Hoe ver zijn we in dit level (0 = net begonnen, 1 = einde)? Het laatste level loopt op tijd en bouwt twee keer zo rustig op.
export const levelProgress = (p: Pace, level: GameLevel, players: number): number =>
  Math.min(1, (p.played - p.levelCards) / ((cardsNeeded(players) - 1) * (nextLevel(level) ? 1 : 2)));
export const votesNeeded = (players: number) => Math.floor(players / 2) + 1;
export const canHeat = (p: Pace, level: GameLevel) => !!nextLevel(level) && p.played - p.levelCards >= PACE.heatCards;

export const nextStep = (p: Pace, level: GameLevel, players: number, now = Date.now()): 'level' | 'bonus' | null => {
  const cards = p.played - p.levelCards, ms = now - p.levelAt;
  const needed = cardsNeeded(players);
  const last = !nextLevel(level);
  if (!last && (cards >= needed || (ms >= PACE.maxLevelMs && cards >= PACE.minCardsOnTime))) return 'level';
  // Komt het volgende level er bijna aan, dan geen losse bonusronde vlak ervoor
  const soon = !last && (cards >= needed * 0.75 || ms >= PACE.maxLevelMs * 0.8);
  return !soon && now - p.adAt >= PACE.bonusMs && p.played - p.adCards >= PACE.bonusCards ? 'bonus' : null;
};
