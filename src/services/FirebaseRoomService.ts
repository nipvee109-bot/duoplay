import type { IRoomService } from './RoomService';
import type { Room, GameType, Question, Player, GameHistoryRecord } from '../types';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, set, get, update, onValue, off, remove } from 'firebase/database';

export function cleanFirebasePayload<T>(obj: T): T {
  if (obj === undefined) return null as any;
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(cleanFirebasePayload) as any;
  }
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = cleanFirebasePayload(v);
    }
  }
  return clean as any;
}

export function normalizeRoom(raw: any): Room | null {
  if (!raw) return null;
  const rawPlayers = raw.players || {};
  const cleanPlayers: Record<string, Player> = {};
  for (const [pId, p] of Object.entries(rawPlayers)) {
    if (p && typeof p === 'object') {
      cleanPlayers[pId] = {
        playerId: pId,
        name: (p as any).name || 'ผู้เล่น',
        score: Number((p as any).score) || 0,
        ready: Boolean((p as any).ready),
        isHost: Boolean((p as any).isHost),
        joinedAt: Number((p as any).joinedAt) || Date.now(),
      };
    }
  }

  const rawSubmitted = raw.submittedPlayersMap
    ? Object.keys(raw.submittedPlayersMap)
    : raw.submittedPlayers;

  const submittedList = Array.isArray(rawSubmitted)
    ? rawSubmitted
    : typeof rawSubmitted === 'object' && rawSubmitted !== null
    ? Object.values(rawSubmitted)
    : [];

  return {
    ...raw,
    players: cleanPlayers,
    scores: raw.scores || {},
    answers: raw.answers || {},
    submittedPlayers: submittedList,
    revealed: Boolean(raw.revealed),
    currentRound: Math.max(0, Number(raw.currentRound) || 0),
    maxRounds: Math.max(1, Number(raw.maxRounds) || 10),
    timer: Math.max(0, Number(raw.timer) || 0),
    currentQuestion: raw.currentQuestion || null,
    gameNight: raw.gameNight || null,
    scoreMode: raw.scoreMode || 'per_game',
    partyScores: raw.partyScores || {},
    gameHistory: Array.isArray(raw.gameHistory)
      ? raw.gameHistory
      : raw.gameHistory && typeof raw.gameHistory === 'object'
      ? Object.values(raw.gameHistory)
      : [],
  };
}

import { getSharedFirebase, getFirebaseConfigMetadata } from './firebaseClient';
import { debugTracer } from './debugTracer';

function getFirebase() {
  const shared = getSharedFirebase();
  if (!shared) {
    throw new Error('Firebase not configured');
  }
  return shared;
}

