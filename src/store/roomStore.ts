import { create } from 'zustand';
import type { Room, GameType, Question, ConnectionStatus, RoomSession, GameNightState } from '../types';
import { getRoomService } from '../services';
import { publicRoomService } from '../services/publicRoomService';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import toast from 'react-hot-toast';
import { debugTracer } from '../services/debugTracer';

const SESSION_KEY = 'duoplay_session';

// ============================================================
// ROOM FLOW TRACE — captures every room-changing operation
// ============================================================
function getShortStack(): string {
  try {
    const stack = new Error().stack || '';
    const lines = stack.split('\n').slice(2, 6).map(l => l.trim().replace(/^at /, ''));
    return lines.join(' ← ');
  } catch { return 'unknown'; }
}

function traceRoomFlow(operation: string, details: Record<string, any>) {
  const route = typeof window !== 'undefined' ? window.location.pathname : 'unknown';
  console.log(`%c[ROOM_FLOW] operation=${operation}`, 'color: #f59e0b; font-weight: bold;',
    `\n  timestamp=${Date.now()}`,
    `\n  route=${route}`,
    ...Object.entries(details).map(([k, v]) => `\n  ${k}=${v}`),
    `\n  callStack=${getShortStack()}`
  );
}

function traceRoomState(reason: string, beforeRoomId: string | null, afterRoomId: string | null, beforePlayerId: string | null, afterPlayerId: string | null) {
  if (beforeRoomId !== afterRoomId || beforePlayerId !== afterPlayerId) {
    console.log(`%c[ROOM_STATE] CHANGE reason=${reason}`, 'color: #ef4444; font-weight: bold;',
      `\n  beforeRoomId=${beforeRoomId || 'null'}`,
      `\n  afterRoomId=${afterRoomId || 'null'}`,
      `\n  beforePlayerId=${beforePlayerId || 'null'}`,
      `\n  afterPlayerId=${afterPlayerId || 'null'}`,
      `\n  callStack=${getShortStack()}`
    );
  }
}

function traceStorage(operation: string, key: string, roomId?: string, playerId?: string) {
  console.log(`[ROOM_STORAGE] operation=${operation} key=${key} roomId=${roomId || 'none'} playerId=${playerId || 'none'} callStack=${getShortStack()}`);
}

// Post-join corruption guard
let _expectedActiveRoomId: string | null = null;
let _corruptionGuardTimer: ReturnType<typeof setTimeout> | null = null;

function setCorruptionGuard(roomId: string) {
  _expectedActiveRoomId = roomId;
  if (_corruptionGuardTimer) clearTimeout(_corruptionGuardTimer);
  _corruptionGuardTimer = setTimeout(() => {
    _expectedActiveRoomId = null;
    _corruptionGuardTimer = null;
  }, 10000);
}

function checkCorruption(currentRoomId: string | null, operation: string) {
  if (_expectedActiveRoomId && currentRoomId !== _expectedActiveRoomId) {
    console.error(`%c[ROOM_CORRUPTION]`, 'color: #dc2626; font-weight: bold; font-size: 16px;',
      `\n  expected=${_expectedActiveRoomId}`,
      `\n  actual=${currentRoomId || 'null'}`,
      `\n  operation=${operation}`,
      `\n  caller=${getShortStack()}`
    );
  }
}

// ============================================================

interface RoomStore {
  room: Room | null;
  playerId: string | null;
  isHost: boolean;
  loading: boolean;
  isRestoring: boolean;
  error: string | null;
  connectionStatus: ConnectionStatus;

