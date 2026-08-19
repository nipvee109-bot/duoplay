import { LocalRoomService } from './LocalRoomService';
import { FirebaseRoomService } from './FirebaseRoomService';
import type { IRoomService } from './RoomService';

let instance: IRoomService | null = null;

export function getRoomService(): IRoomService {
  if (!instance) {
    const hasFirebase = typeof import.meta !== 'undefined' && Boolean((import.meta as any)?.env?.VITE_FIREBASE_API_KEY);
    instance = hasFirebase ? new FirebaseRoomService() : new LocalRoomService();
  }
  return instance;
}
