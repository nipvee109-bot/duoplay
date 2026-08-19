import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type AchievementCategory = 'games' | 'wins' | 'social' | 'special';

export interface Achievement {
  id: string;
  name: string;
  desc: string;
  icon: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  condition: string;
  maxProgress: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}

export interface StatsCounters {
  reactionsSent: number;
  roomsHosted: number;
  roomsJoined: number;
  customGamesCreated: number;
  gameNightsFinished: number;
  gameNightsWon: number;
}

export const ACHIEVEMENTS: Achievement[] = [
  // ─── Games Played ────────────────────────────────────────────────────────
  {
    id: 'first_match',
    name: 'ก้าวแรกของปาร์ตี้',
    desc: 'เล่นเกมแรกของคุณใน DuoPlay',
    icon: '🎉',
    category: 'games',
    rarity: 'common',
    condition: 'เล่นเกมจบ 1 เกม',
    maxProgress: 1,
  },
  {
    id: 'party_starter',
    name: 'นักปาร์ตี้ตัวจริง',
    desc: 'เล่นเกมจบครบ 5 เกม',
    icon: '🎮',
    category: 'games',
    rarity: 'rare',
    condition: 'เล่นเกมจบ 5 เกม',
    maxProgress: 5,
  },
  {
    id: 'game_master',
    name: 'ปรมาจารย์แห่งบอร์ดเกม',
    desc: 'เล่นเกมสะสมครบ 20 เกม',
    icon: '👑',
    category: 'games',
    rarity: 'epic',
    condition: 'เล่นเกมจบ 20 เกม',
    maxProgress: 20,
  },
  {
    id: 'night_owl',
    name: 'นกฮูกราตรี',
    desc: 'เล่นเกมหลังเวลาเที่ยงคืน (00:00 - 05:00 น.)',
    icon: '🌙',
    category: 'games',
    rarity: 'rare',
    condition: 'เล่นเกมดึกหลังเที่ยงคืน',
    maxProgress: 1,
  },
  {
    id: 'marathoner',
    name: 'มาราธอนปาร์ตี้',
    desc: 'เล่นสะสมครบ 50 เกม',
    icon: '🏃‍♂️',
    category: 'games',
    rarity: 'legendary',
    condition: 'เล่นเกมจบ 50 เกม',
    maxProgress: 50,
  },

  // ─── Wins & Streaks ──────────────────────────────────────────────────────
  {
    id: 'first_win',
    name: 'ชัยชนะครั้งแรก',
    desc: 'คว้าอันดับ 1 ในเกมใดก็ได้เป็นครั้งแรก',
    icon: '🏆',
    category: 'wins',
    rarity: 'common',
    condition: 'ชนะเกม 1 ครั้ง',
    maxProgress: 1,
  },
  {
    id: 'streak_3',
    name: 'ฟอร์มร้อนแรง',
    desc: 'ชนะต่อเนื่อง 3 เกมรวด',
    icon: '🔥',
    category: 'wins',
    rarity: 'rare',
    condition: 'ชนะติดกัน 3 ครั้ง',
    maxProgress: 3,
  },
  {
    id: 'unstoppable_5',
    name: 'ไม่มีใครหยุดได้',
    desc: 'ชนะต่อเนื่อง 5 เกมรวด',
    icon: '⚡',
    category: 'wins',
    rarity: 'epic',
    condition: 'ชนะติดกัน 5 ครั้ง',
    maxProgress: 5,
  },
  {
    id: 'champion_10',
    name: 'แชมเปี้ยนไร้พ่าย',
    desc: 'ชนะเกมสะสมครบ 10 ครั้ง',
    icon: '🌟',
    category: 'wins',
    rarity: 'epic',
    condition: 'ชนะรวม 10 เกม',
    maxProgress: 10,
  },
  {
    id: 'grandmaster_25',
    name: 'ตำนานแห่ง DuoPlay',
    desc: 'ชนะเกมสะสมครบ 25 ครั้ง',
    icon: '💎',
    category: 'wins',
    rarity: 'legendary',
    condition: 'ชนะรวม 25 เกม',
    maxProgress: 25,
  },

  // ─── Social & Room ───────────────────────────────────────────────────────
  {
    id: 'reaction_spammer',
    name: 'หัวใจเต้นรัว',
    desc: 'ส่ง Reaction อีโมจิดิ้นระหว่างเล่นครบ 20 ครั้ง',
    icon: '💬',
    category: 'social',
    rarity: 'common',
    condition: 'กดส่ง Reaction 20 ครั้ง',
    maxProgress: 20,
  },
  {
    id: 'host_leader',
    name: 'เจ้าบ้านใจดี',
    desc: 'สร้างห้องและเป็น Host ให้เพื่อนเล่นครบ 5 ครั้ง',
    icon: '🏠',
    category: 'social',
    rarity: 'rare',
    condition: 'สร้างห้อง 5 ครั้ง',
    maxProgress: 5,
  },
  {
    id: 'room_hopper',
    name: 'แขกรับเชิญ VIP',
    desc: 'เข้าร่วมห้องของเพื่อนผ่านรหัสหรือ QR Code ครบ 5 ครั้ง',
    icon: '🚪',
    category: 'social',
    rarity: 'rare',
    condition: 'เข้าร่วมห้อง 5 ครั้ง',
    maxProgress: 5,
  },
  {
    id: 'custom_creator',
    name: 'ผู้สร้างสรรค์เกม',
    desc: 'สร้าง Custom Game ของตัวเองขึ้นมาสำเร็จ 1 เกม',
    icon: '🛠️',
    category: 'social',
    rarity: 'rare',
    condition: 'สร้าง Custom Game 1 เกม',
    maxProgress: 1,
  },

  // ─── Game Night & Special ────────────────────────────────────────────────
  {
    id: 'game_night_survivor',
    name: 'ผู้พิชิต Game Night',
    desc: 'เล่นซีรีส์ Game Night 3-5 เกมจนจบสมบูรณ์',
    icon: '🎉',
    category: 'special',
    rarity: 'rare',
    condition: 'เล่นจบ Game Night 1 ครั้ง',
    maxProgress: 1,
  },
  {
    id: 'game_night_champion',
    name: 'ราชาแห่งค่ำคืน',
    desc: 'คว้าอันดับ 1 ในตารางคะแนนสะสมรวม Game Night',
    icon: '🥇',
    category: 'special',
    rarity: 'legendary',
    condition: 'ชนะ Game Night อันดับ 1',
    maxProgress: 1,
  },
  {
    id: 'werewolf_alpha',
    name: 'เจ้าป่าหมาป่า',
    desc: 'เล่นเกม Werewolf และทีมหมาป่าได้รับชัยชนะ',
    icon: '🐺',
    category: 'special',
    rarity: 'epic',
    condition: 'ชนะในเกม Werewolf',
    maxProgress: 1,
  },
  {
    id: 'draw_picasso',
    name: 'ปิกัสโซ่กลับชาติมาเกิด',
    desc: 'ชนะเกม Draw & Guess',
    icon: '🎨',
    category: 'special',
    rarity: 'rare',
    condition: 'ชนะ Draw & Guess',
    maxProgress: 1,
  },
  {
    id: 'mind_reader',
    name: 'ใจตรงกันเป๊ะ',
    desc: 'ตอบตรงกับเพื่อนใน This or That หรือ Guess My Answer',
    icon: '💕',
    category: 'special',
    rarity: 'common',
    condition: 'คำตอบตรงกัน',
    maxProgress: 1,
  },
  {
    id: 'speed_demon',
    name: 'ไวปานสายฟ้า',
    desc: 'ชนะเกม Reaction Duel หรือ RPS Duel',
    icon: '⚡',
    category: 'special',
    rarity: 'rare',
    condition: 'ชนะ Duel ความเร็ว',
    maxProgress: 1,
  },
];

