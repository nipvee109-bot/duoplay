import { sound } from '../utils/sound';
import { analytics } from './analyticsService';
import toast from 'react-hot-toast';

export interface PlayerReport {
  id: string;
  targetPlayerId: string;
  reporterName: string;
  reason: 'spam' | 'offensive' | 'harassment' | 'inappropriate_name' | 'other';
  details?: string;
  timestamp: number;
}

const BLOCKED_STORAGE_KEY = 'duoplay_blocked_players';
const REPORTS_STORAGE_KEY = 'duoplay_player_reports';
let memoryBlocked: string[] = [];
let memoryReports: PlayerReport[] = [];

export const reportService = {
  getBlockedPlayers(): string[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(BLOCKED_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryBlocked;
  },

  isBlocked(playerId: string): boolean {
    return this.getBlockedPlayers().includes(playerId);
  },

  blockPlayer(playerId: string): void {
    const list = this.getBlockedPlayers();
    if (!list.includes(playerId)) {
      const updated = [...list, playerId];
      memoryBlocked = updated;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(updated));
        }
      } catch {}
      toast.success('บล็อกผู้เล่นนี้แล้ว คุณจะไม่เห็นข้อความหรือคำท้าจากผู้เล่นนี้ 🚫');
      analytics.track('PLAYER_BLOCKED', { targetPlayerId: playerId });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_blocked_updated', { detail: updated }));
      }
    }
  },

  unblockPlayer(playerId: string): void {
    const list = this.getBlockedPlayers().filter((id) => id !== playerId);
    memoryBlocked = list;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(BLOCKED_STORAGE_KEY, JSON.stringify(list));
      }
    } catch {}
    toast.success('ปลดบล็อกผู้เล่นแล้ว 🔓');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_blocked_updated', { detail: list }));
    }
  },

  async reportPlayer(
    targetPlayerId: string,
    reason: 'spam' | 'offensive' | 'harassment' | 'inappropriate_name' | 'other',
    details = ''
  ): Promise<void> {
    let reporter = 'guest';
    try {
      if (typeof localStorage !== 'undefined') {
        reporter = localStorage.getItem('duoplay_player_name') || 'guest';
      }
    } catch {}

    const report: PlayerReport = {
      id: `rep_${Date.now()}`,
      targetPlayerId,
      reporterName: reporter,
      reason,
      details,
      timestamp: Date.now(),
    };

    // Save locally
    const existing = memoryReports;
    memoryReports = [report, ...existing].slice(0, 50);
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
        const list = raw ? JSON.parse(raw) : [];
        localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify([report, ...list].slice(0, 50)));
      }
    } catch {}

    // Sync to Firebase if configured
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, set } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        await set(ref(db, `reports/${report.id}`), report);
      }
    } catch {}

    sound.playSuccess();
    toast.success('ส่งรายงานผู้เล่นเรียบร้อยแล้ว ทีมงานจะตรวจสอบความปลอดภัย 🛡️');
    analytics.track('PLAYER_REPORTED', { targetPlayerId, reason });
  },
};
