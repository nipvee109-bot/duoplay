import { analytics } from './analyticsService';
import toast from 'react-hot-toast';

export type ModerationActionType = 'warning' | 'mute' | 'ban' | 'unban';

export interface ModerationRecord {
  id: string;
  targetPlayerName: string;
  action: ModerationActionType;
  reason: string;
  durationMinutes?: number;
  timestamp: number;
}

const MODERATION_STORAGE_KEY = 'duoplay_moderation_logs';

export const moderationService = {
  getLogs(): ModerationRecord[] {
    try {
      const raw = localStorage.getItem(MODERATION_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  applyAction(targetPlayerName: string, action: ModerationActionType, reason: string, durationMinutes = 0): void {
    const record: ModerationRecord = {
      id: `mod_${Date.now()}`,
      targetPlayerName,
      action,
      reason,
      durationMinutes,
      timestamp: Date.now(),
    };

    try {
      const logs = this.getLogs();
      localStorage.setItem(MODERATION_STORAGE_KEY, JSON.stringify([record, ...logs].slice(0, 50)));
    } catch {}

    toast.success(`ดำเนินการ ${action.toUpperCase()} กับ ${targetPlayerName} สำเร็จ 🛡️`);
    analytics.track('MODERATION_WARNING', { targetPlayerName, action, reason });
  },
};
