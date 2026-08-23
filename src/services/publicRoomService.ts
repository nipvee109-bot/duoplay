import { analytics } from './analyticsService';
import { getGameDefinition } from '../games/gameDefinitions';

import { getSharedFirebase } from './firebaseClient';

export interface PublicRoomInfo {
  roomId: string;
  roomCode: string;
  gameId: string;
  gameName: string;
  hostName: string;
  hostAvatar?: string;
  playerCount: number;
  maxPlayers: number;
  status: 'waiting' | 'playing' | 'finished';
  isPublic: boolean;
  createdAt: number;
  updatedAt: number;
}

const PUBLIC_ROOMS_STORAGE_KEY = 'duoplay_public_rooms';
let memoryPublicRooms: PublicRoomInfo[] = [];

function getFirebaseClient() {
  return getSharedFirebase();
}

export function filterFreshRooms(rooms: PublicRoomInfo[]): PublicRoomInfo[] {
  const now = Date.now();
  const maxAge = 3 * 3600 * 1000; // 3 hours
  return rooms.filter((r) => {
    if (!r || !r.roomId || !r.roomCode || !r.hostName) return false;
    if (r.status === 'finished' || r.status === 'playing') return false;
    const age = now - (r.updatedAt || r.createdAt || 0);
    return age >= 0 && age < maxAge;
  }).sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

export const publicRoomService = {
  async publishRoom(info: Omit<PublicRoomInfo, 'isPublic' | 'updatedAt' | 'createdAt'>): Promise<void> {
    const rawGameId = (info.gameId || (info as any).gameType || 'spin-picker').toString();
    const gameDef = getGameDefinition(rawGameId as any);
    const roomEntry: PublicRoomInfo = {
      ...info,
      gameId: rawGameId,
      gameName: gameDef?.name || info.gameName || rawGameId || 'เกมปาร์ตี้',
      hostName: (info.hostName || 'ผู้เล่น').toString(),
      playerCount: info.playerCount || 1,
      maxPlayers: info.maxPlayers || gameDef?.maxPlayers || 8,
      status: info.status || 'waiting',
      isPublic: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Save in local memory/cache
    this.saveLocalPublicRoom(roomEntry);

    // Sync to Firebase
    try {
      const fb = await getFirebaseClient();
      if (fb) {
        await fb.set(fb.ref(fb.db, `publicRooms/${info.roomId}`), JSON.parse(JSON.stringify(roomEntry)));
      }
    } catch (err) {
      console.warn('Firebase publishRoom error:', err);
    }

    analytics.track('PUBLIC_ROOM_CREATED', { roomId: info.roomId, gameId: roomEntry.gameId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_public_rooms_updated'));
    }
  },

  async updateRoomStatus(roomId: string, updates: Partial<PublicRoomInfo>): Promise<void> {
    const payload = {
      ...updates,
      updatedAt: Date.now(),
    };

    // Update local
    const current = this.getLocalPublicRooms();
    const idx = current.findIndex((r) => r.roomId === roomId);
    if (idx !== -1) {
      current[idx] = { ...current[idx], ...payload };
      this.setLocalPublicRooms(current);
    }

    // Update Firebase
    try {
      const fb = await getFirebaseClient();
      if (fb) {
        await fb.update(fb.ref(fb.db, `publicRooms/${roomId}`), payload);
      }
    } catch {}
  },

  async unpublishRoom(roomId: string): Promise<void> {
    try {
      const list = this.getLocalPublicRooms().filter((r) => r.roomId !== roomId);
      this.setLocalPublicRooms(list);
    } catch {}

    try {
      const fb = await getFirebaseClient();
      if (fb) {
        await fb.remove(fb.ref(fb.db, `publicRooms/${roomId}`));
      }
    } catch {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_public_rooms_updated'));
    }
  },

  async reconcilePublicRooms(candidateRooms?: PublicRoomInfo[]): Promise<PublicRoomInfo[]> {
    const fb = getFirebaseClient();
    if (!fb) return [];

    let roomsToAudit = candidateRooms;
    if (!roomsToAudit) {
      try {
        const snap = await fb.get(fb.ref(fb.db, 'publicRooms'));
        if (snap.exists()) {
          roomsToAudit = Object.values(snap.val());
        } else {
          return [];
        }
      } catch {
        return [];
      }
    }

    const validRooms: PublicRoomInfo[] = [];
    const now = Date.now();
    const maxAge = 3 * 3600 * 1000;

    for (const r of roomsToAudit) {
      if (!r || !r.roomId) continue;

      const age = now - (r.updatedAt || r.createdAt || 0);
      const isExpired = age >= maxAge || age < 0;
      const isFinishedOrPlaying = r.status === 'finished' || r.status === 'playing';

      if (isExpired || isFinishedOrPlaying) {
        // Asynchronously unpublish stale/playing/finished room
        this.unpublishRoom(r.roomId).catch(() => {});
        continue;
      }

      // Check if parent room exists and is waiting
      try {
        const roomSnap = await fb.get(fb.ref(fb.db, `rooms/${r.roomId}`));
        if (!roomSnap.exists()) {
          // Parent room deleted / no longer exists -> unpublish public reference
          this.unpublishRoom(r.roomId).catch(() => {});
          continue;
        }

        const roomVal = roomSnap.val();
        if (roomVal.status !== 'waiting') {
          // Room is playing or finished -> unpublish from public listing
          this.unpublishRoom(r.roomId).catch(() => {});
          continue;
        }

        validRooms.push(r);
      } catch {
        // On transient error, keep if fresh
        validRooms.push(r);
      }
    }

    const sorted = filterFreshRooms(validRooms);
    this.setLocalPublicRooms(sorted);
    return sorted;
  },

  async getPublicRooms(): Promise<PublicRoomInfo[]> {
    // Fetch from Firebase first and reconcile
    try {
      const fb = await getFirebaseClient();
      if (fb) {
        const snapshot = await fb.get(fb.ref(fb.db, 'publicRooms'));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const rooms: PublicRoomInfo[] = Object.values(data);
          return await this.reconcilePublicRooms(rooms);
        }
      }
    } catch {}

    // Fallback to local
    return filterFreshRooms(this.getLocalPublicRooms());
  },

  subscribePublicRooms(callback: (rooms: PublicRoomInfo[]) => void): () => void {
    let activeUnsub: (() => void) | null = null;

    try {
      const fb = getFirebaseClient();
      if (fb) {
        const pubRef = fb.ref(fb.db, 'publicRooms');
        const listener = (snapshot: any) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            const rooms: PublicRoomInfo[] = Object.values(data);
            const fresh = filterFreshRooms(rooms);
            this.setLocalPublicRooms(fresh);
            callback(fresh);

            // Asynchronously self-heal any dead/finished rooms
            this.reconcilePublicRooms(rooms).catch(() => {});
          } else {
            this.setLocalPublicRooms([]);
            callback([]);
          }
        };
        fb.onValue(pubRef, listener);
        activeUnsub = () => fb.off(pubRef, 'value', listener);
      }
    } catch (err) {
      console.warn('[PUBLIC_ROOM] subscribe error:', err);
    }

    return () => {
      if (activeUnsub) activeUnsub();
    };
  },

  getLocalPublicRooms(): PublicRoomInfo[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(PUBLIC_ROOMS_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {}
    return memoryPublicRooms;
  },

  setLocalPublicRooms(rooms: PublicRoomInfo[]): void {
    memoryPublicRooms = rooms;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PUBLIC_ROOMS_STORAGE_KEY, JSON.stringify(rooms));
      }
    } catch {}
  },

  saveLocalPublicRoom(room: PublicRoomInfo): void {
    const list = this.getLocalPublicRooms().filter((r) => r.roomId !== room.roomId);
    const updated = [room, ...list].slice(0, 50);
    this.setLocalPublicRooms(updated);
  },
};
