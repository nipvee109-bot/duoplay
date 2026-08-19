import { sound } from '../utils/sound';

export interface InAppNotification {
  id: string;
  type: 'invite' | 'challenge' | 'achievement' | 'level_up' | 'friend_request' | 'system';
  title: string;
  message: string;
  icon?: string;
  link?: string;
  read: boolean;
  createdAt: number;
}

const NOTIFICATIONS_STORAGE_KEY = 'duoplay_notifications';
let memoryNotifications: InAppNotification[] = [];

export const notificationService = {
  getNotifications(): InAppNotification[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryNotifications;
  },

  addNotification(notif: Omit<InAppNotification, 'id' | 'read' | 'createdAt'>): InAppNotification {
    const item: InAppNotification = {
      ...notif,
      id: `notif_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      read: false,
      createdAt: Date.now(),
    };

    const current = this.getNotifications();
    const updated = [item, ...current].slice(0, 30);
    memoryNotifications = updated;

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_notifications_updated', { detail: updated }));
    }
    return item;
  },

  getUnreadCount(): number {
    return this.getNotifications().filter((n) => !n.read).length;
  },

  markAsRead(id: string): void {
    const current = this.getNotifications();
    const updated = current.map((n) => (n.id === id ? { ...n, read: true } : n));
    memoryNotifications = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_notifications_updated', { detail: updated }));
    }
  },

  markAllAsRead(): void {
    const current = this.getNotifications();
    const updated = current.map((n) => ({ ...n, read: true }));
    memoryNotifications = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {}
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_notifications_updated', { detail: updated }));
    }
  },
};
