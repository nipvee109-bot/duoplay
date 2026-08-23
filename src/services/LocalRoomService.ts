import type { IRoomService } from './RoomService';
import type { Room, GameType, Question, Player, GameHistoryRecord } from '../types';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import { normalizeQuestion } from '../games/utils/gameFlowUtils';

const memoryStore: Record<string, string> = {};

function getLocalItem(key: string): string | null {
  if (typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(key);
    } catch {}
  }
  return memoryStore[key] || null;
}

function setLocalItem(key: string, value: string): void {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, value);
      return;
    } catch {}
  }
  memoryStore[key] = value;
}

function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

export class LocalRoomService implements IRoomService {
  private getRooms(): Record<string, Room> {
    try {
      const data = getLocalItem('duoplay_rooms');
      const parsed = data ? JSON.parse(data) : {};
      const sanitized: Record<string, Room> = {};
      for (const [rId, r] of Object.entries(parsed)) {
        if (r && typeof r === 'object') {
          sanitized[rId] = {
            ...(r as any),
            players: (r as any).players || {},
            scores: (r as any).scores || {},
            answers: (r as any).answers || {},
            submittedPlayers: Array.isArray((r as any).submittedPlayers) ? (r as any).submittedPlayers : [],
            currentRound: Math.max(0, Number((r as any).currentRound) || 0),
            maxRounds: Math.max(1, Number((r as any).maxRounds) || 10),
            timer: Math.max(0, Number((r as any).timer) || 0),
            revealed: Boolean((r as any).revealed),
          };
        }
      }
      return sanitized;
    } catch {
      return {};
    }
  }

  private saveRooms(rooms: Record<string, Room>) {
    try {
      setLocalItem('duoplay_rooms', JSON.stringify(rooms));
    } catch (e) {
      console.warn('Local save failed:', e);
    }
  }

