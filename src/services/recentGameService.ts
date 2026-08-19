const RECENT_GAMES_KEY = 'duoplay_recent_played';
const MAX_RECENT = 10;
let memoryRecents: string[] = [];

export const recentGameService = {
  getRecentGames(): string[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(RECENT_GAMES_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryRecents;
  },

  addRecentGame(gameId: string): string[] {
    if (!gameId) return this.getRecentGames();
    const list = this.getRecentGames().filter((id) => id !== gameId);
    const updated = [gameId, ...list].slice(0, MAX_RECENT);
    memoryRecents = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(RECENT_GAMES_KEY, JSON.stringify(updated));
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_recent_updated', { detail: updated }));
    }
    return updated;
  },

  clearRecentGames(): void {
    memoryRecents = [];
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(RECENT_GAMES_KEY);
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_recent_updated', { detail: [] }));
    }
  },
};
