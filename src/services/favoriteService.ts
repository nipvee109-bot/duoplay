import { sound } from '../utils/sound';
import { haptic } from './hapticService';

const FAVORITES_KEY = 'duoplay_favorites';
let memoryFavorites: string[] = [];

export const favoriteService = {
  getFavorites(): string[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(FAVORITES_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryFavorites;
  },

  isFavorite(gameId: string): boolean {
    const list = this.getFavorites();
    return list.includes(gameId);
  },

  addFavorite(gameId: string): string[] {
    const list = this.getFavorites();
    if (!list.includes(gameId)) {
      const updated = [gameId, ...list];
      memoryFavorites = updated;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
        }
      } catch {}
      sound.playClick();
      haptic.trigger('light');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_favorites_updated', { detail: updated }));
      }
      return updated;
    }
    return list;
  },

  removeFavorite(gameId: string): string[] {
    const list = this.getFavorites();
    const updated = list.filter((id) => id !== gameId);
    memoryFavorites = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
      }
    } catch {}
    sound.playClick();
    haptic.trigger('light');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_favorites_updated', { detail: updated }));
    }
    return updated;
  },

  toggleFavorite(gameId: string): boolean {
    if (this.isFavorite(gameId)) {
      this.removeFavorite(gameId);
      return false;
    } else {
      this.addFavorite(gameId);
      return true;
    }
  },
};
