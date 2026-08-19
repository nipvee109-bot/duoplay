// DuoPlay User Feedback Service
// Collects anonymous player feedback, bug reports, and UX suggestions privacy-by-design

import { analytics } from './analyticsService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface UserFeedback {
  id: string;
  category: 'bug' | 'gameplay' | 'ux' | 'performance' | 'feature_request' | 'other';
  message: string;
  gameId?: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  browser: string;
  appVersion: string;
  timestamp: number;
  anonymousSessionId: string;
}

const FEEDBACK_STORAGE_KEY = 'duoplay_user_feedback';

function getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w < 640) return 'mobile';
  if (w < 1024) return 'tablet';
  return 'desktop';
}

function getBrowserName(): string {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent;
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Safari')) return 'Safari';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Edge')) return 'Edge';
  return 'Browser';
}

export const feedbackService = {
  getStoredFeedback(): UserFeedback[] {
    try {
      const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  async submitFeedback(
    category: UserFeedback['category'],
    message: string,
    gameId?: string
  ): Promise<boolean> {
    if (!message || message.trim().length < 3) {
      toast.error('กรุณาระบุข้อความอย่างน้อย 3 ตัวอักษร');
      return false;
    }

    let sessionId = localStorage.getItem('duoplay_session_id');
    if (!sessionId) {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      localStorage.setItem('duoplay_session_id', sessionId);
    }

    const feedback: UserFeedback = {
      id: `fb_${Date.now()}`,
      category,
      message: message.trim(),
      gameId: gameId || undefined,
      deviceType: getDeviceType(),
      browser: getBrowserName(),
      appVersion: '1.0.0',
      timestamp: Date.now(),
      anonymousSessionId: sessionId,
    };

    // 1. Save to local storage
    try {
      const existing = this.getStoredFeedback();
      const updated = [feedback, ...existing].slice(0, 30);
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(updated));
    } catch {}

    // 2. Sync to Firebase if configured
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
        await set(ref(db, `feedback/${feedback.id}`), feedback);
      }
    } catch {}

    sound.playSuccess();
    toast.success('ขอบคุณสำหรับข้อเสนอแนะ! ทีมงานจะนำไปพัฒนาต่อ 💖');
    analytics.track('FEEDBACK_SUBMITTED' as any, { category, gameId });
    return true;
  },
};