export function withTimeout<T>(promise: Promise<T>, ms: number, errMsg: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(errMsg));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export class FirebaseRoomService implements IRoomService {
  async createRoom(hostName: string, gameType: GameType): Promise<{ room: Room; playerId: string }> {
    const { db, ref, set, get } = getFirebase();
    const fbMeta = getFirebaseConfigMetadata();
    const roomId = generateId();
    const roomCode = generateRoomCode();
    const hostId = generateId();

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][CREATE][START] host=${hostName} gameType=${gameType}`);
    }

    const host: Player = {
      playerId: hostId,
      name: hostName,
      score: 0,
      ready: true,
      isHost: true,
      joinedAt: Date.now()
    };

    const room: Room = {
      roomId,
      roomCode,
      hostId,
      gameType,
      players: { [hostId]: host },
      status: 'waiting',
      gamePhase: 'waiting',
      currentRound: 0,
      maxRounds: 10,
      scores: { [hostId]: 0 },
      currentQuestion: null,
      answers: {},
      submittedPlayers: [],
      revealed: false,
      timer: 0,
      createdAt: Date.now()
    };

    const roomPayload = cleanFirebasePayload(room);
    await set(ref(db, `rooms/${roomId}`), roomPayload);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][CREATE][FIREBASE_WRITE] path=rooms/${roomId} success=true`);
    }

    try {
      await set(ref(db, `roomCodes/${roomCode}`), roomId);
      await set(ref(db, `roomCodes/${roomCode.toLowerCase()}`), roomId);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[ROOM][CREATE][FIREBASE_WRITE] path=roomCodes/${roomCode} roomId=${roomId} success=true`);
      }
    } catch (e) {
      console.warn('[ROOM][CREATE_INDEX_WARNING]', e);
    }

    console.log(`[HOST_ROOM_CREATE]
authUid=anonymous
profileUserId=${hostName}
playerId=${hostId}
roomId=${roomId}
roomCode=${roomCode}
firebaseProject=${fbMeta.projectId}
databaseURL=${fbMeta.databaseURL}
roomWritePath=rooms/${roomId}
roomWriteSuccess=true
roomCodeWritePath=roomCodes/${roomCode}
roomCodeWriteSuccess=true
publicRoomWritePath=publicRooms/${roomId}
publicRoomWriteSuccess=pending`);

    // Direct Verification
    try {
      const roomSnap = await get(ref(db, `rooms/${roomId}`));
      const codeSnap = await get(ref(db, `roomCodes/${roomCode}`));
      console.log(`[CREATE_VERIFY]
roomId=${roomId}
roomCode=${roomCode}
roomsExists=${roomSnap.exists()}
roomCodesExists=${codeSnap.exists()}
roomCodesValue=${codeSnap.exists() ? codeSnap.val() : 'none'}`);

      console.log(`[HOST_ROOM_VERIFY]
roomExists=${roomSnap.exists()}
roomCodeExists=${codeSnap.exists()}
resolvedRoomId=${codeSnap.exists() ? codeSnap.val() : 'none'}
roomStatus=${room.status}
hostId=${hostId}`);
    } catch (err) {
      console.warn('[ROOM][CREATE][VERIFY_ERROR]', err);
    }

    debugTracer.recordEvent('CREATE_ROOM', `roomId=${roomId} code=${roomCode} host=${hostName}`, 'SUCCESS');
    debugTracer.update({
      roomId,
      roomCode,
      currentRoomId: roomId,
      currentRoomCode: roomCode,
      targetRoomId: roomId,
      targetRoomCode: roomCode,
      joinedRoomId: roomId,
      joinedRoomCode: roomCode,
      roomStatus: 'waiting',
      playerId: hostId,
      roomRead: true,
      playerWrite: true,
      joinResult: 'success',
      membership: 'confirmed',
      playerExists: true
    });

    return { room, playerId: hostId };
  }

  async joinRoom(roomCodeOrId: string, playerName: string): Promise<{ room: Room; playerId: string }> {
    const { db, ref, get, update } = getFirebase();
    const fbMeta = getFirebaseConfigMetadata();
    const rawInput = (roomCodeOrId || '').trim();
    const targetCode = rawInput.toUpperCase();

    let roomId: string | null = null;

    console.log(`[FIREBASE_JOIN_ENTRY]
rawInput=${rawInput}`);

    console.log(`[FIREBASE_JOIN_RESOLVE_START]
rawInput=${rawInput}
targetCode=${targetCode}`);

    console.log(`[RUNTIME_FIREBASE]
projectId=${fbMeta.projectId}
databaseURL=${fbMeta.databaseURL}
appName=${fbMeta.appName}`);

    console.log(`[JOIN_INPUT]
rawInput=${rawInput}
normalizedInput=${targetCode}
targetRoomId=pending
targetRoomCode=${targetCode}
currentRoomId=none`);

    console.log(`[JOIN_TARGET][ROOM_SERVICE]
rawInput=${rawInput}
normalizedInput=${targetCode}`);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][JOIN][INPUT] rawInput=${rawInput} normalized=${targetCode} playerName=${playerName}`);
    }

    // 1. Direct check in rooms table (if rawInput is a roomId or direct key) with timeout
    if (rawInput) {
      console.log(`[JOIN_TARGET][LOOKUP] path=rooms/${rawInput}`);
      console.log(`[FIREBASE_JOIN_READ]
path=rooms/${rawInput}`);
      try {
        const directSnap = await withTimeout(get(ref(db, `rooms/${rawInput}`)), 3000, 'direct room lookup timeout');
        console.log(`[FIREBASE_JOIN_READ_RESULT]
path=rooms/${rawInput}
exists=${directSnap.exists()}
value=${directSnap.exists() ? 'found' : 'not_found'}`);
        console.log(`[JOIN_LOOKUP]
path=rooms/${rawInput}
result=${directSnap.exists() ? 'found' : 'not_found'}
exists=${directSnap.exists()}`);
        if (directSnap.exists()) {
          roomId = rawInput;
        }
      } catch (e: any) {
        console.log(`[FIREBASE_JOIN_READ_RESULT]
path=rooms/${rawInput}
exists=false
value=error_${e?.message}`);
        console.log(`[JOIN_LOOKUP]
path=rooms/${rawInput}
result=error_${e?.message}
exists=false`);
      }
    }

    // 2. Direct check in roomCodes index with timeout (Uppercase)
    if (!roomId) {
      console.log(`[JOIN_TARGET][LOOKUP] path=roomCodes/${targetCode}`);
      console.log(`[FIREBASE_JOIN_READ]
path=roomCodes/${targetCode}`);
      try {
        const codeRef = ref(db, `roomCodes/${targetCode}`);
        const codeSnap = await withTimeout(get(codeRef), 3000, 'roomCodes lookup timeout');
        console.log(`[FIREBASE_JOIN_READ_RESULT]
path=roomCodes/${targetCode}
exists=${codeSnap.exists()}
value=${codeSnap.exists() ? codeSnap.val() : 'not_found'}`);
        console.log(`[JOIN_LOOKUP]
path=roomCodes/${targetCode}
result=${codeSnap.exists() ? codeSnap.val() : 'not_found'}
exists=${codeSnap.exists()}`);
        if (codeSnap.exists()) {
          roomId = codeSnap.val();
        }
      } catch (e: any) {
        console.log(`[FIREBASE_JOIN_READ_RESULT]
path=roomCodes/${targetCode}
exists=false
value=error_${e?.message}`);
        console.log(`[JOIN_LOOKUP]
path=roomCodes/${targetCode}
result=error_${e?.message}
exists=false`);
      }
    }

    // 3. Direct check in roomCodes index with raw case (if different)
    if (!roomId && rawInput !== targetCode) {
      console.log(`[JOIN_TARGET][LOOKUP] path=roomCodes/${rawInput}`);
      console.log(`[FIREBASE_JOIN_READ]
path=roomCodes/${rawInput}`);
      try {
        const codeRef = ref(db, `roomCodes/${rawInput}`);
        const codeSnap = await withTimeout(get(codeRef), 3000, 'roomCodes raw lookup timeout');
        console.log(`[FIREBASE_JOIN_READ_RESULT]
path=roomCodes/${rawInput}
exists=${codeSnap.exists()}
value=${codeSnap.exists() ? codeSnap.val() : 'not_found'}`);
        console.log(`[JOIN_LOOKUP]
path=roomCodes/${rawInput}
result=${codeSnap.exists() ? codeSnap.val() : 'not_found'}
exists=${codeSnap.exists()}`);
        if (codeSnap.exists()) {
          roomId = codeSnap.val();
        }
      } catch (e: any) {
        console.log(`[FIREBASE_JOIN_READ_RESULT]
path=roomCodes/${rawInput}
exists=false
value=error_${e?.message}`);
        console.log(`[JOIN_LOOKUP]
path=roomCodes/${rawInput}
result=error_${e?.message}
exists=false`);
      }
    }

    console.log(`[CLIENT_ROOM_RESOLVE]
authUid=anonymous
roomCode=${targetCode}
firebaseProject=${fbMeta.projectId}
databaseURL=${fbMeta.databaseURL}
roomCodesPath=roomCodes/${targetCode}
exists=${Boolean(roomId)}
resolvedRoomId=${roomId || 'none'}
errorCode=${roomId ? 'none' : 'ROOM_NOT_FOUND'}
errorMessage=${roomId ? 'none' : 'ไม่พบห้องที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง'}`);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][JOIN][RESOLVED_ID] acceptArgument=${rawInput} resolvedRoomId=${roomId}`);
    }

    if (!roomId) {
      console.log(`[TARGET_EXISTS]
