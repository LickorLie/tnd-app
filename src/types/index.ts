// Vaste codes, gelijk aan de database. De namen op het scherm staan in LEVEL_NAME (components/ui.tsx).
export type GameLevel = 'Sweet' | 'Hot' | 'Sexy' | 'Spicy' | 'Wet & Wild';
export type GameTheme = '🍍' | 'lovers' | 'friends';
export type Gender = 'male' | 'female';
export type Into = 'women' | 'men' | 'both'; // met wie iemand dares wil doen

export interface Player {
  name: string;
  gender: Gender;
  into: Into;
  questionsAnswered: number;
  jokersLeft: number;
  passesLeft: number;
  dares?: number; // gedaan, voor het eindscherm
  truths?: number;
  shots?: number;
  truthRun?: number; // truths achter elkaar (Spin the Bottle)
}

export interface Question {
  id?: string; // ontbreekt bij een spel dat voor deze versie is bewaard
  text: string;
  requiresPartner: boolean;
  type: 'solo' | 'partner';
  timer?: number; // Optional timer for the question
  forPlayer?: GenderTarget; // wie deze kaart mag krijgen
  forPartner?: GenderTarget; // welk geslacht [partner] moet hebben
  seasonalTag?: string; // bv. 'xmas': alleen tonen zolang die periode actief is (zie utils/xmas.ts)
}

export type GenderTarget = 'any' | Gender;
