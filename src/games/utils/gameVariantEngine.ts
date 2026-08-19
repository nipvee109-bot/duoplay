import { getGameContentProfile } from '../config/gameContentProfiles';
import { hashSeed } from './dynamicContentEngine';

export interface NextVariantOptions {
  gameId: string;
  round: number;
  sessionSeed?: string;
  previousVariant?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

/**
 * Calculates the next non-repeating variant for a game round
 */
export function getNextVariant(options: NextVariantOptions): string {
  const { gameId, round, sessionSeed = 'seed', previousVariant, difficulty = 'medium' } = options;
  const profile = getGameContentProfile(gameId);
  const variants = profile.variants || ['standard'];

  if (variants.length <= 1) {
    return variants[0] || 'standard';
  }

  // Derive high-entropy deterministic offset for this round
  const seedHash = hashSeed(`${sessionSeed}_var_${gameId}_r${round}_${difficulty}`);
  let chosenIndex = (round * 7 + seedHash) % variants.length;
  let chosen = variants[chosenIndex];

  // Prevent back-to-back same variant
  if (previousVariant && chosen === previousVariant) {
    chosenIndex = (chosenIndex + 1) % variants.length;
    chosen = variants[chosenIndex];
  }

  return chosen;
}

/**
 * Gets all supported gameplay variants for a game
 */
export function getAllVariantsForGame(gameId: string): string[] {
  const profile = getGameContentProfile(gameId);
  return profile.variants || ['standard'];
}
