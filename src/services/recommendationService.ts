import { GameDefinitionFull, getAllGames, getGameDefinition } from '../games/gameDefinitions';
import { GuestProfile } from './profileService';
import { favoriteService } from './favoriteService';
import { recentGameService } from './recentGameService';
import { ratingService } from './ratingService';

export interface GameExtendedMetadata {
  duration: { min: number; max: number };
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
}

export const GAME_METADATA_MAP: Record<string, GameExtendedMetadata> = {
  'werewolf': {
    duration: { min: 15, max: 30 },
    difficulty: 'medium',
    tags: ['party', 'bluffing', 'strategy', 'competitive', 'mystery']
  },
  'draw-and-guess': {
    duration: { min: 10, max: 20 },
    difficulty: 'easy',
    tags: ['party', 'creative', 'funny', 'social']
  },
  'guess-my-answer': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['couple', 'social', 'romantic', 'funny']
  },
  'this-or-that': {
    duration: { min: 5, max: 10 },
    difficulty: 'easy',
    tags: ['couple', 'social', 'romantic', 'fast']
  },
  'who-knows-better': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['couple', 'social', 'romantic']
  },
  'reaction-duel': {
    duration: { min: 3, max: 5 },
    difficulty: 'easy',
    tags: ['fast', 'competitive', 'skill']
  },
  'word-chain': {
    duration: { min: 5, max: 10 },
    difficulty: 'medium',
    tags: ['puzzle', 'fast', 'challenge', 'skill']
  },
  'telepathy': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['couple', 'social', 'romantic']
  },
  'most-likely-to': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['party', 'funny', 'social']
  },
  'truth-or-dare': {
    duration: { min: 10, max: 25 },
    difficulty: 'easy',
    tags: ['party', 'funny', 'challenge', 'social']
  },
  'never-have-i-ever': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['party', 'funny', 'social']
  },
  'two-truths-one-lie': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['party', 'bluffing', 'social']
  },
  'charades': {
    duration: { min: 10, max: 20 },
    difficulty: 'easy',
    tags: ['party', 'creative', 'funny']
  },
  'five-second': {
    duration: { min: 5, max: 10 },
    difficulty: 'medium',
    tags: ['fast', 'challenge', 'party']
  },
  'spin-picker': {
    duration: { min: 2, max: 5 },
    difficulty: 'easy',
    tags: ['luck', 'fast', 'party']
  },
  'fast-typing': {
    duration: { min: 3, max: 5 },
    difficulty: 'medium',
    tags: ['fast', 'competitive', 'skill']
  },
  'rock-paper-scissors-duel': {
    duration: { min: 2, max: 5 },
    difficulty: 'easy',
    tags: ['fast', 'competitive', 'luck']
  },
  'fast-math': {
    duration: { min: 3, max: 5 },
    difficulty: 'hard',
    tags: ['fast', 'puzzle', 'skill', 'competitive']
  },
  'color-clash': {
    duration: { min: 3, max: 5 },
    difficulty: 'medium',
    tags: ['fast', 'puzzle', 'skill']
  },
  'brain-rush': {
    duration: { min: 3, max: 5 },
    difficulty: 'medium',
    tags: ['fast', 'quiz', 'competitive', 'party']
  },
  'who-is-lying': {
    duration: { min: 5, max: 10 },
    difficulty: 'medium',
    tags: ['party', 'bluffing', 'social', 'mystery']
  },
  'beat-tap': {
    duration: { min: 3, max: 5 },
    difficulty: 'medium',
    tags: ['fast', 'skill', 'music', 'party']
  },
  'sketch-and-guess': {
    duration: { min: 5, max: 15 },
    difficulty: 'easy',
    tags: ['party', 'creative', 'funny', 'social']
  },
  'reaction-duel-pro': {
    duration: { min: 2, max: 5 },
    difficulty: 'hard',
    tags: ['fast', 'competitive', 'skill', 'duel']
  },
  'wrong-answer-wins': {
    duration: { min: 5, max: 10 },
    difficulty: 'easy',
    tags: ['party', 'funny', 'social', 'creative']
  },
  'target-rush': {
    duration: { min: 3, max: 5 },
    difficulty: 'medium',
    tags: ['fast', 'competitive', 'skill']
  }
};

export const DEFAULT_METADATA: GameExtendedMetadata = {
  duration: { min: 5, max: 15 },
  difficulty: 'easy',
  tags: ['party', 'social', 'funny']
};

export function getExtendedMetadata(gameId: string): GameExtendedMetadata {
  return GAME_METADATA_MAP[gameId] || DEFAULT_METADATA;
}

export interface RecommendationContext {
  playerCount?: number;
  maxDurationMinutes?: number;
  preferredCategory?: 'couple' | 'friends' | 'group';
}

