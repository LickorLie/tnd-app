export type GameLevel = 'Sweet' | 'Hot' | 'Sexy' | 'Spicy' | 'Wet & Wild';
export type GameTheme = '🍍' | 'lovers' | 'friends';
export type Gender = 'male' | 'female';
export type Orientation = 'straight' | 'bisexual';

export interface Player {
  name: string;
  gender: Gender;
  orientation: Orientation;
  questionsAnswered: number;
  jokersLeft: number;
  passesLeft: number;
  dares?: number; // gedaan, voor het eindscherm
  truths?: number;
  shots?: number;
}

export interface Question {
  text: string;
  requiresPartner: boolean;
  type: 'solo' | 'partner';
  timer?: number; // Optional timer for the question
  forPlayer?: GenderTarget; // wie deze kaart mag krijgen
  forPartner?: GenderTarget; // welk geslacht [partner] moet hebben
  seasonalTag?: string; // bv. 'xmas': alleen tonen zolang die periode actief is (zie utils/xmas.ts)
}

export type GenderTarget = 'any' | Gender;
