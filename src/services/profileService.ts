import { sound } from '../utils/sound';
import { analytics } from './analyticsService';
import toast from 'react-hot-toast';

export interface PlayerStats {
  fastestWinSeconds?: number;
  longestSessionMinutes?: number;
  mostUsedReaction?: string;
  totalPlayTimeMinutes?: number;
  favoriteCategory?: string;
  favoriteGameId?: string;
}

export interface GuestProfile {
  userId?: string;
  name: string;
  avatar: string;
  gamesPlayed: number;
  wins: number;
  winStreak: number;
  xp: number;
  totalXp: number;
  level: number;
  selectedTitle?: string;
  stats?: PlayerStats;
  createdAt: number;
}

export const AVATAR_OPTIONS = [
  '🐱', '🐶', '🦊', '🐼', '🐨', '🐯',
  '🦁', '🦄', '🐲', '🚀', '👑', '🎮',
  '🔥', '⭐', '💎', '👻', '🍕', '🥑'
];

export const UNLOCKABLE_TITLES = [
  { id: 'newbie', label: '🎮 New Player', reqLevel: 1 },
  { id: 'casual', label: '🎲 Casual Gamer', reqLevel: 5 },
  { id: 'party', label: '🔥 Party Player', reqLevel: 10 },
  { id: 'speed', label: '⚡ Speed Demon', reqLevel: 15 },
  { id: 'brain', label: '🧠 Brain Master', reqLevel: 20 },
  { id: 'werewolf', label: '🐺 Werewolf Expert', reqLevel: 25 },
  { id: 'master', label: '🏆 Game Master', reqLevel: 30 },
  { id: 'legend', label: '👑 DuoPlay Legend', reqLevel: 50 },
];

const PROFILE_KEY = 'duoplay_guest_profile';

const DEFAULT_PROFILE: GuestProfile = {
  name: 'ผู้เล่นใหม่',
  avatar: '🐱',
  gamesPlayed: 0,
  wins: 0,
  winStreak: 0,
  xp: 0,
  totalXp: 0,
  level: 1,
  selectedTitle: '🎮 New Player',
  stats: {
    totalPlayTimeMinutes: 0,
    mostUsedReaction: '🔥',
    favoriteCategory: 'group',
  },
  createdAt: Date.now()
};

const memoryStore: Record<string, string> = {};

function safeGetStorage(key: string, isSession = false): string | null {
  if (isSession) {
    if (typeof sessionStorage !== 'undefined') {
      try {
        return sessionStorage.getItem(key);
      } catch {}
    }
  } else {
    if (typeof localStorage !== 'undefined') {
      try {
        return localStorage.getItem(key);
      } catch {}
    }
  }
  return memoryStore[key] || null;
}

function safeSetStorage(key: string, value: string, isSession = false): void {
  if (isSession) {
    if (typeof sessionStorage !== 'undefined') {
      try {
        sessionStorage.setItem(key, value);
        return;
      } catch {}
    }
  } else {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(key, value);
        return;
      } catch {}
    }
  }
  memoryStore[key] = value;
}

// Level curve calculation for Level 1 - 100+
export function getLevelFromXP(totalXp: number): {
  level: number;
  currentXP: number;
  nextLevelXP: number;
  progressPercent: number;
  title: string;
  icon: string;
} {
  let level = 1;
  let accumulated = 0;
  let step = 100;

  while (totalXp >= accumulated + step && level < 100) {
    accumulated += step;
    level += 1;
    step += 50; // Smooth progression curve
  }

  const currentXP = totalXp - accumulated;
  const nextLevelXP = step;
  const progressPercent = Math.min(100, Math.round((currentXP / nextLevelXP) * 100));

  let title = '🎮 New Player';
  let icon = '🎮';

  if (level >= 50) {
    title = '👑 DuoPlay Legend';
    icon = '👑';
  } else if (level >= 30) {
    title = '🏆 Game Master';
    icon = '🏆';
  } else if (level >= 25) {
    title = '🐺 Werewolf Expert';
    icon = '🐺';
  } else if (level >= 20) {
    title = '🧠 Brain Master';
    icon = '🧠';
  } else if (level >= 15) {
    title = '⚡ Speed Demon';
    icon = '⚡';
  } else if (level >= 10) {
    title = '🔥 Party Player';
    icon = '🔥';
  } else if (level >= 5) {
    title = '🎲 Casual Gamer';
    icon = '🎲';
  }

  return {
    level,
    currentXP,
    nextLevelXP,
    progressPercent,
    title,
    icon,
  };
}

