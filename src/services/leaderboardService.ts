import { profileService, GuestProfile } from './profileService';

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: string;
  level: number;
  score: number;
  badge?: string;
  isMe?: boolean;
}

export type LeaderboardCategory = 'xp' | 'streak' | 'games' | 'wins';
export type LeaderboardTimeframe = 'daily' | 'weekly' | 'all';

export const leaderboardService = {
  getLeaderboard(category: LeaderboardCategory = 'xp', timeframe: LeaderboardTimeframe = 'all'): {
    topPlayers: LeaderboardEntry[];
    myRank: LeaderboardEntry;
  } {
    const myProfile = profileService.getProfile();
    const myLevel = profileService.getLevelInfo(myProfile).level;

    let myScore = myProfile.totalXp || 120;
    if (category === 'streak') myScore = myProfile.winStreak || 1;
    if (category === 'games') myScore = myProfile.gamesPlayed || 1;
    if (category === 'wins') myScore = myProfile.wins || 1;

    // Curated benchmark community leaderboard entries
    const benchmarkPlayers = [
      { name: 'บาสสตาร์ 🌟', avatar: '🦁', level: 28, xp: 4850, streak: 14, games: 160, wins: 112, badge: '👑 DuoPlay Legend' },
      { name: 'ปลายฟ้า 🌸', avatar: '🐱', level: 24, xp: 3920, streak: 11, games: 135, wins: 89, badge: '🏆 Game Master' },
      { name: 'ต้นข้าว 🌾', avatar: '🐼', level: 21, xp: 3250, streak: 9, games: 110, wins: 72, badge: '🔥 Party King' },
      { name: 'มิกซ์คูล 🚀', avatar: '🚀', level: 18, xp: 2680, streak: 8, games: 92, wins: 58, badge: '⚡ Speedster' },
      { name: 'แพรววา ✨', avatar: '🦄', level: 15, xp: 2100, streak: 6, games: 74, wins: 45, badge: '❤️ Couple Expert' },
      { name: 'ก้องภพ 🐺', avatar: '🐯', level: 14, xp: 1950, streak: 5, games: 65, wins: 38, badge: '🐺 Werewolf Master' },
      { name: 'นัทตี้ 🎨', avatar: '🦊', level: 12, xp: 1620, streak: 4, games: 54, wins: 30, badge: '🎨 Artist' },
    ];

    const entries: LeaderboardEntry[] = benchmarkPlayers.map((p, idx) => {
      let score = p.xp;
      if (category === 'streak') score = p.streak;
      if (category === 'games') score = p.games;
      if (category === 'wins') score = p.wins;

      return {
        rank: idx + 1,
        name: p.name,
        avatar: p.avatar,
        level: p.level,
        score,
        badge: p.badge,
      };
    });

    const myRankEntry: LeaderboardEntry = {
      rank: Math.min(entries.length + 1, 8),
      name: myProfile.name || 'คุณ',
      avatar: myProfile.avatar || '🐱',
      level: myLevel,
      score: myScore,
      isMe: true,
      badge: myLevel >= 10 ? '🔥 Party Player' : '🎮 New Player',
    };

    return {
      topPlayers: [...entries, myRankEntry].sort((a, b) => b.score - a.score).map((e, i) => ({ ...e, rank: i + 1 })),
      myRank: myRankEntry,
    };
  },
};
