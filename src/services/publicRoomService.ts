import { analytics } from './analyticsService';
import { getGameDefinition } from '../games/gameDefinitions';

export interface PublicRoomInfo {
  roomId: string;
  roomCode: string;
  gameId: string;
  gameName: string;
  hostName: string;
  hostAvatar?: string;
  playerCount: number;
  maxPlayers: number;
  status: 'waiting' | 'playing';
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
}

const PUBLIC_ROOMS_STORAGE_KEY = 'duoplay_public_rooms';

export const publicRoomService = {
  async publishRoom(info: Omit<PublicRoomInfo, 'isPublic' | 'updatedAt' | 'createdAt'>): Promise<void> {
    const gameDef = getGameDefinition(info.gameId as any);
    const roomEntry: PublicRoomInfo = {
      ...info,
      gameName: gameDef?.name || info.gameId,
      isPublic: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Save in local cache
    this.saveLocalPublicRoom(roomEntry);

    // Sync to Firebase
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
        await set(ref(db, `publicRooms/${info.roomId}`), roomEntry);
      }
    } catch {}

    analytics.track('PUBLIC_ROOM_CREATED', { roomId: info.roomId, gameId: info.gameId });
  },

  async unpublishRoom(roomId: string): Promise<void> {
    try {
      const raw = localStorage.getItem(PUBLIC_ROOMS_STORAGE_KEY);
      const list: PublicRoomInfo[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem(PUBLIC_ROOMS_STORAGE_KEY, JSON.stringify(list.filter((r) => r.roomId !== roomId)));
    } catch {}

    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, remove } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        await remove(ref(db, `publicRooms/${roomId}`));
      }
    } catch {}
  },

  async getPublicRooms(): Promise<PublicRoomInfo[]> {
    // Fetch from Firebase first
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, get } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        const snapshot = await get(ref(db, 'publicRooms'));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const rooms: PublicRoomInfo[] = Object.values(data);
          // Filter out rooms older than 3 hours
          const fresh = rooms.filter((r) => Date.now() - (r.updatedAt || r.createdAt) < 3 * 3600 * 1000);
          return fresh.sort((a, b) => b.updatedAt - a.updatedAt);
        }
      }
    } catch {}

    // Fallback to local
    try {
      const raw = localStorage.getItem(PUBLIC_ROOMS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveLocalPublicRoom(room: PublicRoomInfo): void {
    try {
      const raw = localStorage.getItem(PUBLIC_ROOMS_STORAGE_KEY);
      const list: PublicRoomInfo[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((r) => r.roomId !== room.roomId);
      localStorage.setItem(PUBLIC_ROOMS_STORAGE_KEY, JSON.stringify([room, ...filtered].slice(0, 30)));
    } catch {}
  },
};
