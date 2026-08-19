import { profileService } from './profileService';
import { analytics } from './analyticsService';

export type PresenceStatus = 'online' | 'in_lobby' | 'in_game' | 'offline';

export interface PlayerPresence {
  playerId: string;
  name: string;
  avatar: string;
  status: PresenceStatus;
  lastSeen: number;
  roomId?: string;
  gameId?: string;
}

const PRESENCE_KEY = 'duoplay_presence_state';

class PresenceService {
  private currentStatus: PresenceStatus = 'online';
  private currentRoomId?: string;
  private currentGameId?: string;
  private heartbeatInterval?: any;

  init() {
    this.setStatus('online');

    // Heartbeat every 30s
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.setStatus('offline'));
      window.addEventListener('focus', () => this.setStatus(this.currentStatus === 'offline' ? 'online' : this.currentStatus));
      window.addEventListener('blur', () => {
        // keep online or switch to away
      });

      this.heartbeatInterval = setInterval(() => {
        this.syncPresence();
      }, 30000);
    }
  }

  setStatus(status: PresenceStatus, roomId?: string, gameId?: string) {
    this.currentStatus = status;
    this.currentRoomId = roomId;
    this.currentGameId = gameId;
    this.syncPresence();
  }

  private async syncPresence() {
    const profile = profileService.getProfile();
    const playerId = profile.name || 'player';

    const presence: PlayerPresence = {
      playerId,
      name: profile.name || 'ผู้เล่น',
      avatar: profile.avatar || '🐱',
      status: this.currentStatus,
      lastSeen: Date.now(),
      roomId: this.currentRoomId,
      gameId: this.currentGameId,
    };

    try {
      localStorage.setItem(PRESENCE_KEY, JSON.stringify(presence));
    } catch {}

    // Sync to Firebase if configured
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, set, onDisconnect } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        const playerKey = encodeURIComponent(playerId.replace(/[.#$[\]]/g, '_'));
        const presenceRef = ref(db, `presence/${playerKey}`);

        await set(presenceRef, presence);
        onDisconnect(presenceRef).set({
          ...presence,
          status: 'offline',
          lastSeen: Date.now(),
        });
      }
    } catch {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_presence_changed', { detail: presence }));
    }
  }

  getCurrentPresence(): PlayerPresence {
    const profile = profileService.getProfile();
    return {
      playerId: profile.name || 'player',
      name: profile.name || 'ผู้เล่น',
      avatar: profile.avatar || '🐱',
      status: this.currentStatus,
      lastSeen: Date.now(),
      roomId: this.currentRoomId,
      gameId: this.currentGameId,
    };
  }
}

export const presenceService = new PresenceService();
presenceService.init();
