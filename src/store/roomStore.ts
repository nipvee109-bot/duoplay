import { create } from 'zustand';
import type { Room, GameType, Question, ConnectionStatus, RoomSession, GameNightState } from '../types';
import { getRoomService } from '../services';
import { LocalRoomService } from '../services/LocalRoomService';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import toast from 'react-hot-toast';

const SESSION_KEY = 'duoplay_session';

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
  revealAnswers: () => Promise<void>;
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
}

// Session Helpers
function saveSession(room: Room, playerId: string, playerName: string) {
  const session: RoomSession = {
    roomId: room.roomId,
    roomCode: room.roomCode,
    playerId,
    playerName,
    joinedAt: room.players[playerId]?.joinedAt || Date.now(),
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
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

  // Setup browser network listener
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      set({ connectionStatus: 'connected' });
      const { room, playerId } = get();
      if (room && playerId) {
        get().subscribe(room.roomId, playerId);
      }
    });

    window.addEventListener('offline', () => {
      set({ connectionStatus: 'disconnected' });
    });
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
      if (unsubscribe) unsubscribe();
      set({ connectionStatus: 'connecting' });

      unsubscribe = activeService.subscribeToRoom(roomId, (room) => {
        if (!room) {
          clearSession();
          set({ room: null, error: 'ห้องถูกปิดแล้ว', connectionStatus: 'connected', isRestoring: false });
        } else {
          // Check if this player still exists in room
          const playerExists = Boolean(room.players && room.players[playerId]);
          const currentIsHost = room.hostId === playerId;

          // Detect Host Migration
          if (lastHostId && lastHostId !== room.hostId) {
            const newHostName = room.players[room.hostId]?.name || 'ผู้เล่น';
            if (currentIsHost) {
              toast.success('👑 คุณได้รับแต่งตั้งเป็นหัวหน้าห้องคนใหม่!', { duration: 4000 });
            } else {
              toast(`👑 ${newHostName} เป็นหัวหน้าห้องคนใหม่`, { icon: '👑', duration: 4000 });
            }
          }
          lastHostId = room.hostId;

          if (playerExists) {
            set({
              room,
              playerId,
              isHost: currentIsHost,
              connectionStatus: 'connected',
              error: null,
              isRestoring: false
            });
          } else {
            // Player was removed or room reset
            clearSession();
            set({ room: null, error: 'คุณถูกนำออกจากห้อง', connectionStatus: 'connected', isRestoring: false });
          }
        }
      });
    },

    restoreSession: async () => {
      const session = getStoredSession();
      if (!session) {
        set({ isRestoring: false });
        return false;
      }

      set({ loading: true, isRestoring: true, error: null });
      try {
        let room = await activeService.getRoom(session.roomId);
        if (!room) {
          // Also try looking up by roomCode if roomId lookup fails
          if (session.roomCode) {
            room = await activeService.getRoomByCode(session.roomCode);
          }
        }
        if (!room) {
          // Try local fallback
          const localService = new LocalRoomService();
          room = await localService.getRoom(session.roomId);
          if (!room && session.roomCode) {
            room = await localService.getRoomByCode(session.roomCode);
          }
          if (room) activeService = localService;
        }

        if (room && room.players && room.players[session.playerId]) {
          set({
            room,
            playerId: session.playerId,
            isHost: room.hostId === session.playerId,
            loading: false,
            isRestoring: false,
            connectionStatus: 'connected'
          });
          lastHostId = room.hostId;
          get().subscribe(room.roomId, session.playerId);
          return true;
        } else {
          clearSession();
          set({ loading: false, isRestoring: false });
          return false;
        }
      } catch (err) {
        console.warn('Failed to restore session:', err);
        clearSession();
        set({ loading: false, isRestoring: false });
        return false;
      }
    },

    createRoom: async (hostName, gameType) => {
      set({ loading: true, error: null });
      try {
        const { room, playerId } = await activeService.createRoom(hostName, gameType);
        lastHostId = room.hostId;
        saveSession(room, playerId, hostName);
        set({ room, playerId, isHost: true, loading: false, connectionStatus: 'connected' });
        get().subscribe(room.roomId, playerId);
        return { room, playerId };
      } catch (e: any) {
        console.warn('Primary room service failed, falling back to local service:', e);
        try {
          activeService = new LocalRoomService();
          const { room, playerId } = await activeService.createRoom(hostName, gameType);
          lastHostId = room.hostId;
          saveSession(room, playerId, hostName);
          set({ room, playerId, isHost: true, loading: false, connectionStatus: 'connected' });
          get().subscribe(room.roomId, playerId);
          return { room, playerId };
        } catch (fallbackErr: any) {
          set({ error: fallbackErr.message || 'ไม่สามารถสร้างห้องได้', loading: false });
          throw fallbackErr;
        }
      }
    },

    joinRoom: async (code, name) => {
      set({ loading: true, error: null });
      try {
        const { room, playerId } = await activeService.joinRoom(code, name);
        lastHostId = room.hostId;
        saveSession(room, playerId, name);
        set({ room, playerId, isHost: false, loading: false, connectionStatus: 'connected' });
        get().subscribe(room.roomId, playerId);
        return { room, playerId };
      } catch (e: any) {
        // Try local fallback if not found in active service
        if (activeService !== getRoomService()) {
          set({ error: e.message, loading: false });
          throw e;
        }
        try {
          const localService = new LocalRoomService();
          const { room, playerId } = await localService.joinRoom(code, name);
          activeService = localService;
          lastHostId = room.hostId;
          saveSession(room, playerId, name);
          set({ room, playerId, isHost: false, loading: false, connectionStatus: 'connected' });
          get().subscribe(room.roomId, playerId);
          return { room, playerId };
        } catch {
          set({ error: e.message || 'ไม่พบห้องที่ระบุ', loading: false });
          throw e;
        }
      }
    },

    leaveRoom: async () => {
      const { room, playerId } = get();
      if (room && playerId) {
        try {
          await activeService.leaveRoom(room.roomId, playerId);
        } catch (e) {
          console.warn('Error leaving room:', e);
        }
        if (unsubscribe) unsubscribe();
        clearSession();
        lastHostId = null;
        set({ room: null, playerId: null, isHost: false });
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
        await activeService.startGame(room.roomId, room.hostId);
      }
    },

    submitAnswer: async (answer) => {
      const { room, playerId } = get();
      if (room && playerId) {
        // Prevent duplicate answers in the same round
        const alreadySubmitted = (room.submittedPlayers || []).includes(playerId);
        if (alreadySubmitted && room.answers && room.answers[playerId] === answer) {
          return;
        }
        await activeService.submitAnswer(room.roomId, playerId, answer);
      }
    },

    revealAnswers: async () => {
      const { room } = get();
      if (room) {
        await activeService.revealAnswers(room.roomId, room.hostId);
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

      // Shuffle and pick totalGames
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

      // Add current game scores to cumulative
      Object.entries(currentScores).forEach(([pId, s]) => {
        newCumulative[pId] = (newCumulative[pId] || 0) + (s || 0);
      });

      const nextIndex = gn.currentIndex + 1;
      const completed = [...(gn.completedGames || []), room.gameType];

      if (nextIndex >= gn.totalGames) {
        // Game Night complete!
        const updatedGN: GameNightState = {
          ...gn,
          cumulativeScores: newCumulative,
          completedGames: completed,
          isFinished: true
        };
        await activeService.updateGameNight(room.roomId, updatedGN);
        await activeService.finishGame(room.roomId, room.hostId);
      } else {
        // Next game in queue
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