roomId=none
roomExists=false
roomStatus=none
roomCode=${targetCode}
hostId=none
gameType=none
roomCodeIndexExists=false
resolvedRoomId=null
errorCode=ROOM_NOT_FOUND
errorMessage=ไม่พบห้องที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง`);
      debugTracer.recordEvent('RESOLVE_CODE', `input=${rawInput} -> NOT_FOUND`, 'FAIL');
      debugTracer.update({ joinResult: 'failed', errorCode: 'ROOM_NOT_FOUND', errorMessage: 'ไม่พบห้องที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง' });
      throw new Error('ไม่พบห้องที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง');
    }

    debugTracer.recordEvent('RESOLVE_CODE', `input=${rawInput} -> roomId=${roomId}`, 'SUCCESS');

    const roomRef = ref(db, `rooms/${roomId}`);
    console.log(`[FIREBASE_JOIN_READ]
path=rooms/${roomId}`);
    let roomSnap;
    try {
      roomSnap = await withTimeout(get(roomRef), 5000, 'การเชื่อมต่อห้องใช้เวลานานเกินไป');
      console.log(`[FIREBASE_JOIN_READ_RESULT]
path=rooms/${roomId}
exists=${roomSnap.exists()}
value=${roomSnap.exists() ? 'found' : 'not_found'}`);
    } catch (err: any) {
      console.log(`[FIREBASE_JOIN_READ_RESULT]
path=rooms/${roomId}
exists=false
value=error_${err?.message}`);
      console.log(`[TARGET_EXISTS]
