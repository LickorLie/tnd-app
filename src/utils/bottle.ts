import { Player } from '../types';

// Spin the Bottle: dezelfde kaarten, thema's en levels, maar de fles bepaalt wie en met wie.
export const BOTTLE_PATH = '/spin-the-bottle/';
export const onBottlePath = () => location.pathname.replace(/\/+$/, '') === BOTTLE_PATH.slice(0, -1);

export type GameMode = 'cards' | 'bottle';
export type BottlePhase = 'spin' | 'spinning' | 'choose' | 'card';
export type Twist = 'none' | 'both' | 'backfire' | 'group' | 'passon';

export const TWIST_TEXT: Record<Exclude<Twist, 'none'>, { title: string; text: (spinner: string, target: string) => string }> = {
  both: { title: 'Double trouble', text: (s, t) => `${s} and ${t} both answer the same question.` },
  backfire: { title: 'Backfire', text: (s) => `The bottle turns on ${s}. This card is for the one who spun.` },
  group: { title: 'Group decides', text: (_s, t) => `Who does the dare with ${t}? Everyone else picks.` },
  passon: { title: 'Pass it on', text: (_s, t) => `${t} points at someone else to take this turn.` },
};

// Nooit de draaier zelf. Wie minder vaak aan de beurt was, maakt iets meer kans.
export const pickTarget = (players: Player[], spinner: number): number => {
  const options = players.map((_, i) => i).filter(i => i !== spinner);
  const least = Math.min(...options.map(i => players[i].questionsAnswered));
  const weights = options.map(i => 1 / (1 + players[i].questionsAnswered - least));
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let k = 0; k < options.length; k++) { r -= weights[k]; if (r <= 0) return options[k]; }
  return options[options.length - 1];
};

// Ongeveer 1 op de 3 keer gebeurt er iets extra's, uit de rondes die nu kunnen.
export const pickTwist = (options: Twist[]): Twist =>
  options.length === 0 || Math.random() > 0.35 ? 'none' : options[Math.floor(Math.random() * options.length)];

// Het spel kiest: rond 40% truth, 60% dare. Loopt het uit de pas, dan stuurt het zachtjes bij.
export type Tally = { cards: number; truths: number };
const TRUTHS = 0.4;
export const pickType = (truthRun: number, tally: Tally): 'truth' | 'dare' => {
  if (truthRun >= 2) return 'dare'; // nooit meer dan twee truths achter elkaar
  const chance = TRUTHS + (TRUTHS * (tally.cards + 1) - tally.truths) * 0.08;
  return Math.random() < Math.min(0.65, Math.max(0.15, chance)) ? 'truth' : 'dare';
};
