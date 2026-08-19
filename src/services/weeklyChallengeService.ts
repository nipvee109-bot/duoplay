import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface WeeklyMission {
  id: string;
  title: string;
  desc: string;
  target: number;
  progress: number;
  completed: boolean;
  rewardXp: number;
}

export interface WeeklyChallengeState {
  weekKey: string; // YYYY-Www
  missions: WeeklyMission[];
  allCompleted: boolean;
}

const STORAGE_KEY = 'duoplay_weekly_challenges';

function getBangkokWeekKey(): string {
  const date = new Date();
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const bkkDate = new Date(utc + 3600000 * 7);
  const yyyy = bkkDate.getFullYear();

  // Compute week number
  const d = new Date(Date.UTC(bkkDate.getFullYear(), bkkDate.getMonth(), bkkDate.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  return `${yyyy}-W${String(weekNo).padStart(2, '0')}`;
}

const BASE_WEEKLY_MISSIONS: Omit<WeeklyMission, 'progress' | 'completed'>[] = [
  { id: 'wm_play_5', title: 'นักเล่นตัวจริง', desc: 'เล่นเกมสะสมครบ 5 เกมในสัปดาห์นี้', target: 5, rewardXp: 50 },
  { id: 'wm_win_3', title: 'มือหนึ่งแห่งสัปดาห์', desc: 'คว้าอันดับ 1 ในเกมใดก็ได้ 3 ครั้ง', target: 3, rewardXp: 75 },
  { id: 'wm_social_3', title: 'มิตรภาพไร้พรมแดน', desc: 'เล่นในห้องกับเพื่อนๆ ครบ 3 ครั้ง', target: 3, rewardXp: 50 },
  { id: 'wm_streak_3', title: 'สม่ำเสมอเป็นเลิศ', desc: 'รักษา Daily Streak ต่อเนื่อง 3 วัน', target: 3, rewardXp: 100 },
  { id: 'wm_party_2', title: 'ขาปาร์ตี้ตัวยง', desc: 'เล่นเกมหมวด Party หรือ Couple 2 เกม', target: 2, rewardXp: 50 },
];

export const weeklyChallengeService = {
  getCurrentWeekKey(): string {
    return getBangkokWeekKey();
  },

  getState(): WeeklyChallengeState {
    const currentWeekKey = this.getCurrentWeekKey();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: WeeklyChallengeState = JSON.parse(raw);
        if (parsed.weekKey === currentWeekKey) {
          return parsed;
        }
      }
    } catch {}

    // Initialize new week state
    const initialState: WeeklyChallengeState = {
      weekKey: currentWeekKey,
      missions: BASE_WEEKLY_MISSIONS.map((m) => ({ ...m, progress: 0, completed: false })),
      allCompleted: false,
    };
    this.saveState(initialState);
    return initialState;
  },

  saveState(state: WeeklyChallengeState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent('duoplay_weekly_updated', { detail: state }));
    } catch {}
  },

  recordProgress(missionId: string, increment = 1): void {
    const state = this.getState();
    let updated = false;

    state.missions = state.missions.map((m) => {
      if (m.id === missionId && !m.completed) {
        const newProgress = Math.min(m.target, m.progress + increment);
        const isNowCompleted = newProgress >= m.target;

        if (isNowCompleted) {
          profileService.addXP(m.rewardXp, 'weekly_mission');
          sound.playSuccess();
          toast.success(`🎉 สำเร็จภารกิจประจำสัปดาห์: ${m.title} (+${m.rewardXp} XP)`, { duration: 4000 });
          analytics.track('WEEKLY_RANKING_VIEW', { missionId, reward: m.rewardXp });
        }

        updated = true;
        return {
          ...m,
          progress: newProgress,
          completed: isNowCompleted,
        };
      }
      return m;
    });

    state.allCompleted = state.missions.every((m) => m.completed);
    if (updated) {
      this.saveState(state);
    }
  },
};
