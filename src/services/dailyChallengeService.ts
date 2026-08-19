import { GAME_DEFINITIONS, GameDefinitionFull } from '../games/gameDefinitions';
import { getQuestionsForGame, UniversalQuestion } from '../games/content/gameData';
import { profileService } from './profileService';
import { achievementService } from './achievementService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';

export interface DailyChallenge {
  date: string; // YYYY-MM-DD
  game: GameDefinitionFull;
  subtitle: string;
  description: string;
  questions: UniversalQuestion[];
  targetScore: number;
}

export interface DailyChallengeRecord {
  lastPlayedDate: string | null;
  currentStreak: number;
  bestStreak: number;
  todayCompleted: boolean;
  todayScore: number;
}

const STORAGE_KEY = 'duoplay_daily_challenge';

function getBangkokDateString(date = new Date()): string {
  // Asia/Bangkok is UTC+7
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const bkkDate = new Date(utc + 3600000 * 7);
  const yyyy = bkkDate.getFullYear();
  const mm = String(bkkDate.getMonth() + 1).padStart(2, '0');
  const dd = String(bkkDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// Simple deterministic hash for seeded randomness
function stringToHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

export const dailyChallengeService = {
  getTodayDateString(): string {
    return getBangkokDateString();
  },

  getDailyChallenge(dateStr?: string): DailyChallenge {
    const date = dateStr || this.getTodayDateString();
    const seed = stringToHash(`duoplay_daily_v1_${date}`);

    // Deterministically pick a game from GAME_DEFINITIONS
    const gameIndex = seed % GAME_DEFINITIONS.length;
    const game = GAME_DEFINITIONS[gameIndex];

    // Pick 5 seeded questions
    const allQuestions = getQuestionsForGame(game.id, 20);
    const questions: UniversalQuestion[] = [];
    for (let i = 0; i < Math.min(5, allQuestions.length); i++) {
      const qIndex = (seed + i * 7) % allQuestions.length;
      questions.push(allQuestions[qIndex]);
    }

    const subtitles = [
      'ทำคะแนนให้สูงสุดเพื่อรักษาสถิติรายวัน!',
      'ความท้าทายประจำวันพร้อมโจทย์พิเศษสำหรับคุณ',
      'พิชิตโจทย์วันนี้และสะสม Daily Streak ต่อเนื่อง',
      'ภารกิจวันนี้: ทดสอบไหวพริบและความแม่นยำ',
      'เล่นวันนี้เพื่อรับโบนัส +30 XP พิเศษ!',
    ];
    const subtitle = subtitles[seed % subtitles.length];

    return {
      date,
      game,
      subtitle,
      description: `โจทย์พิเศษประจำวันที่ ${date} ในเกม "${game.name}"`,
      questions: questions.length > 0 ? questions : [{ id: 'd1', text: 'ภารกิจประจำวัน' }],
      targetScore: 500,
    };
  },

  getRecord(): DailyChallengeRecord {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          lastPlayedDate: null,
          currentStreak: 0,
          bestStreak: 0,
          todayCompleted: false,
          todayScore: 0,
        };
      }
      const parsed: DailyChallengeRecord = JSON.parse(raw);
      const today = this.getTodayDateString();

      // If last played wasn't today, todayCompleted is false
      const todayCompleted = parsed.lastPlayedDate === today && parsed.todayCompleted;

      return {
        ...parsed,
        todayCompleted,
        todayScore: todayCompleted ? parsed.todayScore : 0,
      };
    } catch {
      return {
        lastPlayedDate: null,
        currentStreak: 0,
        bestStreak: 0,
        todayCompleted: false,
        todayScore: 0,
      };
    }
  },

  completeChallenge(score: number): DailyChallengeRecord {
    const today = this.getTodayDateString();
    const record = this.getRecord();

    // Check yesterday's date
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = getBangkokDateString(yesterdayDate);

    let newStreak = record.currentStreak;
    if (record.lastPlayedDate === today && record.todayCompleted) {
      // Already completed today, just update score if higher
      record.todayScore = Math.max(record.todayScore, score);
    } else if (record.lastPlayedDate === yesterday) {
      // Streak continues
      newStreak += 1;
      analytics.track('DAILY_STREAK_INCREASE', { streak: newStreak });
    } else {
      // Streak reset / new streak
      newStreak = 1;
      if (record.lastPlayedDate && record.lastPlayedDate !== today) {
        analytics.track('DAILY_STREAK_RESET');
      }
    }

    const updated: DailyChallengeRecord = {
      lastPlayedDate: today,
      currentStreak: newStreak,
      bestStreak: Math.max(record.bestStreak, newStreak),
      todayCompleted: true,
      todayScore: score,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

    // Award +30 XP
    profileService.addXP(30, 'daily_challenge');

    // Check Daily Streak Achievements
    achievementService.unlock('daily_starter');
    if (newStreak >= 3) achievementService.unlock('daily_streak_3');
    if (newStreak >= 7) achievementService.unlock('daily_streak_7');
    if (newStreak >= 30) achievementService.unlock('daily_streak_30');

    sound.playSuccess();
    analytics.track('DAILY_CHALLENGE_COMPLETE', { score, streak: newStreak });
    window.dispatchEvent(new CustomEvent('duoplay_daily_updated', { detail: updated }));

    return updated;
  },
};
