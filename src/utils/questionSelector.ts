import { Question, Player, GameLevel, GameTheme } from '../types';
import { calculateQuestionDistribution, getValidInteractionPartners, matchesGender } from './interactionRules';
import { questions } from '../data/questions';
import { isXmasActive } from './xmas';

type QuestionType = 'truth' | 'dare';

// Order in which to look for questions when the current level has none.
const LEVEL_ORDER = ['Sweet', 'Hot', 'Sexy', 'Spicy', 'WetnWild'];

const levelKey = (level: GameLevel): string => (level === 'Wet & Wild' ? 'WetnWild' : level);

// Seizoensgebonden kaarten (bv. 'xmas') alleen tonen zolang die periode actief is.
const inSeason = (q: Question): boolean => !q.seasonalTag || (q.seasonalTag === 'xmas' && isXmasActive());

const getPool = (theme: GameTheme, level: string, type: QuestionType): Question[] => {
  const byTheme = (questions as unknown as Record<string, Record<string, Record<string, Question[]>>> | undefined)?.[theme];
  return (byTheme?.[level]?.[type] ?? []).filter(inSeason);
};

// Returns the current level's questions, or the closest level that has questions
// (first going down, then up), so the game never ends up with an empty card.
const getPoolWithFallback = (theme: GameTheme, gameLevel: GameLevel, type: QuestionType): Question[] => {
  const current = levelKey(gameLevel);
  const start = Math.max(0, LEVEL_ORDER.indexOf(current));
  const order = [
    current,
    ...LEVEL_ORDER.slice(0, start).reverse(),
    ...LEVEL_ORDER.slice(start + 1),
  ];
  for (const level of order) {
    const pool = getPool(theme, level, type);
    if (pool.length > 0) return pool;
  }
  return [];
};

// Cards already shown this session; reset when a pool runs out or a game stops.
const seen = new Set<string>();
export const resetSeenQuestions = () => seen.clear();
export const getSeenQuestions = () => Array.from(seen);
export const setSeenQuestions = (list: string[]) => { seen.clear(); list.forEach(t => seen.add(t)); };

// `backup`: is de eerste keus op, neem dan eerst daaruit een nieuwe kaart voordat er iets herhaald wordt.
const pickRandom = (list: Question[], backup: Question[] = []): Question | null => {
  const unseen = (l: Question[]) => l.filter(q => !seen.has(q.text));
  let fresh = unseen(list);
  if (fresh.length === 0) fresh = unseen(backup);
  if (fresh.length === 0) {
    const all = list.length ? list : backup;
    if (all.length === 0) return null;
    const last = Array.from(seen).pop();
    all.forEach(q => seen.delete(q.text));
    // Nooit twee keer achter elkaar dezelfde kaart, tenzij er maar één is
    fresh = all.length > 1 ? all.filter(q => q.text !== last) : all;
  }
  const q = fresh[Math.floor(Math.random() * fresh.length)];
  seen.add(q.text);
  return q;
};

export const selectQuestion = (
  currentPlayer: Player,
  allPlayers: Player[],
  gameTheme: GameTheme,
  gameLevel: GameLevel,
  type: QuestionType
): Question | null => {
  // Alleen kaarten die bij het geslacht van deze speler passen
  const questionPool = getPoolWithFallback(gameTheme, gameLevel, type)
    .filter(q => matchesGender(currentPlayer, q.forPlayer));
  const soloQuestions = questionPool.filter(q => !q.requiresPartner);

  if (type === 'truth') {
    // For truths, only select solo questions
    return pickRandom(soloQuestions);
  }

  // For dares, consider the distribution and valid partners
  const questionType = calculateQuestionDistribution(currentPlayer, allPlayers);
  // Alleen partnerkaarten waarvoor een geschikte partner (juist geslacht + orientatie) aanwezig is
  const partnerQuestions = questionPool.filter(q =>
    q.requiresPartner && getValidInteractionPartners(currentPlayer, allPlayers, q.forPartner).length > 0
  );

  return questionType === 'solo'
    ? pickRandom(soloQuestions, partnerQuestions)
    : pickRandom(partnerQuestions, soloQuestions);
};

// Is er voor deze speler nog een kaart van dit type die nog niet voorbijkwam?
const hasFresh = (player: Player, all: Player[], theme: GameTheme, level: GameLevel, type: QuestionType): boolean =>
  getPoolWithFallback(theme, level, type).some(q =>
    !seen.has(q.text) && matchesGender(player, q.forPlayer) &&
    (!q.requiresPartner || (type === 'dare' && getValidInteractionPartners(player, all, q.forPartner).length > 0))
  );

// Kiest een kaart van het gevraagde type; is dat type op, dan liever een nieuwe van het andere type dan een herhaling.
export const selectCard = (
  player: Player, all: Player[], theme: GameTheme, level: GameLevel, wanted: QuestionType
): { type: QuestionType; question: Question } | null => {
  const flip: QuestionType = wanted === 'truth' ? 'dare' : 'truth';
  const order = !hasFresh(player, all, theme, level, wanted) && hasFresh(player, all, theme, level, flip) ? [flip, wanted] : [wanted, flip];
  for (const type of order) {
    const question = selectQuestion(player, all, theme, level, type);
    if (question) return { type, question };
  }
  return null;
};

const partnerDares = (player: Player, partner: Player, theme: GameTheme, level: GameLevel) =>
  getPoolWithFallback(theme, level, 'dare').filter(q =>
    q.requiresPartner && matchesGender(player, q.forPlayer) && getValidInteractionPartners(player, [partner], q.forPartner).length > 0);
export const hasPartnerDare = (player: Player, partner: Player, theme: GameTheme, level: GameLevel) =>
  partnerDares(player, partner, theme, level).some(q => !seen.has(q.text));

// Spin the Bottle: het liefst met degene die draaide. Kan of is dat op, dan met een andere speler die wel past.
// `together`: de groep koos deze twee, dus dan ook echt een dare voor twee.
export const selectBottleCard = (
  performer: Player, partner: Player, all: Player[], theme: GameTheme, level: GameLevel, wanted: QuestionType, together = false
) => {
  if (together && hasPartnerDare(performer, partner, theme, level)) {
    const question = pickRandom(partnerDares(performer, partner, theme, level));
    if (question) return { type: 'dare' as QuestionType, question };
  }
  const pair = [performer, partner];
  const fits = getValidInteractionPartners(performer, pair).length > 0 && hasFresh(performer, pair, theme, level, wanted);
  return selectCard(performer, fits ? pair : all, theme, level, wanted);
};