const ACHIEVEMENTS_KEY = 'duoplay_achievements';
const STATS_COUNTER_KEY = 'duoplay_stats_counters';
let memoryUnlocked: Record<string, UnlockedAchievement> = {};
let memoryCounters: StatsCounters = {
  reactionsSent: 0,
  roomsHosted: 0,
  roomsJoined: 0,
  customGamesCreated: 0,
  gameNightsFinished: 0,
  gameNightsWon: 0,
};

export const achievementService = {
  getUnlocked(): Record<string, UnlockedAchievement> {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(ACHIEVEMENTS_KEY);
        return raw ? JSON.parse(raw) : {};
      }
    } catch {}
    return memoryUnlocked;
  },

  getCounters(): StatsCounters {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STATS_COUNTER_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {}
    return memoryCounters;
  },

  incrementCounter(key: keyof StatsCounters, amount = 1): StatsCounters {
    const counters = this.getCounters();
    counters[key] = (counters[key] || 0) + amount;
    memoryCounters = counters;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STATS_COUNTER_KEY, JSON.stringify(counters));
      }
    } catch {}
    this.checkAll();
    return counters;
  },

  unlock(id: string): boolean {
    const unlocked = this.getUnlocked();
    if (unlocked[id]) return false; // Already unlocked

    const achievement = ACHIEVEMENTS.find((a) => a.id === id);
    if (!achievement) return false;

    unlocked[id] = {
      id,
      unlockedAt: Date.now(),
    };
    memoryUnlocked = unlocked;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(unlocked));
      }
    } catch {}

    sound.playSuccess();
    toast.success(`🏆 ปลดล็อกความสำเร็จ: ${achievement.name}!`, {
      icon: achievement.icon,
      duration: 4500,
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_achievement_unlocked', { detail: achievement }));
    }
    return true;
  },

  checkAll() {
    // Read Profile Stats
    let profile = { gamesPlayed: 0, wins: 0, winStreak: 0 };
    try {
      const raw = localStorage.getItem('duoplay_guest_profile');
      if (raw) profile = JSON.parse(raw);
    } catch {}

    const counters = this.getCounters();

    // 1. Games Played
    if (profile.gamesPlayed >= 1) this.unlock('first_match');
    if (profile.gamesPlayed >= 5) this.unlock('party_starter');
    if (profile.gamesPlayed >= 20) this.unlock('game_master');
    if (profile.gamesPlayed >= 50) this.unlock('marathoner');

    // Night owl (Midnight to 5 AM)
    const hour = new Date().getHours();
    if (profile.gamesPlayed >= 1 && hour >= 0 && hour < 5) {
      this.unlock('night_owl');
    }

    // 2. Wins & Streaks
    if (profile.wins >= 1) this.unlock('first_win');
    if (profile.winStreak >= 3) this.unlock('streak_3');
    if (profile.winStreak >= 5) this.unlock('unstoppable_5');
    if (profile.wins >= 10) this.unlock('champion_10');
    if (profile.wins >= 25) this.unlock('grandmaster_25');

    // 3. Social & Counters
    if (counters.reactionsSent >= 20) this.unlock('reaction_spammer');
    if (counters.roomsHosted >= 5) this.unlock('host_leader');
    if (counters.roomsJoined >= 5) this.unlock('room_hopper');
    if (counters.customGamesCreated >= 1) this.unlock('custom_creator');
    if (counters.gameNightsFinished >= 1) this.unlock('game_night_survivor');
    if (counters.gameNightsWon >= 1) this.unlock('game_night_champion');
  },

  getAchievementProgress(achievement: Achievement): { current: number; max: number; isUnlocked: boolean } {
    const unlocked = this.getUnlocked();
    const isUnlocked = Boolean(unlocked[achievement.id]);

    let profile = { gamesPlayed: 0, wins: 0, winStreak: 0 };
    try {
      const raw = localStorage.getItem('duoplay_guest_profile');
      if (raw) profile = JSON.parse(raw);
    } catch {}

    const counters = this.getCounters();

    let current = 0;
    switch (achievement.id) {
      case 'first_match':
      case 'party_starter':
      case 'game_master':
      case 'marathoner':
        current = profile.gamesPlayed;
        break;
      case 'first_win':
      case 'champion_10':
      case 'grandmaster_25':
        current = profile.wins;
        break;
      case 'streak_3':
      case 'unstoppable_5':
        current = profile.winStreak;
        break;
      case 'reaction_spammer':
        current = counters.reactionsSent;
        break;
      case 'host_leader':
        current = counters.roomsHosted;
        break;
      case 'room_hopper':
        current = counters.roomsJoined;
        break;
      case 'custom_creator':
        current = counters.customGamesCreated;
        break;
      case 'game_night_survivor':
        current = counters.gameNightsFinished;
        break;
      case 'game_night_champion':
        current = counters.gameNightsWon;
        break;
      default:
        current = isUnlocked ? 1 : 0;
    }

    return {
      current: Math.min(current, achievement.maxProgress),
      max: achievement.maxProgress,
      isUnlocked,
    };
  },
};
