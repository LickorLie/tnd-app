import { Into, Player, GenderTarget } from '../types';

// Een dare voor twee mag alleen als BEIDE spelers voor elkaar openstaan.
const accepts = (p: Player, other: Player): boolean => p.into === 'both' || (p.into === 'women') === (other.gender === 'female');
export const isValidInteraction = (a: Player, b: Player): boolean => accepts(a, b) && accepts(b, a);

// Spelers die nog met de oude keuze (straight/bi) op dit apparaat staan
export const withInto = <T extends { gender: Player['gender']; into?: Into; orientation?: string }>(p: T): T & { into: Into } => ({
  ...p, into: p.into ?? (p.orientation === 'bisexual' ? 'both' : p.gender === 'male' ? 'women' : 'men'),
});

export const matchesGender = (player: Player, target?: GenderTarget): boolean =>
  !target || target === 'any' || player.gender === target;

export const getValidInteractionPartners = (
  currentPlayer: Player,
  allPlayers: Player[],
  partnerGender?: GenderTarget
): Player[] =>
  allPlayers.filter(
    player =>
      player.name !== currentPlayer.name &&
      isValidInteraction(currentPlayer, player) &&
      matchesGender(player, partnerGender)
  );

export const calculateQuestionDistribution = (
  currentPlayer: Player,
  allPlayers: Player[]
): 'solo' | 'partner' => {
  if (getValidInteractionPartners(currentPlayer, allPlayers).length === 0) return 'solo';
  // 30% solo, 70% partner questions
  return Math.random() < 0.3 ? 'solo' : 'partner';
};