roomId=${roomId}
roomExists=unknown
roomStatus=unknown
roomCode=${targetCode}
hostId=none
gameType=none
roomCodeIndexExists=true
resolvedRoomId=${roomId}
errorCode=${err?.code || 'FETCH_FAILED'}
errorMessage=${err?.message}`);
      debugTracer.recordEvent('ROOM_READ', `FAIL ${err?.message}`, 'FAIL');
      debugTracer.update({ roomRead: false, joinResult: 'failed', errorCode: err?.code || 'FETCH_FAILED', errorMessage: err?.message });
      console.error(`[JOIN_FORENSIC]
authUid=anonymous
profileUserId=${playerName}
playerId=none
service=FirebaseRoomService
roomCode=${targetCode}
roomId=${roomId}
roomRead=false
roomReadError=${err?.message || err?.code}
playerWrite=false
playerWriteError=not_reached
joinResult=FAIL
publicRoomBefore=unknown
publicRoomAfter=unknown`);
      console.error('[ROOM][JOIN_ERROR]', {
        code: err?.code || 'FETCH_FAILED',
        message: err?.message,
        operation: 'GET_ROOM',
        path: `rooms/${roomId}`,
        roomId,
      });
      throw err;
    }

    if (!roomSnap.exists()) {
      console.log(`[TARGET_EXISTS]
roomId=${roomId}
roomExists=false
roomStatus=none
roomCode=${targetCode}
hostId=none
gameType=none
roomCodeIndexExists=true
resolvedRoomId=${roomId}
errorCode=ROOM_NOT_FOUND
errorMessage=ไม่พบข้อมูลห้อง`);
      console.log(`[JOIN_TARGET][DIRECT_READ] path=rooms/${roomId} exists=false`);
      debugTracer.recordEvent('ROOM_READ', `NOT_FOUND rooms/${roomId}`, 'FAIL');
      debugTracer.update({ roomRead: false, joinResult: 'failed', errorCode: 'ROOM_NOT_FOUND', errorMessage: 'ไม่พบข้อมูลห้อง' });
      console.error(`[JOIN_FORENSIC]
authUid=anonymous
profileUserId=${playerName}
playerId=none
service=FirebaseRoomService
roomCode=${targetCode}
roomId=${roomId}
roomRead=false
roomReadError=ROOM_NOT_FOUND
playerWrite=false
playerWriteError=not_reached
joinResult=FAIL
publicRoomBefore=unknown
publicRoomAfter=unknown`);
      throw new Error('ไม่พบข้อมูลห้อง');
    }

    const room = normalizeRoom(roomSnap.val());
    if (!room) throw new Error('ไม่พบข้อมูลห้อง');

    console.log(`[TARGET_EXISTS]
roomId=${room.roomId}
roomExists=true
roomStatus=${room.status}
roomCode=${room.roomCode}
hostId=${room.hostId}
gameType=${room.gameType}
roomCodeIndexExists=true
resolvedRoomId=${room.roomId}
errorCode=none
errorMessage=none`);

    console.log(`[CLIENT_DIRECT_ROOM_READ]
path=rooms/${roomId}
exists=true
roomId=${room.roomId}
roomCode=${room.roomCode}
hostId=${room.hostId}
status=${room.status}
gameType=${room.gameType}
firebaseProject=${fbMeta.projectId}
databaseURL=${fbMeta.databaseURL}
errorCode=none
errorMessage=none`);

    console.log(`[JOIN_TARGET][DIRECT_READ]
path=rooms/${roomId}
exists=true
status=${room.status}
hostId=${room.hostId}
roomCode=${room.roomCode}
gameType=${room.gameType}
errorCode=none
errorMessage=none`);

    debugTracer.recordEvent('ROOM_READ', `SUCCESS rooms/${roomId} status=${room.status}`, 'SUCCESS');
    debugTracer.update({
      roomRead: true,
      roomId: room.roomId,
      roomCode: room.roomCode,
      targetRoomId: room.roomId,
      targetRoomCode: room.roomCode,
      roomStatus: room.status,
      joinResult: 'loading'
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][JOIN][ROOM_FOUND] roomId=${room.roomId} roomCode=${room.roomCode} status=${room.status}`);
    }

    if (room.status !== 'waiting') {
      debugTracer.recordEvent('JOIN_REJECTED', `Room status is ${room.status}`, 'WARN');
      throw new Error('เกมในห้องนี้ได้เริ่มไปแล้ว');
    }

    const cleanPlayerName = ((playerName || 'ผู้เล่น').trim() || 'ผู้เล่น').substring(0, 30);
    const playerId = generateId();
    const player: Player = {
      playerId,
      name: cleanPlayerName,
      score: 0,
      ready: false,
      isHost: false,
      joinedAt: Date.now()
    };

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][PLAYER_WRITE][START] roomId=${roomId} playerId=${playerId} hostId=${room.hostId}`);
    }

    console.log(`[FIREBASE_JOIN_WRITE]
