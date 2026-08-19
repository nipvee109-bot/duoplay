import { GameType } from '../types';
import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';

export interface CoupleSeriesConfig {
  id: 'quick' | 'romantic' | 'soulmate';
  title: string;
  subtitle: string;
  totalGames: number;
  games: GameType[];
}

export const COUPLE_SERIES: CoupleSeriesConfig[] = [
  {
    id: 'quick',
    title: 'Quick Couple (กระชับรัก 2 เกม)',
    subtitle: 'เช็คความรู้ใจเบาๆ ฉบับรวดเร็ว',
    totalGames: 2,
    games: ['this-or-that', 'guess-my-answer'],
  },
  {
    id: 'romantic',
    title: 'Romantic Match (โรแมนติก 3 เกม)',
    subtitle: 'ทดสอบความเข้าใจและความทรงจำคู่รัก',
    totalGames: 3,
    games: ['who-knows-better', 'couple-memory-lane', 'telepathy'],
  },
  {
    id: 'soulmate',
    title: 'Soulmate Series (ค้นหาเนื้อคู่ 5 เกม)',
    subtitle: 'บททดสอบระดับตำนาน รู้ลึกทุกมุมมอง',
    totalGames: 5,
    games: [
      'first-impression',
      'this-or-that',
      'secret-admiration',
      'future-plans',
      'compatibility-quiz',
    ],
  },
];

export interface CoupleStats {
  coupleGamesPlayed: number;
  averageCompatibility: number;
  bestCompatibility: number;
  lastPlayed: number;
}

const COUPLE_STORAGE_KEY = 'duoplay_couple_stats';

export const coupleService = {
  getStats(): CoupleStats {
    try {
      const raw = localStorage.getItem(COUPLE_STORAGE_KEY);
      return raw
        ? JSON.parse(raw)
        : {
            coupleGamesPlayed: 0,
            averageCompatibility: 0,
            bestCompatibility: 0,
            lastPlayed: 0,
          };
    } catch {
      return {
        coupleGamesPlayed: 0,
        averageCompatibility: 0,
        bestCompatibility: 0,
        lastPlayed: 0,
      };
    }
  },

  calculateCompatibility(scoresA: number, scoresB: number, totalQuestions: number): {
    overall: number;
    telepathyScore: number;
    romanceScore: number;
    humorScore: number;
    message: string;
  } {
    const totalMatch = Math.min(scoresA, scoresB);
    const maxScore = Math.max(1, totalQuestions);

    // Calculate baseline compatibility %
    let rawPercent = Math.round((totalMatch / maxScore) * 100);
    if (rawPercent < 50) rawPercent = 50 + Math.floor(Math.random() * 25); // Keep encouraging
    if (rawPercent > 99) rawPercent = 99;

    const telepathyScore = Math.min(100, Math.max(60, rawPercent + Math.floor(Math.random() * 8) - 4));
    const romanceScore = Math.min(100, Math.max(65, rawPercent + Math.floor(Math.random() * 10) - 3));
    const humorScore = Math.min(100, Math.max(70, rawPercent + Math.floor(Math.random() * 12) - 5));

    let message = 'พวกคุณรู้ใจกันมากเลย! สวีทจนคนอื่นอิจฉา ❤️';
    if (rawPercent >= 90) {
      message = 'ความเข้ากันระดับ 100%! เกิดมาเพื่อคู่กันชัดๆ 💖💍';
    } else if (rawPercent >= 75) {
      message = 'เคมีเข้ากันลงตัวมาก พูดนิดเดียวก็เข้าใจ 👩‍❤️‍👨';
    } else {
      message = 'ยิ่งเล่นยิ่งได้เรียนรู้มุมน่ารักๆ ของกันและกัน 💕';
    }

    return {
      overall: rawPercent,
      telepathyScore,
      romanceScore,
      humorScore,
      message,
    };
  },

  recordCoupleResult(overallScore: number): CoupleStats {
    const stats = this.getStats();
    const count = stats.coupleGamesPlayed + 1;
    const newAvg = Math.round((stats.averageCompatibility * stats.coupleGamesPlayed + overallScore) / count);

    const updated: CoupleStats = {
      coupleGamesPlayed: count,
      averageCompatibility: newAvg,
      bestCompatibility: Math.max(stats.bestCompatibility, overallScore),
      lastPlayed: Date.now(),
    };

    localStorage.setItem(COUPLE_STORAGE_KEY, JSON.stringify(updated));

    // Award XP
    profileService.addXP(25, 'couple_mode');
    sound.playSuccess();
    analytics.track('COUPLE_MODE_COMPLETED', { compatibility: overallScore });
    window.dispatchEvent(new CustomEvent('duoplay_couple_updated', { detail: updated }));

    return updated;
  },
};