export const recommendationService = {
  getTrendingGames(limit = 6): GameDefinitionFull[] {
    const allGames = getAllGames();
    const favorites = favoriteService.getFavorites();
    const recent = recentGameService.getRecentGames();

    // Default trending list
    const trendingOrder = [
      'werewolf',
      'draw-and-guess',
      'guess-my-answer',
      'reaction-duel',
      'this-or-that',
      'most-likely-to',
      'truth-or-dare',
      'word-chain',
      'telepathy',
      'five-second'
    ];

    const scored = allGames.map((game) => {
      let score = 50;
      const baseIndex = trendingOrder.indexOf(game.id);
      if (baseIndex !== -1) score += (trendingOrder.length - baseIndex) * 10;
      if (favorites.includes(game.id)) score += 15;
      if (recent.includes(game.id)) score += 20;

      const ratingSummary = ratingService.getGameRatingSummary(game.id);
      score += ratingSummary.averageRating * 5;

      return { game, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((s) => s.game);
  },

  getPersonalizedRecommendations(
    profile: GuestProfile,
    context: RecommendationContext = {},
    limit = 6
  ): { title: string; subtitle: string; games: GameDefinitionFull[] } {
    const allGames = getAllGames();
    const favorites = favoriteService.getFavorites();
    const recent = recentGameService.getRecentGames();

    // Filter by context if provided
    let pool = allGames.filter((g) => {
      if (context.playerCount) {
        if (g.minPlayers > context.playerCount || g.maxPlayers < context.playerCount) return false;
      }
      if (context.maxDurationMinutes) {
        const meta = getExtendedMetadata(g.id);
        if (meta.duration.min > context.maxDurationMinutes) return false;
      }
      if (context.preferredCategory) {
        if (g.category !== context.preferredCategory) return false;
      }
      return true;
    });

    if (pool.length === 0) pool = allGames;

    // Detect user persona
    const coupleCount = recent.filter((id) => allGames.find((g) => g.id === id)?.category === 'couple').length;
    const groupCount = recent.filter((id) => allGames.find((g) => g.id === id)?.category === 'group').length;

    let title = '🎯 แนะนำสำหรับคุณ';
    let subtitle = 'คัดสรรเกมยอดนิยมที่เหมาะกับสไตล์การเล่นของคุณ';

    if (coupleCount >= 2 || context.preferredCategory === 'couple') {
      title = '💕 แนะนำสำหรับคู่รัก (Romantic Picks)';
      subtitle = 'เกมกระชับรักและตอบคำถามรู้ใจที่เหมาะกับเล่น 2 คน';
    } else if (groupCount >= 2 || (context.playerCount && context.playerCount >= 4)) {
      title = '👥 เหมาะกับปาร์ตี้ของคุณ (Party Hits)';
      subtitle = 'เกมสนุกเฮฮา รองรับผู้เล่นหลายคน เล่นพร้อมกันไม่มีเบื่อ';
    } else if (context.maxDurationMinutes && context.maxDurationMinutes <= 5) {
      title = '⚡ เกมสปีดจบไวใน 5 นาที (Fast Games)';
      subtitle = 'ประลองความเร็ว ไหวพริบ และความแม่นยำแบบฉับไว';
    }

    const scored = pool.map((game) => {
      const meta = getExtendedMetadata(game.id);
      let score = 0;

      // 1. Favorite similarity (0.25)
      if (favorites.includes(game.id)) score += 25;

      // 2. Recent interest (0.20)
      if (recent.includes(game.id)) score += 20;

      // 3. Category match (0.15)
      if (context.preferredCategory && game.category === context.preferredCategory) score += 15;

      // 4. Rating (0.15)
      const rating = ratingService.getGameRatingSummary(game.id).averageRating;
      score += rating * 3;

      // 5. Tag diversity (0.15)
      if (meta.tags.includes('party') || meta.tags.includes('social')) score += 10;

      // Novelty: slight penalty if played as the very last game
      if (recent[0] === game.id) score -= 15;

      return { game, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return {
      title,
      subtitle,
      games: scored.slice(0, limit).map((s) => s.game),
    };
  },

  getSimilarGames(gameId: string, limit = 3): GameDefinitionFull[] {
    const targetGame = getGameDefinition(gameId as any);
    if (!targetGame) return [];

    const targetMeta = getExtendedMetadata(gameId);
    const allGames = getAllGames().filter((g) => g.id !== gameId);

    const scored = allGames.map((game) => {
      const meta = getExtendedMetadata(game.id);
      let score = 0;

      if (game.category === targetGame.category) score += 30;
      if (game.archetype === targetGame.archetype) score += 20;

      // Tag overlap
      const sharedTags = meta.tags.filter((t) => targetMeta.tags.includes(t));
      score += sharedTags.length * 15;

      return { game, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((s) => s.game);
  },
};
