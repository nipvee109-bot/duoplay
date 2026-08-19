import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface DailyRewardState {
  currentDay: number; // 1 to 7
  lastClaimDate: string | null; // YYYY-MM-DD
  claimedToday: boolean;
}

const REWARD_AMOUNTS = [10, 15, 20, 25, 30, 40, 50];
const STORAGE_KEY = 'duoplay_daily_rewards';
const memoryStore: Record<string, string> = {};

function safeGetItem(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {}
  return memoryStore[key] || null;
}

function safeSetItem(key: string, val: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, val);
      return;
    }
  } catch {}
  memoryStore[key] = val;
}

function getBangkokDateString(date = new Date()): string {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const bkkDate = new Date(utc + 3600000 * 7);
  const yyyy = bkkDate.getFullYear();
  const mm = String(bkkDate.getMonth() + 1).padStart(2, '0');
  const dd = String(bkkDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const dailyRewardService = {
  getTodayDateString(): string {
    return getBangkokDateString();
  },

  getState(): DailyRewardState {
    const today = this.getTodayDateString();
    try {
      const raw = safeGetItem(STORAGE_KEY);
      if (raw) {
        const parsed: DailyRewardState = JSON.parse(raw);
        const claimedToday = parsed.lastClaimDate === today;
        return {
          ...parsed,
          claimedToday,
        };
      }
    } catch {}

    return {
      currentDay: 1,
      lastClaimDate: null,
      claimedToday: false,
    };
  },

  claimReward(): { success: boolean; xpEarned: number; nextDay: number } {
    const today = this.getTodayDateString();
    const state = this.getState();

    if (state.claimedToday || state.lastClaimDate === today) {
      analytics.track('STREAK_PROTECTION_USED', { source: 'daily_reward_duplicate_attempt' });
      toast.error('คุณรับรางวัลของวันนี้ไปแล้ว! พรุ่งนี้กลับมาใหม่นะ 🎁');
      return { success: false, xpEarned: 0, nextDay: state.currentDay };
    }

    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = getBangkokDateString(yesterdayDate);

    let dayToClaim = state.currentDay;
    if (state.lastClaimDate !== yesterday && state.lastClaimDate !== null) {
      // If claimed today earlier or clock jitter
      if (state.lastClaimDate === today) {
        dayToClaim = state.currentDay;
      } else {
        // Missed a day -> reset to Day 1
        dayToClaim = 1;
      }
    }

    const xpAmount = REWARD_AMOUNTS[(dayToClaim - 1) % 7] || 10;
    profileService.addXP(xpAmount, 'daily_login_reward');

    const nextDay = dayToClaim >= 7 ? 1 : dayToClaim + 1;
    const newState: DailyRewardState = {
      currentDay: nextDay,
      lastClaimDate: today,
      claimedToday: true,
    };

    safeSetItem(STORAGE_KEY, JSON.stringify(newState));
    sound.playSuccess();
    toast.success(`🎁 รับรางวัลล็อกอินวันที่ ${dayToClaim} สำเร็จ! (+${xpAmount} XP)`, { duration: 4000 });
    analytics.track('XP_GAINED', { source: 'daily_reward', amount: xpAmount });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_daily_reward_updated', { detail: newState }));
    }
    return { success: true, xpEarned: xpAmount, nextDay };
  },
};
