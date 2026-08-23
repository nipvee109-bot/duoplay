import { FirebaseRoomService } from './FirebaseRoomService';
import { LocalRoomService } from './LocalRoomService';
import type { IRoomService } from './RoomService';

let instance: IRoomService | null = null;

export function getRoomService(): IRoomService {
  if (!instance) {
    try {
      instance = new FirebaseRoomService();
      console.log(`[ROOM_SERVICE_INIT] service=FirebaseRoomService`);
    } catch (e) {
      console.warn(`[ROOM_SERVICE_INIT] Firebase initialization failed, falling back to LocalRoomService:`, e);
      instance = new LocalRoomService();
    }
  }
  return instance;
}

export function resetRoomServiceInstance(): void {
  instance = null;
}

