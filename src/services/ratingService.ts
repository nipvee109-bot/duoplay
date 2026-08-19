import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';

export interface GameRatingSummary {
  gameId: string;
  averageRating: number;
  totalRatings: number;
  distribution: Record<number, number>; // 1: count, 2: count...
}

export interface UserRatingEntry {
  gameId: string;
  playerId: string;
  rating: number; // 1 - 5
  updatedAt: number;
}

const RATINGS_STORAGE_KEY = 'duoplay_user_ratings';

export const ratingService = {
  getUserRating(gameId: string): number | null {
    try {
      const raw = localStorage.getItem(RATINGS_STORAGE_KEY);
      if (!raw) return null;
      const list: UserRatingEntry[] = JSON.parse(raw);
      const found = list.find((r) => r.gameId === gameId);
      return found ? found.rating : null;
    } catch {
      return null;
    }
  },

  async rateGame(gameId: string, rating: number): Promise<GameRatingSummary> {
    const validRating = Math.max(1, Math.min(5, Math.round(rating)));
    const profile = profileService.getProfile();
    const playerId = profile.name || 'player';

    const entry: UserRatingEntry = {
      gameId,
      playerId,
      rating: validRating,
      updatedAt: Date.now(),
    };

    // Save in LocalStorage
    try {
      const raw = localStorage.getItem(RATINGS_STORAGE_KEY);
      const list: UserRatingEntry[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((r) => r.gameId !== gameId);
      localStorage.setItem(RATINGS_STORAGE_KEY, JSON.stringify([entry, ...filtered]));
    } catch {}

    // Sync to Firebase
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, set } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        const playerKey = encodeURIComponent(playerId.replace(/[.#$[\]]/g, '_'));
        await set(ref(db, `ratings/${gameId}/${playerKey}`), {
          rating: validRating,
          updatedAt: Date.now(),
        });
      }
    } catch {}

    sound.playSuccess();
    analytics.track('GAME_RATED', { gameId, rating: validRating });
    window.dispatchEvent(new CustomEvent('duoplay_rating_updated', { detail: { gameId, rating: validRating } }));

    return this.getGameRatingSummary(gameId);
  },

  getGameRatingSummary(gameId: string): GameRatingSummary {
    const userRating = this.getUserRating(gameId);

    // Baseline calculation: if user rated, show their rating; otherwise show community benchmark
    const baseRatings: Record<string, { avg: number; count: number }> = {
      'werewolf': { avg: 4.9, count: 48 },
      'draw-and-guess': { avg: 4.8, count: 42 },
      'guess-my-answer': { avg: 4.8, count: 36 },
      'this-or-that': { avg: 4.7, count: 30 },
      'reaction-duel': { avg: 4.7, count: 28 },
      'most-likely-to': { avg: 4.8, count: 34 },
      'truth-or-dare': { avg: 4.7, count: 31 },
      'never-have-i-ever': { avg: 4.6, count: 25 },
    };

    const benchmark = baseRatings[gameId] || { avg: 4.7, count: 12 };
    let average = benchmark.avg;
    let total = benchmark.count;

    if (userRating !== null) {
      average = Number(((benchmark.avg * benchmark.count + userRating) / (benchmark.count + 1)).toFixed(1));
      total += 1;
    }

    return {
      gameId,
      averageRating: average,
      totalRatings: total,
      distribution: {
        5: Math.round(total * 0.75),
        4: Math.round(total * 0.20),
        3: Math.round(total * 0.05),
        2: 0,
        1: 0,
      },
    };
  },
};
