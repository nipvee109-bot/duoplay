/**
 * DUOPLAY RUNTIME DEBUG TRACER (PHASE 93.4)
 *
 * Realtime on-screen telemetry for PC + Mobile Room Join & Invite diagnostic.
 */

export interface DebugStepEvent {
  id: number;
  time: string;
  type: string;
  message: string;
  status?: 'SUCCESS' | 'FAIL' | 'INFO' | 'WARN';
}

export interface DebugTracerState {
  service: string;
  firebaseProject: string;
  authUid: string;
  profileUserId: string;
  playerId: string;
  roomId: string;
  roomCode: string;
  currentRoomId: string;
  currentRoomCode: string;
  targetRoomId: string;
  targetRoomCode: string;
  joinedRoomId: string;
  joinedRoomCode: string;
  roomStatus: string;
  currentRoute: string;
  roomStoreStatus: string;
  membership: 'pending' | 'confirmed' | 'missing' | 'none';
  playerExists: boolean;
  roomRead: boolean;
  playerWrite: boolean;
  joinResult: 'idle' | 'loading' | 'success' | 'failed';
  errorCode: string;
  errorMessage: string;
  publicRoomExists: boolean;
  publicRoomCount: number;
  buildVersion: string;
  host: string;
  port: string;
  events: DebugStepEvent[];
}

export const BUILD_VERSION = '2026.08.22-v93.9';

let eventCounter = 1;
const listeners = new Set<(state: DebugTracerState) => void>();

const currentState: DebugTracerState = {
  service: 'FirebaseRoomService',
  firebaseProject: 'time-banana',
  authUid: 'anonymous',
  profileUserId: 'none',
  playerId: 'none',
  roomId: 'none',
  roomCode: 'none',
  currentRoomId: 'none',
  currentRoomCode: 'none',
  targetRoomId: 'none',
  targetRoomCode: 'none',
  joinedRoomId: 'none',
  joinedRoomCode: 'none',
  roomStatus: 'none',
  currentRoute: typeof window !== 'undefined' ? window.location.pathname : '/',
  roomStoreStatus: 'null',
  membership: 'none',
  playerExists: false,
  roomRead: false,
  playerWrite: false,
  joinResult: 'idle',
  errorCode: '',
  errorMessage: '',
  publicRoomExists: false,
  publicRoomCount: 0,
  buildVersion: BUILD_VERSION,
  host: typeof window !== 'undefined' ? window.location.hostname : 'localhost',
  port: typeof window !== 'undefined' ? window.location.port || '80' : '5173',
  events: [],
};

function formatTime(): string {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}

function notify() {
  for (const listener of listeners) {
    listener({ ...currentState, events: [...currentState.events] });
  }
}

export const debugTracer = {
  getState(): DebugTracerState {
    return { ...currentState, events: [...currentState.events] };
  },

  update(partial: Partial<DebugTracerState>) {
    Object.assign(currentState, partial);
    notify();
  },

  recordEvent(type: string, message: string, status: 'SUCCESS' | 'FAIL' | 'INFO' | 'WARN' = 'INFO') {
    const event: DebugStepEvent = {
      id: eventCounter++,
      time: formatTime(),
      type,
      message,
      status,
    };
    currentState.events = [event, ...currentState.events].slice(0, 15);
    notify();
  },

  subscribe(callback: (state: DebugTracerState) => void): () => void {
    listeners.add(callback);
    callback(this.getState());
    return () => {
      listeners.delete(callback);
    };
  },
};
