import { sound } from '../utils/sound';

export interface RecentPlayerEntry {
  playerId: string;
  name: string;
  avatar: string;
  level: number;
  lastGameName: string;
  lastPlayedAt: number;
}

const RECENT_PLAYERS_KEY = 'duoplay_recent_players';
let memoryRecentPlayers: RecentPlayerEntry[] = [];

export const playerSocialService = {
  getRecentPlayers(): RecentPlayerEntry[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(RECENT_PLAYERS_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryRecentPlayers;
  },

  addRecentPlayer(player: { playerId: string; name: string; avatar?: string }, gameName = 'Party Game'): void {
    if (!player.name) return;
    const currentList = this.getRecentPlayers();
    const filtered = currentList.filter((p) => p.name !== player.name);

    const entry: RecentPlayerEntry = {
      playerId: player.playerId,
      name: player.name,
      avatar: player.avatar || '🐱',
      level: 1,
      lastGameName: gameName,
      lastPlayedAt: Date.now(),
    };

    const updated = [entry, ...filtered].slice(0, 20);
    memoryRecentPlayers = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(RECENT_PLAYERS_KEY, JSON.stringify(updated));
      }
    } catch {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_recent_players_updated', { detail: updated }));
    }
  },
};
