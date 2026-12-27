// Lopend spel bewaren (localStorage, niet sessionStorage) zodat zowel een per ongeluk
// ververste pagina als een redirect naar Stripe (ad-free checkout) en terug de voortgang
// niet kost — sessionStorage is per tab/origin en overleeft zo'n externe redirect niet
// betrouwbaar. Vervalt na 3 uur zonder activiteit.
import { Pace } from './pace';
import { withInto } from './interactionRules';
import { BottlePhase, GameMode, Tally, Twist } from './bottle';
import { GameLevel, GameTheme, Player, Question } from '../types';

const KEY = 'game_session_v1';
const MAX_IDLE_MS = 3 * 60 * 60 * 1000;

export type GroupAsk = 'no' | 'open' | 'done'; // samen een vraag bedenken, één keer per spel

export type GameSnapshot = {
  players: Player[];
  currentPlayerIndex: number;
  gameLevel: GameLevel;
  gameTheme: GameTheme;
  gameStartTime: number | null;
  isGameActive: boolean;
  gameType: 'truth' | 'dare' | null;
  currentQuestion: Question | null;
  showThemeSelection: boolean;
  seen: string[];
  mode?: GameMode;
  pace?: Pace;
  heat?: boolean;
  tally?: Tally;
  phase?: BottlePhase;
  spinner?: number;
  target?: number | null;
  other?: number | null;
  twist?: Twist;
  groupAsk?: GroupAsk;
  savedAt: number;
};

export const loadGame = (): GameSnapshot | null => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null') as GameSnapshot | null;
    if (!s || Date.now() - s.savedAt > MAX_IDLE_MS) { localStorage.removeItem(KEY); return null; }
    return { ...s, players: s.players.map(withInto) };
  } catch { return null; }
};

export const saveGame = (s: Omit<GameSnapshot, 'savedAt'>) => {
  try { localStorage.setItem(KEY, JSON.stringify({ ...s, savedAt: Date.now() })); } catch { /* ignore */ }
};

export const clearGame = () => { try { localStorage.removeItem(KEY); } catch { /* ignore */ } };