  private notify(roomId: string, room: Room | null) {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(`duoplay_room_${roomId}`);
        channel.postMessage(room);
        channel.close();
      }
    } catch {}
  }

  async createRoom(hostName: string, gameType: GameType) {
    const rooms = this.getRooms();
    const roomId = generateId();
    const playerId = generateId();
    const roomCode = generateCode();

    const host: Player = {
      playerId,
      name: hostName,
      score: 0,
      ready: true,
      isHost: true,
      joinedAt: Date.now()
    };

    const room: Room = {
      roomId,
      roomCode,
      hostId: playerId,
      gameType,
      players: { [playerId]: host },
      status: 'waiting',
      gamePhase: 'waiting',
      currentRound: 0,
      maxRounds: 10,
      scores: { [playerId]: 0 },
      currentQuestion: null,
      answers: {},
      submittedPlayers: [],
      revealed: false,
      timer: 0,
      createdAt: Date.now()
    };

    rooms[roomId] = room;
    this.saveRooms(rooms);
    return { room, playerId };
  }

  async joinRoom(roomCodeOrId: string, playerName: string) {
    const rooms = this.getRooms();
    const raw = (roomCodeOrId || '').trim();
    const target = raw.toUpperCase();
    const room = Object.values(rooms).find(r => r.roomCode?.toUpperCase() === target || r.roomId === raw || r.roomId?.toUpperCase() === target);
    if (!room) throw new Error('ไม่พบห้องที่ระบุ กรุณาตรวจสอบรหัสห้องอีกครั้ง');
    if (room.status !== 'waiting') throw new Error('เกมในห้องนี้ได้เริ่มไปแล้ว');

    const playerId = generateId();
    room.players[playerId] = {
      playerId,
      name: playerName,
      score: 0,
      ready: false,
      isHost: false,
      joinedAt: Date.now()
    };
    room.scores[playerId] = 0;

    rooms[room.roomId] = room;
    this.saveRooms(rooms);
    this.notify(room.roomId, room);

    return { room, playerId };
  }

  async getRoom(roomId: string): Promise<Room | null> {
    const rooms = this.getRooms();
    return rooms[roomId] || null;
  }

  async getRoomByCode(code: string): Promise<Room | null> {
    const rooms = this.getRooms();
    const targetCode = code.toUpperCase().trim();
    const found = Object.values(rooms).find((r) => r.roomCode === targetCode);
    return found || null;
  }

  async leaveRoom(roomId: string, playerId: string) {
    const rooms = this.getRooms();
    const room = rooms[roomId];
    if (room) {
      delete room.players[playerId];
      const remaining = Object.values(room.players || {});
      if (remaining.length === 0) {
        delete rooms[roomId];
      } else if (room.hostId === playerId) {
        const sorted = [...remaining].sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
        const newHost = sorted[0];
        room.hostId = newHost.playerId;
        room.players[newHost.playerId].isHost = true;
        room.players[newHost.playerId].ready = true;
      }
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId] || null);
    }
  }

  async setReady(roomId: string, playerId: string, ready: boolean) {
    const rooms = this.getRooms();
    if (rooms[roomId] && rooms[roomId].players[playerId]) {
      rooms[roomId].players[playerId].ready = ready;
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async updatePlayerName(roomId: string, playerId: string, newName: string) {
    const rooms = this.getRooms();
    if (rooms[roomId] && rooms[roomId].players[playerId]) {
      const cleanName = (newName || 'ผู้เล่น').trim().substring(0, 30);
      rooms[roomId].players[playerId].name = cleanName;
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async startGame(roomId: string) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      rooms[roomId].status = 'playing';
      rooms[roomId].gamePhase = 'starting';
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  subscribeToRoom(roomId: string, callback: (room: Room | null) => void) {
    let channel: any = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(`duoplay_room_${roomId}`);
        channel.onmessage = (event: any) => callback(event.data);
      }
    } catch {}
    
    // Initial fetch
    const rooms = this.getRooms();
    if (rooms[roomId]) callback(rooms[roomId]);

    return () => {
      if (channel) channel.close();
    };
  }

  async submitAnswer(roomId: string, playerId: string, answer: string) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      if (!rooms[roomId].answers) rooms[roomId].answers = {};
      if (!Array.isArray(rooms[roomId].submittedPlayers)) rooms[roomId].submittedPlayers = [];

      rooms[roomId].answers[playerId] = answer;
      if (!rooms[roomId].submittedPlayers.includes(playerId)) {
        rooms[roomId].submittedPlayers.push(playerId);
      }
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async revealAnswers(roomId: string, _hostId: string, revealedAnswer?: string) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      rooms[roomId].revealed = true;
      rooms[roomId].gamePhase = 'revealing';
      if (revealedAnswer !== undefined) {
        rooms[roomId].revealedAnswer = revealedAnswer;
      }
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async updateScores(roomId: string, scores: Record<string, number>) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      rooms[roomId].scores = scores;
      for (const pId in scores) {
        if (rooms[roomId].players[pId]) {
          rooms[roomId].players[pId].score = scores[pId];
        }
      }
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async nextRound(roomId: string, _hostId: string, question: Question) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      rooms[roomId].currentRound += 1;
      rooms[roomId].currentQuestion = normalizeQuestion(question);
      rooms[roomId].gamePhase = 'answering';
      rooms[roomId].answers = {};
      rooms[roomId].submittedPlayers = [];
      rooms[roomId].revealed = false;
      rooms[roomId].revealedAnswer = undefined;
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async finishGame(roomId: string, _hostId: string) {
    const rooms = this.getRooms();
    const room = rooms[roomId];
    if (room) {
      room.status = 'finished';
      room.gamePhase = 'finished';

      // Record Party Score & Game History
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

      // Update partyScores
      if (!room.partyScores) room.partyScores = {};
      for (const [pId, score] of Object.entries(scores)) {
        room.partyScores[pId] = (room.partyScores[pId] || 0) + (score || 0);
      }

      // Record History Entry
      const gameDef = GAME_DEFINITIONS.find((g) => g.id === room.gameType);
      const historyEntry: GameHistoryRecord = {
        gameId: room.gameType,
        gameName: gameDef?.name || room.gameType,
        winnerId,
        winnerName,
        scores: { ...scores },
        completedAt: Date.now(),
      };

      if (!room.gameHistory) room.gameHistory = [];
      room.gameHistory.push(historyEntry);

      this.saveRooms(rooms);
      this.notify(roomId, room);
    }
  }

  async updateGameNight(roomId: string, gameNight: any) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      rooms[roomId].gameNight = gameNight;
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async switchGame(roomId: string, gameType: GameType) {
    const rooms = this.getRooms();
    if (rooms[roomId]) {
      rooms[roomId].gameType = gameType;
      rooms[roomId].status = 'playing';
      rooms[roomId].gamePhase = 'starting';
      rooms[roomId].currentRound = 1;
      rooms[roomId].currentQuestion = null;
      rooms[roomId].answers = {};
      rooms[roomId].submittedPlayers = [];
      rooms[roomId].revealed = false;
      this.saveRooms(rooms);
      this.notify(roomId, rooms[roomId]);
    }
  }

  async selectGame(roomId: string, gameType: GameType) {
    const rooms = this.getRooms();
    const room = rooms[roomId];
    if (room) {
      room.gameType = gameType;
      room.status = 'waiting';
      room.gamePhase = 'waiting';
      room.currentRound = 1;
      room.currentQuestion = null;
      room.answers = {};
      room.submittedPlayers = [];
      room.revealed = false;
      room.revealedAnswer = undefined;
      room.gameSpecificState = undefined;
      room.gameSessionId = `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      // Reset players ready status except host
      for (const p of Object.values(room.players || {})) {
        if (!p.isHost) p.ready = false;
      }
      this.saveRooms(rooms);
      this.notify(roomId, room);
    }
  }

  async returnToLobby(roomId: string) {
    const rooms = this.getRooms();
    const room = rooms[roomId];
    if (room) {
      room.status = 'waiting';
      room.gamePhase = 'waiting';
      room.currentRound = 1;
      room.currentQuestion = null;
      room.answers = {};
      room.submittedPlayers = [];
      room.revealed = false;
      room.revealedAnswer = undefined;
      room.gameSpecificState = undefined;
      // Reset players ready status except host
      for (const p of Object.values(room.players || {})) {
        if (!p.isHost) p.ready = false;
      }
      this.saveRooms(rooms);
      this.notify(roomId, room);
    }
  }

  async playAgain(roomId: string) {
    const rooms = this.getRooms();
    const room = rooms[roomId];
    if (room) {
      room.status = 'playing';
      room.gamePhase = 'starting';
      room.currentRound = 1;
      room.currentQuestion = null;
      room.answers = {};
      room.submittedPlayers = [];
      room.revealed = false;
      room.revealedAnswer = undefined;
      room.gameSpecificState = undefined;
      room.gameSessionId = `gs_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      // Reset current game scores for fresh match
      const resetScores: Record<string, number> = {};
      for (const pId of Object.keys(room.players || {})) {
        resetScores[pId] = 0;
      }
      room.scores = resetScores;
      this.saveRooms(rooms);
      this.notify(roomId, room);
    }
  }

  async randomNextGame(roomId: string): Promise<GameType> {
    const rooms = this.getRooms();
    const room = rooms[roomId];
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

  async setScoreMode(roomId: string, mode: 'per_game' | 'party_total') {
    const rooms = this.getRooms();
    const room = rooms[roomId];
    if (room) {
      room.scoreMode = mode;
      this.saveRooms(rooms);
      this.notify(roomId, room);
    }
  }
}
