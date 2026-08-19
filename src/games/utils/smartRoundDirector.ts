import { getGameContentProfile } from '../config/gameContentProfiles';
import { getNextVariant } from './gameVariantEngine';
import { hashSeed, shuffleContent } from './dynamicContentEngine';

export interface PlayerPerformanceState {
  accuracy?: number; // 0.0 to 1.0
  averageResponseTimeMs?: number;
  winRate?: number;
  recentDifficulty?: 'easy' | 'medium' | 'hard';
}

export interface PreviousRoundDirectorMeta {
  round: number;
  difficulty: 'easy' | 'medium' | 'hard';
  variant: string;
  category: string;
}

export interface SmartRoundDirectorInput {
  gameId: string;
  gameSessionId?: string;
  sessionSeed?: string;
  round: number;
  playerCount?: number;
  previousRounds?: PreviousRoundDirectorMeta[];
  playerPerformance?: PlayerPerformanceState;
}

export interface RoundDirectorDecision {
  difficulty: 'easy' | 'medium' | 'hard';
  variant: string;
  category: string;
  timeLimit: number;
  answerPattern?: string[];
}

/**
 * Calculates progressive or performance-based difficulty for a round
 */
export function getNextDifficulty(
  gameId: string,
  round: number,
  sessionSeed: string = 'seed',
  playerPerformance?: PlayerPerformanceState
): 'easy' | 'medium' | 'hard' {
  const profile = getGameContentProfile(gameId);
  const supported = profile.difficultyLevels;

  if (supported.length === 1) return supported[0];

  // If performance indicates high accuracy (>= 85%), skew towards hard
  if (playerPerformance && playerPerformance.accuracy !== undefined) {
    if (playerPerformance.accuracy >= 0.85 && supported.includes('hard') && round >= 3) {
      return 'hard';
    }
    if (playerPerformance.accuracy <= 0.4 && supported.includes('easy')) {
      return 'easy';
    }
  }

  // Smart Progression Wave: Easy -> Medium -> Hard -> Medium -> Hard -> Expert
  const r = Math.max(1, round);
  const seedNum = hashSeed(`${sessionSeed}_diff_${gameId}_r${r}`);
  const wave = (r + (seedNum % 3)) % 5;

  if (wave === 1 || wave === 0) {
    return supported.includes('easy') ? 'easy' : 'medium';
  } else if (wave === 2 || wave === 3) {
    return supported.includes('medium') ? 'medium' : 'hard';
  } else {
    return supported.includes('hard') ? 'hard' : 'medium';
  }
}

/**
 * Calculates non-repeating category for a round
 */
export function getNextCategory(
  gameId: string,
  round: number,
  sessionSeed: string = 'seed',
  previousCategory?: string
): string {
  const profile = getGameContentProfile(gameId);
  const categories = profile.categories || ['general'];

  if (categories.length <= 1) return categories[0] || 'general';

  const seedHash = hashSeed(`${sessionSeed}_cat_${gameId}_r${round}`);
  let catIndex = (round * 5 + seedHash) % categories.length;
  let chosen = categories[catIndex];

  if (previousCategory && chosen === previousCategory) {
    catIndex = (catIndex + 1) % categories.length;
    chosen = categories[catIndex];
  }

  return chosen;
}

/**
 * Smart Round Director: Synthesizes Difficulty, Variant, Category, and Time Limit
 * Guarantees each round differs from the previous round by at least 2 factors.
 */
export function directRoundContent(input: SmartRoundDirectorInput): RoundDirectorDecision {
  const { gameId, round, sessionSeed = 'seed', previousRounds = [], playerPerformance } = input;
  const profile = getGameContentProfile(gameId);
  const prevMeta = previousRounds[previousRounds.length - 1];

  let difficulty = getNextDifficulty(gameId, round, sessionSeed, playerPerformance);
  let variant = getNextVariant({
    gameId,
    round,
    sessionSeed,
    previousVariant: prevMeta?.variant,
    difficulty,
  });
  let category = getNextCategory(gameId, round, sessionSeed, prevMeta?.category);

  // Round Diversity Rule: Ensure at least 2 factors differ from previous round
  if (prevMeta) {
    const seedHash = hashSeed(`${sessionSeed}_direct_${gameId}_r${round}`);

    if (profile.variants.length > 1) {
      const recentVariants = new Set(previousRounds.map((r) => r.variant));
      let candidateVariants = profile.variants.filter((v) => !recentVariants.has(v) && v !== prevMeta.variant);
      if (candidateVariants.length === 0) {
        candidateVariants = profile.variants.filter((v) => v !== prevMeta.variant);
      }
      variant = candidateVariants[(round * 7 + seedHash) % candidateVariants.length];
    }

    if (profile.categories.length > 1) {
      const altCategories = profile.categories.filter((c) => c !== prevMeta.category);
      category = altCategories[(round * 5 + seedHash) % altCategories.length];
    }

    if (profile.difficultyLevels.length > 1) {
      const altDiffs = profile.difficultyLevels.filter((d) => d !== prevMeta.difficulty);
      difficulty = altDiffs[(round * 3 + seedHash) % altDiffs.length];
    }
  }

  // Calculate dynamic time limit based on archetype and difficulty
  let baseTimer = 30;
  if (profile.contentType === 'MATH') baseTimer = difficulty === 'easy' ? 20 : difficulty === 'medium' ? 25 : 30;
  else if (profile.contentType === 'REACTION') baseTimer = 15;
  else if (profile.contentType === 'DRAWING') baseTimer = 60;
  else if (profile.contentType === 'CHALLENGE') baseTimer = 45;

  // Answer position distribution pattern (A, B, C, D)
  const patternSeed = `${sessionSeed}_pattern_r${round}`;
  const answerPattern = profile.answerPatternVariation
    ? shuffleContent(['A', 'B', 'C', 'D'], patternSeed)
    : undefined;

  return {
    difficulty,
    variant,
    category,
    timeLimit: baseTimer,
    answerPattern,
  };
}