export const profileService = {
  getProfile(): GuestProfile {
    try {
      const raw = safeGetStorage(PROFILE_KEY);
      if (!raw) {
        const oldName = safeGetStorage('duoplay_player_name');
        const userId = `u_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        const profile: GuestProfile = {
          ...DEFAULT_PROFILE,
          userId,
          name: oldName || DEFAULT_PROFILE.name
        };
        safeSetStorage(PROFILE_KEY, JSON.stringify(profile));
        return profile;
      }
      const parsed = JSON.parse(raw);
      if (!parsed.userId) {
        parsed.userId = `u_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        safeSetStorage(PROFILE_KEY, JSON.stringify(parsed));
      }
      const levelInfo = getLevelFromXP(parsed.totalXp || parsed.xp || 0);
      return {
        ...DEFAULT_PROFILE,
        ...parsed,
        level: levelInfo.level,
        xp: levelInfo.currentXP,
        totalXp: parsed.totalXp || parsed.xp || 0,
      };
    } catch {
      return DEFAULT_PROFILE;
    }
  },

  saveProfile(updates: Partial<GuestProfile>): GuestProfile {
    try {
      const current = this.getProfile();
      const totalXp = updates.totalXp !== undefined ? updates.totalXp : current.totalXp;
      const levelInfo = getLevelFromXP(totalXp);

      const updated: GuestProfile = {
        ...current,
        ...updates,
        totalXp,
        xp: levelInfo.currentXP,
        level: levelInfo.level,
        selectedTitle: updates.selectedTitle || current.selectedTitle || levelInfo.title,
      };

      safeSetStorage(PROFILE_KEY, JSON.stringify(updated));
      if (updated.name) {
        safeSetStorage('duoplay_player_name', updated.name);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_profile_updated', { detail: updated }));
      }
      return updated;
    } catch {
      return DEFAULT_PROFILE;
    }
  },

  addXP(amount: number, source = 'game'): { profile: GuestProfile; leveledUp: boolean; newLevel: number } {
    const clampedAmount = Math.max(0, Math.min(500, amount)); // Anti-cheat clamp
    const current = this.getProfile();
    const oldLevel = getLevelFromXP(current.totalXp).level;
    const newTotalXP = current.totalXp + clampedAmount;
    const newLevelInfo = getLevelFromXP(newTotalXP);
    const leveledUp = newLevelInfo.level > oldLevel;

    const updated = this.saveProfile({
      totalXp: newTotalXP,
      xp: newLevelInfo.currentXP,
      level: newLevelInfo.level,
    });

    analytics.track('XP_GAINED', { amount: clampedAmount, source, totalXp: newTotalXP });

    if (leveledUp) {
      sound.playSuccess();
      toast.success(`🎉 ยินดีด้วย! คุณเลเวลอัปเป็น Lv.${newLevelInfo.level} (${newLevelInfo.title})`, {
        icon: newLevelInfo.icon,
        duration: 5000,
      });
      analytics.track('LEVEL_UP', { level: newLevelInfo.level });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_level_up', { detail: newLevelInfo }));
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_xp_gained', { detail: { amount: clampedAmount, source } }));
    }
    return { profile: updated, leveledUp, newLevel: newLevelInfo.level };
  },

  recordGameResult(won: boolean, playTimeMinutes = 5, matchId?: string): GuestProfile {
    // Idempotency check to prevent duplicate XP / stats when user refreshes GameResult page
    if (matchId) {
      try {
        const rawMatches = safeGetStorage('duoplay_recorded_matches', true);
        const recordedMatches = JSON.parse(rawMatches || '[]');
        if (recordedMatches.includes(matchId)) {
          return this.getProfile();
        }
        recordedMatches.push(matchId);
        safeSetStorage('duoplay_recorded_matches', JSON.stringify(recordedMatches.slice(-50)), true);
      } catch {}
    }

    const current = this.getProfile();
    const gamesPlayed = (current.gamesPlayed || 0) + 1;
    const wins = won ? (current.wins || 0) + 1 : (current.wins || 0);
    const winStreak = won ? (current.winStreak || 0) + 1 : 0;

    const xpToAdd = won ? 30 : 10;
    const newTotalXP = (current.totalXp || 0) + xpToAdd;

    const stats: PlayerStats = {
      ...(current.stats || {}),
      totalPlayTimeMinutes: ((current.stats?.totalPlayTimeMinutes || 0) + playTimeMinutes),
    };

    return this.saveProfile({
      gamesPlayed,
      wins,
      winStreak,
      totalXp: newTotalXP,
      stats,
    });
  },

  getLevelInfo(customProfile?: GuestProfile) {
    const profile = customProfile || this.getProfile();
    return getLevelFromXP(profile.totalXp || profile.xp || 0);
  },
};
