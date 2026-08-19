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

function getFirebase() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const databaseURL = import.meta.env.VITE_FIREBASE_DATABASE_URL;

  if (!apiKey) {
    throw new Error('Firebase not configured');
  }

  const app = getApps().length > 0 ? getApp() : initializeApp({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: databaseURL || 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  });

  const db = databaseURL ? getDatabase(app, databaseURL) : getDatabase(app);
  return { db, ref, set, get, update, onValue, off, remove };
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export class FirebaseRoomService implements IRoomService {
  async createRoom(hostName: string, gameType: GameType): Promise<{ room: Room; playerId: string }> {
    const { db, ref, set } = getFirebase();
    const roomId = generateId();
    const roomCode = generateRoomCode();
    const hostId = generateId();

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

    await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(room));

    try {
      await set(ref(db, `roomCodes/${roomCode}`), roomId);
    } catch {
      // Ignored
    }

    return { room, playerId: hostId };
  }

  async joinRoom(roomCode: string, playerName: string): Promise<{ room: Room; playerId: string }> {
    const { db, ref, get, update } = getFirebase();
    const targetCode = roomCode.toUpperCase().trim();

    let roomId: string | null = null;

    try {
      const codeRef = ref(db, `roomCodes/${targetCode}`);
      const codeSnap = await get(codeRef);
      if (codeSnap.exists()) {
        roomId = codeSnap.val();
      }
    } catch {
      // Ignored
    }

    if (!roomId) {
      const roomsRef = ref(db, 'rooms');
      const roomsSnap = await get(roomsRef);
      if (roomsSnap.exists()) {
        const roomsData = roomsSnap.val() as Record<string, any>;
        for (const [rId, rData] of Object.entries(roomsData)) {
          if (rData && rData.roomCode === targetCode) {
            roomId = rId;
            break;
          }
        }
      }
    }

    if (!roomId) {
      throw new Error('ไม่พบห้องที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง');
    }

    const roomRef = ref(db, `rooms/${roomId}`);
    const roomSnap = await get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('ไม่พบข้อมูลห้อง');
    }

    const room = normalizeRoom(roomSnap.val());
    if (!room) throw new Error('ไม่พบข้อมูลห้อง');

    if (room.status !== 'waiting') {
      throw new Error('เกมในห้องนี้ได้เริ่มไปแล้ว');
    }

    const playerId = generateId();
    const player: Player = {
      playerId,
      name: playerName,
      score: 0,
      ready: false,
      isHost: false,
      joinedAt: Date.now()
    };

    await update(ref(db, `rooms/${roomId}/players`), cleanFirebasePayload({
      [playerId]: player
    }));

    await update(ref(db, `rooms/${roomId}/scores`), cleanFirebasePayload({
      [playerId]: 0
    }));

    const updatedRoomSnap = await get(roomRef);
    return { room: normalizeRoom(updatedRoomSnap.val())!, playerId };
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
      // Room empty -> clean up
      await remove(roomRef);
      if (room.roomCode) {
        await remove(ref(db, `roomCodes/${room.roomCode}`));
      }
    } else if (room.hostId === playerId) {
      // Host departed -> Migrate host to oldest remaining player
      const sorted = [...remainingPlayers].sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
      const nextHost = sorted[0];

      await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
        hostId: nextHost.playerId,
        [`players/${nextHost.playerId}/isHost`]: true,
        [`players/${nextHost.playerId}/ready`]: true,
      }));
    }
  }

  async setReady(roomId: string, playerId: string, ready: boolean): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}/players/${playerId}`), cleanFirebasePayload({ ready }));
  }

  async startGame(roomId: string, _hostId: string): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      status: 'playing',
      gamePhase: 'starting',
      currentRound: 1
    }));
  }

  subscribeToRoom(roomId: string, callback: (room: Room | null) => void): () => void {
    let unsubscribe = () => {};

    try {
      const { db, ref, onValue, off } = getFirebase();
      const roomRef = ref(db, `rooms/${roomId}`);
      const listener = onValue(roomRef, (snapshot) => {
        const norm = normalizeRoom(snapshot.val());
        if (import.meta.env.DEV) {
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

  async revealAnswers(roomId: string, _hostId: string): Promise<void> {
    const { db, ref, update } = getFirebase();
    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      revealed: true,
      gamePhase: 'revealing'
    }));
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
    if (question.metadata !== undefined && question.metadata !== null) cleanQuestion.metadata = question.metadata;

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload({
      currentRound: (room?.currentRound || 0) + 1,
      currentQuestion: cleanQuestion,
      answers: null,
      submittedPlayers: null,
      submittedPlayersMap: null,
      revealed: false,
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
      revealed: false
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
