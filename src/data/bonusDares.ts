import { GameLevel } from '../types';

// Bonus-ronde: een korte, fysieke dare die een speler bij een partner uitvoert
// terwijl de level-up advertentie op de achtergrond loopt. Sweet komt alleen voor bij een
// losse bonusronde tussendoor (zie utils/pace.ts).
// [partner] wordt vervangen door de gekozen partner, of weggelaten bij een solo-variant.
export const BONUS_DARES: Partial<Record<GameLevel, string[]>> = {
  Sweet: [
    "Hold hands with [partner] and don't laugh, for as long as the ad runs.",
    "Give [partner] one compliment after another, for as long as the ad runs.",
    "Slow dance with [partner], no music needed, for as long as the ad runs.",
    "Look [partner] straight in the eyes without blinking first, for as long as the ad runs.",
  ],
  // Sweet -> Hot: kleine stap, nauwelijks spannender dan een gewone Sweet-dare.
  Hot: [
    "Whisper a compliment in [partner]'s ear, for as long as the ad runs.",
    "Gently stroke [partner]'s arm, for as long as the ad runs.",
    "Hold [partner]'s hand and look into each other's eyes, for as long as the ad runs.",
    "Give [partner] a light neck massage, for as long as the ad runs.",
    "Whisper something seductive in [partner]'s ear, for as long as the ad runs.",
    "Play with a lock of [partner]'s hair and whisper something sweet, for as long as the ad runs.",
  ],
  // Hot -> Sexy: duur/locatie van aanraking neemt toe, nog aangekleed.
  Sexy: [
    "Massage [partner]'s shoulders, for as long as the ad runs.",
    "Kiss [partner]'s neck, for as long as the ad runs.",
    "Stroke [partner]'s back, from neck to lower back, for as long as the ad runs.",
    "Pull [partner] close and whisper what you want to do with them, for as long as the ad runs.",
    "Kiss [partner]'s shoulders and neck, for as long as the ad runs.",
    "Massage [partner]'s hands and forearms, for as long as the ad runs.",
  ],
  // Sexy -> Spicy: duidelijk intiemer, grotere lichaamsdelen, langere interactie.
  Spicy: [
    "Tease [partner] with kisses on the thighs, for as long as the ad runs.",
    "Give [partner] a sensual massage, for as long as the ad runs.",
    "Do a seductive dance for [partner], for as long as the ad runs.",
    "Give [partner] a lap dance, for as long as the ad runs.",
    "Kiss [partner] from the neck down to the navel, for as long as the ad runs.",
    "Slowly take off one piece of [partner]'s clothing, for as long as the ad runs.",
  ],
  // Spicy -> Wet & Wild: de grote sprong, mag echt expliciet.
  'Wet & Wild': [
    "Seduce [partner] any way you like, for as long as the ad runs 😈",
    "Give [partner] an oral warm-up, for as long as the ad runs 😈",
    "Do whatever feels right for you both with [partner], for as long as the ad runs 😈",
    "Strip for [partner], for as long as the ad runs 🔥",
    "Pleasure [partner] with your hands, for as long as the ad runs 💦",
    "Let [partner] take control, for as long as the ad runs 😈",
  ],
};

export const SOLO_BONUS_DARE = 'Do a seductive dance for the group, for as long as the ad runs.';

export const pickBonusDare = (level: GameLevel): string | null => {
  const pool = BONUS_DARES[level];
  if (!pool || pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
};