path=rooms/${roomId}/players/${playerId}`);

    try {
      await withTimeout(
        update(ref(db, `rooms/${roomId}/players`), cleanFirebasePayload({
          [playerId]: player
        })),
        5000,
        'ไม่สามารถบันทึกข้อมูลผู้เล่นเข้าห้องได้'
      );
      console.log(`[FIREBASE_JOIN_WRITE_RESULT]
success=true
error=none`);
      console.log(`[JOIN_TARGET][PLAYER_WRITE]
roomId=${roomId}
playerId=${playerId}
success=true
errorCode=none
errorMessage=none`);
      debugTracer.recordEvent('PLAYER_WRITE', `SUCCESS playerId=${playerId} to rooms/${roomId}`, 'SUCCESS');
      debugTracer.update({
        playerWrite: true,
        playerId,
        joinedRoomId: room.roomId,
        joinedRoomCode: room.roomCode,
        joinResult: 'success',
        membership: 'confirmed'
      });
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[ROOM][PLAYER_WRITE][RESULT] path=rooms/${roomId}/players/${playerId} success=true`);
      }
    } catch (err: any) {
      console.log(`[FIREBASE_JOIN_WRITE_RESULT]
success=false
error=${err?.message || 'WRITE_FAILED'}`);
      console.log(`[JOIN_TARGET][PLAYER_WRITE]
roomId=${roomId}
playerId=${playerId}
success=false
errorCode=${err?.code || 'WRITE_FAILED'}
errorMessage=${err?.message}`);
      debugTracer.recordEvent('PLAYER_WRITE', `FAIL ${err?.message}`, 'FAIL');
      debugTracer.update({ playerWrite: false, joinResult: 'failed', errorCode: err?.code || 'WRITE_PLAYERS_FAILED', errorMessage: err?.message });
      console.error(`[JOIN_FORENSIC]
authUid=anonymous
profileUserId=${playerName}
playerId=${playerId}
service=FirebaseRoomService
roomCode=${targetCode}
roomId=${roomId}
roomRead=true
roomReadError=none
playerWrite=false
playerWriteError=${err?.message || err?.code}
joinResult=FAIL
publicRoomBefore=unknown
publicRoomAfter=unknown`);
      console.error('[ROOM][PLAYER_WRITE][ERROR]', {
        code: err?.code || 'WRITE_PLAYERS_FAILED',
        message: err?.message,
        path: `rooms/${roomId}/players/${playerId}`,
      });
      throw err;
    }

    try {
      await withTimeout(
        update(ref(db, `rooms/${roomId}/scores`), cleanFirebasePayload({
          [playerId]: 0
        })),
        5000,
        'ไม่สามารถบันทึกคะแนนเริ่มต้นได้'
      );
    } catch (err: any) {
      console.error('[ROOM][PLAYER_WRITE][ERROR]', {
        code: err?.code || 'WRITE_SCORES_FAILED',
        message: err?.message,
        path: `rooms/${roomId}/scores/${playerId}`,
      });
      throw err;
    }

    const updatedRoomSnap = await withTimeout(get(roomRef), 5000, 'ไม่สามารถดึงข้อมูลห้องล่าสุดได้');
    const finalRoom = normalizeRoom(updatedRoomSnap.val())!;

    console.log(`[JOIN_FORENSIC]
authUid=anonymous
profileUserId=${playerName}
playerId=${playerId}
service=FirebaseRoomService
roomCode=${finalRoom.roomCode}
roomId=${finalRoom.roomId}
roomRead=true
roomReadError=none
playerWrite=true
playerWriteError=none
joinResult=SUCCESS
publicRoomBefore=unknown
publicRoomAfter=unknown`);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[ROOM][JOIN][SUCCESS] roomId=${finalRoom.roomId} roomCode=${finalRoom.roomCode} playerId=${playerId}`);
    }

    return { room: finalRoom, playerId };
  }

  async getRoom(roomId: string): Promise<Room | null> {
    try {
      const { db, ref, get } = getFirebase();
      const snap = await get(ref(db, `rooms/${roomId}`));
      return normalizeRoom(snap.val());
    } catch {
      return null;
    }
  }

  async getRoomByCode(code: string): Promise<Room | null> {
    try {
      const { db, ref, get } = getFirebase();
      const targetCode = code.toUpperCase().trim();
      const codeSnap = await get(ref(db, `roomCodes/${targetCode}`));
      if (codeSnap.exists()) {
        const roomId = codeSnap.val();
        return this.getRoom(roomId);
      }
      return null;
    } catch {
      return null;
    }
  }

  async leaveRoom(roomId: string, playerId: string): Promise<void> {
    const { db, ref, get, update, remove } = getFirebase();
    
    // 1. Fetch current room state first
    const roomRef = ref(db, `rooms/${roomId}`);
    const snap = await get(roomRef);
    if (!snap.exists()) return;
    
    const room = normalizeRoom(snap.val());
    if (!room) return;

    // 2. Remove player
    await remove(ref(db, `rooms/${roomId}/players/${playerId}`));

    const remainingPlayers = Object.values(room.players || {}).filter((p) => p.playerId !== playerId);

    if (remainingPlayers.length === 0) {
      // Room empty -> clean up room, roomCode, and publicRooms
      await remove(roomRef);
      if (room.roomCode) {
        await remove(ref(db, `roomCodes/${room.roomCode}`));
      }
      await remove(ref(db, `publicRooms/${roomId}`)).catch(() => {});
    } else if (room.hostId === playerId) {
      // Host departed -> Migrate host to oldest remaining player
      const sorted = [...remainingPlayers].sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
      const nextHost = sorted[0];

      try {
        await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
          roomId: room.roomId,
          roomCode: room.roomCode,
          gameType: room.gameType,
          status: room.status,
          hostId: nextHost.playerId,
          [`players/${nextHost.playerId}/isHost`]: true,
          [`players/${nextHost.playerId}/ready`]: true,
        }));
      } catch (err) {
        console.warn('[ROOM][HOST_MIGRATION_WARN]', err);
      }
    }
  }

  async setReady(roomId: string, playerId: string, ready: boolean): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}/players/${playerId}`), cleanFirebasePayload({ ready }));
  }

  async updatePlayerName(roomId: string, playerId: string, newName: string): Promise<void> {
    const { db, ref, update } = getFirebase();
    const cleanName = (newName || 'ผู้เล่น').trim().substring(0, 30);
    const path = `rooms/${roomId}/players/${playerId}/name`;

    console.log(`[NAME_UPDATE]
playerId=${playerId}
oldName=unknown
newName=${cleanName}
roomId=${roomId}`);

    console.log(`[NAME_UPDATE_WRITE]
path=${path}
value=${cleanName}`);

    try {
      await update(ref(db, `rooms/${roomId}/players/${playerId}`), cleanFirebasePayload({ name: cleanName }));
      console.log(`[NAME_UPDATE_WRITE_RESULT]
success=true
error=none`);

      // Read back immediately to verify
      const verifySnap = await get(ref(db, `rooms/${roomId}/players/${playerId}/name`));
      console.log(`[NAME_VERIFY_READ]
path=${path}
exists=${verifySnap.exists()}
firebaseName=${verifySnap.exists() ? verifySnap.val() : 'none'}`);
    } catch (err: any) {
      console.log(`[NAME_UPDATE_WRITE_RESULT]
success=false
error=${err?.message || 'WRITE_FAILED'}`);
      throw err;
    }
  }

  async startGame(roomId: string, _hostId: string): Promise<void> {
    const { db, ref, update, remove } = getFirebase();
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      status: 'playing',
      gamePhase: 'starting',
      currentRound: 1
    }));
    // Unpublish public room when game starts
    await remove(ref(db, `publicRooms/${roomId}`)).catch(() => {});
  }

  subscribeToRoom(roomId: string, callback: (room: Room | null) => void): () => void {
    let unsubscribe = () => {};

    console.log(`[PLAYER_LISTENER_START]
roomId=${roomId}
path=rooms/${roomId}/players`);

    let prevPlayersMap: Record<string, string> = {};

    try {
      const { db, ref, onValue, off } = getFirebase();
      const roomRef = ref(db, `rooms/${roomId}`);
      const listener = onValue(roomRef, (snapshot) => {
        const norm = normalizeRoom(snapshot.val());
        if (norm) {
          const currentPlayers = norm.players || {};
          const currentIds = Object.keys(currentPlayers);
          const changedPlayerIds: string[] = [];

          currentIds.forEach((pId) => {
            const oldName = prevPlayersMap[pId];
            const newName = currentPlayers[pId]?.name;
            if (oldName && newName && oldName !== newName) {
              changedPlayerIds.push(pId);
              console.log(`[PLAYER_NAME_SYNC]
playerId=${pId}
oldName=${oldName}
newName=${newName}`);
            }
          });

          console.log(`[PLAYER_LISTENER_UPDATE]
roomId=${roomId}
playersCount=${currentIds.length}
changedPlayerIds=[${changedPlayerIds.join(',')}]`);

          // Update previous players map
          prevPlayersMap = {};
          currentIds.forEach((pId) => {
            prevPlayersMap[pId] = currentPlayers[pId]?.name || '';
          });
        }

        if (typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV) {
          console.log('[FIREBASE ROOM UPDATE]', {
            roomId: norm?.roomId,
            gamePhase: norm?.gamePhase,
            currentRound: norm?.currentRound,
            questionText: norm?.currentQuestion?.text,
            revealed: norm?.revealed
          });
        }
        callback(norm);
      });
      unsubscribe = () => off(roomRef, 'value', listener);
    } catch (err) {
      console.error('Firebase subscribe error:', err);
      callback(null);
    }

    return () => {
      unsubscribe();
    };
  }

  async submitAnswer(roomId: string, playerId: string, answer: string): Promise<void> {
    const { db, ref, update } = getFirebase();
    // Atomic multi-path update preventing any lost updates during simultaneous submissions
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      [`answers/${playerId}`]: answer,
      [`submittedPlayersMap/${playerId}`]: true
    }));
  }

  async revealAnswers(roomId: string, _hostId: string, revealedAnswer?: string): Promise<void> {
    const { db, ref, update } = getFirebase();
    const updatePayload: Record<string, any> = {
      revealed: true,
      gamePhase: 'revealing'
    };
    if (revealedAnswer !== undefined) {
      updatePayload.revealedAnswer = revealedAnswer;
    }
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload(updatePayload));
  }

  async updateScores(roomId: string, scores: Record<string, number>): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}/scores`), cleanFirebasePayload(scores));
  }

  async nextRound(roomId: string, _hostId: string, question: Question): Promise<void> {
    const { db, ref, get, update } = getFirebase();
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    const room = normalizeRoom(roomSnap.val());

    // Clean question to ensure zero undefined fields are passed to Firebase
    const cleanQuestion: Record<string, any> = {
      id: question.id || `q-${Date.now()}`,
      text: question.text || 'โจทย์ข้อต่อไป',
    };
    if (question.optionA !== undefined && question.optionA !== null) cleanQuestion.optionA = question.optionA;
    if (question.optionB !== undefined && question.optionB !== null) cleanQuestion.optionB = question.optionB;
    if (question.options !== undefined && question.options !== null) cleanQuestion.options = question.options;
    if (question.hint !== undefined && question.hint !== null) cleanQuestion.hint = question.hint;
    if (question.answer !== undefined && question.answer !== null) cleanQuestion.answer = question.answer;
    if (question.category !== undefined && question.category !== null) cleanQuestion.category = question.category;
    if (question.variantId !== undefined && question.variantId !== null) cleanQuestion.variantId = question.variantId;
    if (question.variantName !== undefined && question.variantName !== null) cleanQuestion.variantName = question.variantName;
    if (question.difficulty !== undefined && question.difficulty !== null) cleanQuestion.difficulty = question.difficulty;
    if (question.mode !== undefined && question.mode !== null) cleanQuestion.mode = question.mode;
    if (question.timeLimit !== undefined && question.timeLimit !== null) cleanQuestion.timeLimit = question.timeLimit;
    if (question.startedAt !== undefined && question.startedAt !== null) cleanQuestion.startedAt = question.startedAt;
    if (question.endsAt !== undefined && question.endsAt !== null) cleanQuestion.endsAt = question.endsAt;
    if (question.metadata !== undefined && question.metadata !== null) cleanQuestion.metadata = question.metadata;

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      currentRound: (room?.currentRound || 0) + 1,
      currentQuestion: cleanQuestion,
      answers: null,
      submittedPlayers: null,
      submittedPlayersMap: null,
      revealed: false,
      revealedAnswer: null,
      gamePhase: 'answering'
    }));
  }

  async finishGame(roomId: string, _hostId: string): Promise<void> {
    const { db, ref, get, update } = getFirebase();
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    if (!roomSnap.exists()) return;
    const room = normalizeRoom(roomSnap.val());
    if (!room) return;

    // Calculate winner & update party scores + game history
    const scores = room.scores || {};
    let highestScore = -Infinity;
    let winnerId = '';
    let winnerName = 'ไม่มีผู้ชนะ';

    for (const [pId, score] of Object.entries(scores)) {
      if (score > highestScore) {
        highestScore = score;
        winnerId = pId;
        winnerName = room.players[pId]?.name || 'ผู้ชนะ';
      }
    }

    const currentPartyScores = room.partyScores || {};
    const updatedPartyScores: Record<string, number> = { ...currentPartyScores };
    for (const [pId, score] of Object.entries(scores)) {
      updatedPartyScores[pId] = (updatedPartyScores[pId] || 0) + (score || 0);
    }

    const gameDef = GAME_DEFINITIONS.find((g) => g.id === room.gameType);
    const historyEntry: GameHistoryRecord = {
      gameId: room.gameType,
      gameName: gameDef?.name || room.gameType,
      winnerId,
      winnerName,
      scores: { ...scores },
      completedAt: Date.now(),
    };

    const currentHistory = room.gameHistory || [];
    const updatedHistory = [...currentHistory, historyEntry];

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      status: 'finished',
      gamePhase: 'finished',
      partyScores: updatedPartyScores,
      gameHistory: updatedHistory,
    }));
  }

  async updateGameNight(roomId: string, gameNight: any): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      gameNight
    }));
  }

  async switchGame(roomId: string, gameType: GameType): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      gameType,
      status: 'playing',
      gamePhase: 'starting',
      currentRound: 1,
      currentQuestion: null,
      answers: null,
      submittedPlayers: null,
      submittedPlayersMap: null,
      revealed: false,
      revealedAnswer: null,
      gameSpecificState: null,
      gameSessionId: `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      gameSessionSeed: Date.now() % 100000,
    }));
  }

  async selectGame(roomId: string, gameType: GameType): Promise<void> {
    const { db, ref, get, update } = getFirebase();
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    const room = roomSnap.exists() ? normalizeRoom(roomSnap.val()) : null;

    // Reset players ready status except host
    const playerUpdates: Record<string, any> = {};
    if (room && room.players) {
      for (const [pId, p] of Object.entries(room.players)) {
        if (!p.isHost) {
          playerUpdates[`players/${pId}/ready`] = false;
        }
      }
    }

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      gameType,
      status: 'waiting',
      gamePhase: 'waiting',
      currentRound: 1,
      currentQuestion: null,
      answers: null,
      submittedPlayers: null,
      submittedPlayersMap: null,
      revealed: false,
      revealedAnswer: null,
      gameSpecificState: null,
      gameSessionId: `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      gameSessionSeed: Date.now() % 100000,
      ...playerUpdates,
    }));
  }

  async returnToLobby(roomId: string): Promise<void> {
    const { db, ref, get, update } = getFirebase();
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    const room = roomSnap.exists() ? normalizeRoom(roomSnap.val()) : null;

    const playerUpdates: Record<string, any> = {};
    if (room && room.players) {
      for (const [pId, p] of Object.entries(room.players)) {
        if (!p.isHost) {
          playerUpdates[`players/${pId}/ready`] = false;
        }
      }
    }

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      status: 'waiting',
      gamePhase: 'waiting',
      currentRound: 1,
      currentQuestion: null,
      answers: null,
      submittedPlayers: null,
      submittedPlayersMap: null,
      revealed: false,
      revealedAnswer: null,
      gameSpecificState: null,
      ...playerUpdates,
    }));
  }

  async playAgain(roomId: string): Promise<void> {
    const { db, ref, get, update } = getFirebase();
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    const room = roomSnap.exists() ? normalizeRoom(roomSnap.val()) : null;

    const resetScores: Record<string, number> = {};
    if (room && room.players) {
      for (const pId of Object.keys(room.players)) {
        resetScores[pId] = 0;
      }
    }

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      status: 'playing',
      gamePhase: 'starting',
      currentRound: 1,
      currentQuestion: null,
      answers: null,
      submittedPlayers: null,
      submittedPlayersMap: null,
      revealed: false,
      revealedAnswer: null,
      gameSpecificState: null,
      gameSessionId: `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      gameSessionSeed: Date.now() % 100000,
      scores: resetScores,
    }));
  }

  async randomNextGame(roomId: string): Promise<GameType> {
    const { db, ref, get } = getFirebase();
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    const room = roomSnap.exists() ? normalizeRoom(roomSnap.val()) : null;
    const currentGame = room?.gameType;

    const prodGames = GAME_DEFINITIONS.filter(
      (g) => (g.status || 'PRODUCTION') === 'PRODUCTION' && g.id !== currentGame
    );
    const selected = prodGames[Math.floor(Math.random() * prodGames.length)];
    const newGameId = selected?.id || 'guess-my-answer';

    if (room) {
      await this.selectGame(roomId, newGameId);
    }
    return newGameId;
  }

  async setScoreMode(roomId: string, mode: 'per_game' | 'party_total'): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      scoreMode: mode
    }));
  }
}