  createRoom: (hostName: string, gameType: GameType) => Promise<{ room: Room; playerId: string }>;
  joinRoom: (code: string, name: string) => Promise<{ room: Room; playerId: string }>;
  leaveRoom: () => Promise<void>;
  setReady: (ready: boolean) => Promise<void>;
  startGame: () => Promise<void>;
  submitAnswer: (answer: string) => Promise<void>;
  revealAnswers: (revealedAnswer?: string) => Promise<void>;
  nextRound: (question: Question) => Promise<void>;
  finishGame: () => Promise<void>;
  updateScores: (scores: Record<string, number>) => Promise<void>;
  selectGame: (gameType: GameType) => Promise<void>;
  returnToLobby: () => Promise<void>;
  playAgain: () => Promise<void>;
  randomNextGame: () => Promise<GameType>;
  setScoreMode: (mode: 'per_game' | 'party_total') => Promise<void>;
  startGameNight: (totalGames: number, category?: string) => Promise<void>;
  advanceGameNight: () => Promise<void>;
  finishGameNight: () => Promise<void>;
  clearError: () => void;
  subscribe: (roomId: string, playerId: string) => void;
  restoreSession: () => Promise<boolean>;
  setConnectionStatus: (status: ConnectionStatus) => void;
  updatePlayerName: (newName: string) => Promise<void>;
}

// Session Helpers
function saveSession(room: Room, playerId: string, playerName: string) {
  try {
    if (typeof localStorage !== 'undefined') {
      const session: RoomSession = {
        roomId: room.roomId,
        roomCode: room.roomCode,
        playerId,
        playerName,
        joinedAt: room.players[playerId]?.joinedAt || Date.now(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      traceStorage('SAVE', SESSION_KEY, room.roomId, playerId);
    }
  } catch {}
}

function clearSession() {
  traceStorage('CLEAR', SESSION_KEY);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(SESSION_KEY);
      // Also clear LocalRoomService ghost data to prevent stale local rooms
      // from causing activeService to be permanently replaced on next restore
      localStorage.removeItem('duoplay_rooms');
      traceStorage('CLEAR', 'duoplay_rooms');
    }
  } catch {}
}

function getStoredSession(): RoomSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useRoomStore = create<RoomStore>((set, get) => {
  let unsubscribe: (() => void) | null = null;
  let activeService = getRoomService();
  let lastHostId: string | null = null;
  let isJoiningTargetRoom = false;
  let currentSubscribedRoomId: string | null = null;

  // Traced set() wrapper — intercepts all room state changes
  const tracedSet = (updates: Partial<RoomStore>, reason: string) => {
    const before = get();
    const beforeRoomId = before.room?.roomId || null;
    const afterRoomId = (updates as any).room?.roomId || (updates.room === null ? null : beforeRoomId);
    const beforePlayerId = before.playerId || null;
    const afterPlayerId = (updates as any).playerId !== undefined ? (updates as any).playerId : beforePlayerId;

    traceRoomState(reason, beforeRoomId, afterRoomId, beforePlayerId, afterPlayerId);
    checkCorruption(afterRoomId, reason);
    set(updates);
  };

  // Setup browser network & profile listener
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      set({ connectionStatus: 'connected' });
      const { room, playerId } = get();
      if (room && playerId) {
        traceRoomFlow('NETWORK_RECONNECT', { roomId: room.roomId, playerId });
        get().subscribe(room.roomId, playerId);
      }
    });

    window.addEventListener('offline', () => {
      set({ connectionStatus: 'disconnected' });
    });

    window.addEventListener('duoplay_profile_updated', ((e: CustomEvent) => {
      const updated = e?.detail;
      if (updated?.name) {
        get().updatePlayerName(updated.name);
      }
    }) as EventListener);
  }

  const initialStoredSession = getStoredSession();

  return {
    room: null,
    playerId: null,
    isHost: false,
    loading: false,
    isRestoring: Boolean(initialStoredSession),
    error: null,
    connectionStatus: typeof navigator !== 'undefined' && !navigator.onLine ? 'disconnected' : 'connected',

    setConnectionStatus: (status) => set({ connectionStatus: status }),

    subscribe: (roomId, playerId) => {
      const oldSubRoom = currentSubscribedRoomId;
      traceRoomFlow('SUBSCRIBE', { targetRoomId: roomId, playerId, previousSubscription: oldSubRoom || 'none' });

      if (unsubscribe) {
        console.log(`[ROOM][SUBSCRIBE][CLEANUP_OLD] unregistering previous subscription for ${oldSubRoom}`);
        unsubscribe();
        unsubscribe = null;
      }
      currentSubscribedRoomId = roomId;
      console.log(`[ROOM][SUBSCRIPTION]
oldRoom=${oldSubRoom || 'none'}
newRoom=${roomId}
oldSubscriptionClosed=true
newSubscriptionActive=true`);

      const subscriptionId = 'sub_' + Math.random().toString(36).substring(2, 8);
      console.log(`[ROOM][SUBSCRIBE] roomId=${roomId} playerId=${playerId} subscriptionId=${subscriptionId}`);
      set({ connectionStatus: 'connecting' });
      debugTracer.recordEvent('SUBSCRIBE_START', `roomId=${roomId} playerId=${playerId} sub=${subscriptionId}`, 'INFO');
      debugTracer.update({ roomStoreStatus: 'connecting', membership: 'pending' });

      let hasConfirmedMembership = false;

      unsubscribe = activeService.subscribeToRoom(roomId, (room) => {
        if (!room) {
          debugTracer.recordEvent('ROOM_CLOSED', `roomId=${roomId}`, 'WARN');
          console.log(`[ROOM][SUBSCRIBE] playerId=${playerId} playerExists=false membershipPending=false clearSession=true`);
          traceRoomFlow('SUBSCRIBE_ROOM_NULL', { subscribedRoomId: roomId, playerId });
          clearSession();
          tracedSet({ room: null, error: 'ห้องถูกปิดแล้ว', connectionStatus: 'connected', isRestoring: false }, 'subscribe_room_null');
          debugTracer.update({ roomStoreStatus: 'null', membership: 'missing', playerExists: false });
          return;
        }

        const playerExists = Boolean(room.players && room.players[playerId]);
        const currentIsHost = room.hostId === playerId;
        const membershipPending = !hasConfirmedMembership && !playerExists;
        const shouldClearSession = hasConfirmedMembership && !playerExists;

        const pIds = Object.keys(room.players || {});
        const currentStoreRoom = get().room;
        const currentStorePlayers = currentStoreRoom?.players || {};
        const beforeIds = Object.keys(currentStorePlayers);

        console.log(`[WW_ROOM_SNAPSHOT]
roomId=${room.roomId}
snapshotExists=true
playersExists=${Boolean(room.players)}
playersCount=${pIds.length}
playerIds=[${pIds.join(',')}]`);

        console.log(`[WW_PLAYER_MERGE]
beforeCount=${beforeIds.length}
incomingCount=${pIds.length}
afterCount=${pIds.length}
beforeIds=[${beforeIds.join(',')}]
incomingIds=[${pIds.join(',')}]
afterIds=[${pIds.join(',')}]`);

        pIds.forEach((pId) => {
          const oldStoreName = currentStorePlayers[pId]?.name || 'none';
          const incomingFirebaseName = room.players?.[pId]?.name || 'none';
          console.log(`[PLAYER_MERGE]
playerId=${pId}
oldStoreName=${oldStoreName}
incomingFirebaseName=${incomingFirebaseName}
finalStoreName=${incomingFirebaseName}`);

          if (pId !== playerId) {
            console.log(`[REMOTE_PLAYER_NAME]
playerId=${pId}
previousName=${oldStoreName}
firebaseName=${incomingFirebaseName}
storeName=${incomingFirebaseName}`);
          }
        });

        console.log(`[LOBBY][SNAPSHOT]
roomId=${room.roomId}
timestamp=${Date.now()}
playerCount=${pIds.length}
playerIds=[${pIds.join(',')}]`);
        console.log(`[ROOM][SUBSCRIBE] playerId=${playerId} playerExists=${playerExists} membershipPending=${membershipPending} clearSession=${shouldClearSession}`);
        debugTracer.recordEvent('SNAPSHOT_RECEIVED', `status=${room.status} players=${pIds.length}`, 'INFO');

        // Detect Host Migration
        if (lastHostId && lastHostId !== room.hostId) {
          const newHostName = room.players?.[room.hostId]?.name || 'ผู้เล่น';
          if (currentIsHost) {
            toast.success('👑 คุณได้รับแต่งตั้งเป็นหัวหน้าห้องคนใหม่!', { duration: 4000 });
          } else {
            toast(`👑 ${newHostName} เป็นหัวหน้าห้องคนใหม่`, { icon: '👑', duration: 4000 });
          }
        }
        lastHostId = room.hostId;

        if (playerExists) {
          hasConfirmedMembership = true;
          debugTracer.recordEvent('MEMBERSHIP_CONFIRMED', `playerId=${playerId}`, 'SUCCESS');
          debugTracer.update({
            membership: 'confirmed',
            playerExists: true,
            roomStoreStatus: 'connected',
            roomId: room.roomId,
            roomCode: room.roomCode,
            roomStatus: room.status,
          });
          tracedSet({
            room,
            playerId,
            isHost: currentIsHost,
            connectionStatus: 'connected',
            error: null,
            isRestoring: false
          }, 'subscribe_membership_confirmed');
        } else if (membershipPending) {
          debugTracer.recordEvent('MEMBERSHIP_PENDING', `waiting for playerId=${playerId} in room.players`, 'WARN');
          const currentRoom = get().room;
          if (currentRoom) {
            tracedSet({
              room: {
                ...room,
                players: {
                  ...room.players,
                  ...(currentRoom.players?.[playerId] ? { [playerId]: currentRoom.players[playerId] } : {})
                }
              },
              connectionStatus: 'connected',
              isRestoring: false
            }, 'subscribe_membership_pending_merge');
          } else {
            tracedSet({
              room,
              connectionStatus: 'connected',
              isRestoring: false
            }, 'subscribe_membership_pending_fresh');
          }
        } else if (shouldClearSession) {
          debugTracer.recordEvent('CLEAR_SESSION', `playerId=${playerId} removed from room`, 'WARN');
          debugTracer.update({ membership: 'missing', playerExists: false, roomStoreStatus: 'null' });
          traceRoomFlow('SUBSCRIBE_PLAYER_REMOVED', { roomId: room.roomId, playerId });
          clearSession();
          tracedSet({ room: null, error: 'คุณถูกนำออกจากห้อง', connectionStatus: 'connected', isRestoring: false }, 'subscribe_player_removed');
        }
      });
    },

    restoreSession: async () => {
      traceRoomFlow('RESTORE_SESSION_CALLED', { currentRoomId: get().room?.roomId || 'none', isJoiningTargetRoom });

      if (isJoiningTargetRoom) {
        console.log('[ROOM][RESTORE] skipped because joinRoom is in progress');
        return false;
      }

      const session = getStoredSession();
      if (!session) {
        traceRoomFlow('RESTORE_SESSION_NO_SESSION', {});
        set({ isRestoring: false });
        return false;
      }

      traceRoomFlow('RESTORE_SESSION_START', { sessionRoomId: session.roomId, sessionPlayerId: session.playerId, sessionRoomCode: session.roomCode });

      console.log(`[ROOM][RESTORE]
restoreRoomId=${session.roomId}
restoreReason=app_mount_or_reconnect
timestamp=${Date.now()}`);
      console.log(`[ROOMSTORE] operation=RESTORE_START targetRoomId=${session.roomId}`);
      set({ loading: true, isRestoring: true, error: null });
      try {
        let room = await activeService.getRoom(session.roomId);
        if (!room) {
          if (session.roomCode) {
            room = await activeService.getRoomByCode(session.roomCode);
          }
        }
        if (!room) {
          console.log(`[ROOM][RESTORE] Room not found in Firebase, clearing stale session`);
          traceRoomFlow('RESTORE_SESSION_ROOM_NOT_FOUND', { sessionRoomId: session.roomId });
        }

        if (room && room.players && room.players[session.playerId]) {
          console.log(`[ROOMSTORE] operation=RESTORE_SUCCESS afterRoomId=${room.roomId} playerId=${session.playerId}`);
          traceRoomFlow('RESTORE_SESSION_SUCCESS', { roomId: room.roomId, playerId: session.playerId });
          debugTracer.recordEvent('STORE_RESTORE', `roomId=${session.roomId} playerId=${session.playerId}`, 'SUCCESS');
          debugTracer.update({
            currentRoomId: room.roomId,
            currentRoomCode: room.roomCode,
            joinedRoomId: room.roomId,
            joinedRoomCode: room.roomCode,
            roomId: room.roomId,
            roomCode: room.roomCode,
            roomStatus: room.status,
            playerId: session.playerId,
            membership: 'confirmed',
            playerExists: true,
            roomStoreStatus: 'connected',
          });
          tracedSet({
            room,
            playerId: session.playerId,
            isHost: room.hostId === session.playerId,
            loading: false,
            isRestoring: false,
            connectionStatus: 'connected'
          }, 'restore_success');
          lastHostId = room.hostId;
          get().subscribe(room.roomId, session.playerId);
          return true;
        } else {
          traceRoomFlow('RESTORE_SESSION_CLEARED', { sessionRoomId: session.roomId, roomFound: Boolean(room), playerFound: Boolean(room?.players?.[session.playerId]) });
          clearSession();
          set({ loading: false, isRestoring: false });
          return false;
        }
      } catch (err) {
        console.warn('Failed to restore session:', err);
        traceRoomFlow('RESTORE_SESSION_ERROR', { error: (err as any)?.message });
        clearSession();
        set({ loading: false, isRestoring: false });
        return false;
      }
    },

    createRoom: async (hostName, gameType) => {
      const beforeRoom = get().room;
      const beforeRoomId = beforeRoom?.roomId || 'none';
      const beforeRoomCode = beforeRoom?.roomCode || 'none';
      const beforePlayerId = get().playerId || 'none';
      const route = typeof window !== 'undefined' ? window.location.pathname : 'unknown';
      const shortStack = getShortStack();
      const fullStack = new Error().stack || shortStack;

      console.log(`[ROOM_FLOW][CREATE]
caller=${shortStack}
route=${route}
currentRoomId=${beforeRoomId}
currentRoomCode=${beforeRoomCode}
playerId=${beforePlayerId}
callStack=${fullStack}`);

      traceRoomFlow('CREATE_ROOM', { beforeRoomId, hostName, gameType, service: activeService.constructor?.name });
      console.log(`[ROOMSTORE] operation=CREATE_START beforeRoomId=${beforeRoomId}`);
      set({ loading: true, error: null });
      try {
        const { room, playerId } = await activeService.createRoom(hostName, gameType);
        lastHostId = room.hostId;
        saveSession(room, playerId, hostName);
        traceRoomFlow('CREATE_ROOM_SUCCESS', { beforeRoomId, afterRoomId: room.roomId, playerId, roomCode: room.roomCode });
        console.log(`[ROOMSTORE] operation=CREATE_SUCCESS beforeRoomId=${beforeRoomId} afterRoomId=${room.roomId} playerId=${playerId}`);
        debugTracer.recordEvent('STORE_CREATE', `roomId=${room.roomId}`, 'SUCCESS');
        debugTracer.update({
          currentRoomId: room.roomId,
          currentRoomCode: room.roomCode,
          joinedRoomId: room.roomId,
          joinedRoomCode: room.roomCode,
          roomId: room.roomId,
          roomCode: room.roomCode,
          playerId,
          roomStatus: room.status,
          membership: 'confirmed',
          playerExists: true,
          roomStoreStatus: 'connected',
        });
        tracedSet({ room, playerId, isHost: true, loading: false, connectionStatus: 'connected' }, 'create_success');
        get().subscribe(room.roomId, playerId);
        return { room, playerId };
      } catch (e: any) {
        console.error('[ROOM][CREATE_ERROR]', {
          message: e?.message,
          service: activeService.constructor?.name,
        });
        set({ error: e.message || 'ไม่สามารถสร้างห้องได้', loading: false });
        throw e;
      }
    },

    joinRoom: async (code, name) => {
      isJoiningTargetRoom = true;
      const beforeRoom = get().room;
      const beforeRoomId = beforeRoom?.roomId || 'none';
      const beforeRoomCode = beforeRoom?.roomCode || 'none';
      const beforePlayerId = get().playerId || 'none';
      const serviceName = activeService.constructor?.name || 'Unknown';
      const currentRoute = typeof window !== 'undefined' ? window.location.pathname : 'unknown';
      const stack = getShortStack();

      console.log(`[JOIN_CALLER]
file=roomStore.ts
function=joinRoom
caller=${stack}`);

      console.log(`[JOIN_ENTRY]
rawInput=${code}
currentRoomId=${beforeRoomId}
currentRoomCode=${beforeRoomCode}
activeService=${serviceName}
route=${currentRoute}
playerId=${beforePlayerId}`);

      traceRoomFlow('JOIN_ROOM', { beforeRoomId, targetCode: code, playerName: name, service: serviceName });
      console.log(`[JOIN_TARGET][START]
currentRoomId=${beforeRoomId}
currentRoomCode=${beforeRoomCode}
targetRoomId=${code}
targetRoomCode=${code}
joinArgument=${code}
joinArgumentType=${code.length > 6 ? 'roomId' : 'roomCode'}`);
      console.log(`[ROOMSTORE] operation=JOIN_START beforeRoomId=${beforeRoomId} targetRoomId=${code}`);
      set({ loading: true, error: null });

      console.log(`[JOIN_CALL_SERVICE]
service=${serviceName}
rawInput=${code}`);

      try {
        const { room, playerId } = await activeService.joinRoom(code, name);
        lastHostId = room.hostId;
        saveSession(room, playerId, name);

        console.log(`[JOIN_SERVICE_RETURN]
success=true
roomId=${room.roomId}
roomCode=${room.roomCode}
error=none`);

        traceRoomFlow('JOIN_ROOM_SUCCESS', { beforeRoomId, afterRoomId: room.roomId, playerId, roomCode: room.roomCode });
        console.log(`[ROOMSTORE] operation=JOIN_SUCCESS beforeRoomId=${beforeRoomId} targetRoomId=${code} afterRoomId=${room.roomId} playerId=${playerId}`);
        debugTracer.recordEvent('STORE_JOIN', `roomId=${room.roomId} playerId=${playerId}`, 'SUCCESS');
        debugTracer.update({
          currentRoomId: room.roomId,
          currentRoomCode: room.roomCode,
          targetRoomId: room.roomId,
          targetRoomCode: room.roomCode,
          joinedRoomId: room.roomId,
          joinedRoomCode: room.roomCode,
          roomId: room.roomId,
          roomCode: room.roomCode,
          playerId,
          roomStatus: room.status,
          joinResult: 'success',
          membership: 'confirmed',
          playerExists: true,
          roomStoreStatus: 'connected',
        });
        tracedSet({ room, playerId, isHost: false, loading: false, connectionStatus: 'connected' }, 'join_success');
        // Set corruption guard — any room change in the next 10 seconds is suspicious
        setCorruptionGuard(room.roomId);
        get().subscribe(room.roomId, playerId);
        return { room, playerId };
      } catch (e: any) {
        console.log(`[JOIN_SERVICE_RETURN]
success=false
roomId=none
roomCode=${code}
error=${e?.message || 'UNKNOWN'}`);

        console.log(`[JOIN_CATCH]
rawError=${e?.message || e}
errorCode=${e?.code || 'UNKNOWN'}
errorName=${e?.name || 'Error'}
stack=${e?.stack || 'none'}`);

        traceRoomFlow('JOIN_ROOM_FAIL', { beforeRoomId, targetCode: code, error: e?.message, service: serviceName });
        console.error('[ROOM][JOIN_STORE_ERROR]', {
          service: serviceName,
          code,
          name,
          error: e?.message,
        });
        debugTracer.recordEvent('STORE_JOIN', `FAIL ${e?.message}`, 'FAIL');
        debugTracer.update({ joinResult: 'failed', errorMessage: e?.message });
        set({ error: e?.message || 'ไม่สามารถเข้าร่วมห้องได้ กรุณาตรวจสอบรหัสห้อง', loading: false });
        throw e;
      } finally {
        isJoiningTargetRoom = false;
      }
    },

    leaveRoom: async () => {
      const { room, playerId, isHost } = get();
      const currentRoute = typeof window !== 'undefined' ? window.location.pathname : 'unknown';
      const stack = getShortStack();

      console.log(`[LEAVE_CALLER]
file=roomStore.ts
function=leaveRoom
line=540
caller=${stack}`);

      console.log(`[LEAVE_ENTRY]
roomId=${room?.roomId || 'none'}
playerId=${playerId || 'none'}
route=${currentRoute}`);

      if (room && playerId) {
        traceRoomFlow('LEAVE_ROOM', { roomId: room.roomId, playerId, isHost });
        console.log(`[ROOMSTORE] operation=LEAVE_START currentRoomId=${room.roomId} playerId=${playerId}`);
        if (isHost) {
          publicRoomService.unpublishRoom(room.roomId).catch(() => {});
        }

        console.log(`[LEAVE_FIREBASE]
roomId=${room.roomId}
playerId=${playerId}
path=rooms/${room.roomId}/players/${playerId}`);

        try {
          await activeService.leaveRoom(room.roomId, playerId);
          console.log(`[LEAVE_FIREBASE_RESULT]
success=true
error=none`);
        } catch (e: any) {
          console.log(`[LEAVE_FIREBASE_RESULT]
success=false
error=${e?.message || 'LEAVE_FAILED'}`);
          console.warn('Error leaving room:', e);
        }

        if (unsubscribe) {
          console.log(`[LEAVE_LISTENER_CLEANUP]
roomId=${room.roomId}
listener=subscribeToRoom
unsubscribed=true`);
          console.log(`[ROOM][SUBSCRIBE][CLEANUP_OLD] unregistering on leave`);
          unsubscribe();
          unsubscribe = null;
        } else {
          console.log(`[LEAVE_LISTENER_CLEANUP]
roomId=${room.roomId}
listener=none
unsubscribed=false`);
        }

        const beforeRoomId = room.roomId;
        const beforePlayerId = playerId;

        clearSession();
        lastHostId = null;
        traceRoomFlow('LEAVE_ROOM_SUCCESS', { roomId: room.roomId });
        console.log(`[ROOMSTORE] operation=LEAVE_SUCCESS`);
        debugTracer.recordEvent('STORE_LEAVE', `roomId=${room.roomId}`, 'INFO');
        debugTracer.update({
          currentRoomId: 'none',
          currentRoomCode: 'none',
          roomId: 'none',
          roomCode: 'none',
          playerId: 'none',
          roomStatus: 'none',
          membership: 'none',
          playerExists: false,
          roomStoreStatus: 'null',
        });
        tracedSet({ room: null, playerId: null, isHost: false }, 'leave_room');

        console.log(`[LEAVE_LOCAL_RESET]
beforeRoomId=${beforeRoomId}
afterRoomId=none
beforePlayerId=${beforePlayerId}
afterPlayerId=none`);
      } else {
        clearSession();
        tracedSet({ room: null, playerId: null, isHost: false }, 'leave_room_clean');
      }
    },

    updatePlayerName: async (newName: string) => {
      const { room, playerId } = get();
      if (!room || !playerId) return;
      const oldName = room.players?.[playerId]?.name || 'unknown';
      const cleanName = (newName || 'ผู้เล่น').trim().substring(0, 30);
      console.log(`[NAME_UPDATE]
playerId=${playerId}
oldName=${oldName}
newName=${cleanName}
roomId=${room.roomId}`);
      try {
        await activeService.updatePlayerName(room.roomId, playerId, cleanName);
        const session = getStoredSession();
        if (session && session.roomId === room.roomId) {
          session.playerName = cleanName;
          localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        }
      } catch (err) {
        console.warn('Error updating player name in room:', err);
      }
    },

    setReady: async (ready) => {
      const { room, playerId } = get();
      if (room && playerId) {
        await activeService.setReady(room.roomId, playerId, ready);
      }
    },

    startGame: async () => {
      const { room } = get();
      if (room) {
        traceRoomFlow('START_GAME', { roomId: room.roomId });
        publicRoomService.updateRoomStatus(room.roomId, { status: 'playing' }).catch(() => {});
        await activeService.startGame(room.roomId, room.hostId);
      }
    },

    submitAnswer: async (answer) => {
      const { room, playerId } = get();
      if (room && playerId) {
        const alreadySubmitted = (room.submittedPlayers || []).includes(playerId);
        if (alreadySubmitted && room.answers && room.answers[playerId] === answer) {
          return;
        }
        await activeService.submitAnswer(room.roomId, playerId, answer);
      }
    },

    revealAnswers: async (revealedAnswer?: string) => {
      const { room } = get();
      if (room) {
        await activeService.revealAnswers(room.roomId, room.hostId, revealedAnswer);
      }
    },

    nextRound: async (question) => {
      const { room } = get();
      if (!room) return;
      await activeService.nextRound(room.roomId, room.hostId, question);
    },

    finishGame: async () => {
      const { room } = get();
      if (!room) return;
      await activeService.finishGame(room.roomId, room.hostId);
    },

    updateScores: async (scores) => {
      const { room } = get();
      if (room) {
        await activeService.updateScores(room.roomId, scores);
      }
    },

    selectGame: async (gameType: GameType) => {
      const { room } = get();
      if (room) {
        await activeService.selectGame(room.roomId, gameType);
      }
    },

    returnToLobby: async () => {
      const { room } = get();
      if (room) {
        await activeService.returnToLobby(room.roomId);
      }
    },

    playAgain: async () => {
      const { room } = get();
      if (room) {
        await activeService.playAgain(room.roomId);
      }
    },

    randomNextGame: async () => {
      const { room } = get();
      if (room) {
        return await activeService.randomNextGame(room.roomId);
      }
      return 'guess-my-answer';
    },

    setScoreMode: async (mode) => {
      const { room } = get();
      if (room) {
        await activeService.setScoreMode(room.roomId, mode);
      }
    },

    startGameNight: async (totalGames, category = 'all') => {
      const { room } = get();
      if (!room) return;

      const pCount = Object.keys(room.players || {}).length || 2;
      let validGames = GAME_DEFINITIONS.filter(
        (g) => g.minPlayers <= pCount && g.maxPlayers >= pCount
      );

      if (category && category !== 'all') {
        const catFiltered = validGames.filter((g) => g.category === category);
        if (catFiltered.length >= totalGames) {
          validGames = catFiltered;
        }
      }

      const shuffled = [...validGames].sort(() => Math.random() - 0.5);
      const chosenGames: GameType[] = shuffled.slice(0, Math.min(totalGames, shuffled.length)).map((g) => g.id);

      const gameNight: GameNightState = {
        enabled: true,
        totalGames: chosenGames.length,
        currentIndex: 0,
        games: chosenGames,
        cumulativeScores: {},
        completedGames: [],
        isFinished: false,
        startedAt: Date.now()
      };

      await activeService.updateGameNight(room.roomId, gameNight);
      await activeService.switchGame(room.roomId, chosenGames[0]);
    },

    advanceGameNight: async () => {
      const { room } = get();
      if (!room || !room.gameNight) return;

      const gn = room.gameNight;
      const currentScores = room.scores || {};
      const newCumulative = { ...(gn.cumulativeScores || {}) };

      Object.entries(currentScores).forEach(([pId, s]) => {
        newCumulative[pId] = (newCumulative[pId] || 0) + (s || 0);
      });

      const nextIndex = gn.currentIndex + 1;
      const completed = [...(gn.completedGames || []), room.gameType];

      if (nextIndex >= gn.totalGames) {
        const updatedGN: GameNightState = {
          ...gn,
          cumulativeScores: newCumulative,
          completedGames: completed,
          isFinished: true
        };
        await activeService.updateGameNight(room.roomId, updatedGN);
        await activeService.finishGame(room.roomId, room.hostId);
      } else {
        const nextGameType = gn.games[nextIndex];
        const updatedGN: GameNightState = {
          ...gn,
          currentIndex: nextIndex,
          cumulativeScores: newCumulative,
          completedGames: completed,
          isFinished: false
        };
        await activeService.updateGameNight(room.roomId, updatedGN);
        await activeService.switchGame(room.roomId, nextGameType);
      }
    },

    finishGameNight: async () => {
      const { room } = get();
      if (!room || !room.gameNight) return;
      const updatedGN: GameNightState = {
        ...room.gameNight,
        isFinished: true
      };
      await activeService.updateGameNight(room.roomId, updatedGN);
      await activeService.finishGame(room.roomId, room.hostId);
    },

    clearError: () => set({ error: null })
  };
});
