import type { Room, Question } from '../../types';
import { normalizeQuestion, isLastRound, getSafeMaxRounds } from './gameFlowUtils';
import { trackEvent } from '../../services/analyticsService';

// In-memory set of executed transitions to ensure idempotency across multiple rapid clicks or events
const executedTransitions = new Set<string>();

// Keep set size bounded to prevent memory leaks in long sessions
const MAX_TRANSITION_HISTORY = 500;

export function generateTransitionId(
  roomId: string,
  gameType: string,
  currentRound: number,
  action: string
): string {
  return `${roomId}_${gameType}_${currentRound}_${action}_${Date.now().toString(36)}`;
}

export function isTransitionExecuted(transitionKey: string): boolean {
  return executedTransitions.has(transitionKey);
}

export function recordTransitionExecuted(transitionKey: string): void {
  if (executedTransitions.size >= MAX_TRANSITION_HISTORY) {
    const firstKey = executedTransitions.values().next().value;
    if (firstKey) executedTransitions.delete(firstKey);
  }
  executedTransitions.add(transitionKey);
}

/**
 * Safely computes remaining seconds from server timestamp or fallback
 */
export function getSafeTimer(endsAt: number | null | undefined, durationSeconds: number = 30): number {
  if (!endsAt || isNaN(Number(endsAt))) return Math.max(0, durationSeconds);
  const diffMs = Number(endsAt) - Date.now();
  return Math.max(0, Math.ceil(diffMs / 1000));
}

/**
 * Normalizes timer value to non-negative integer
 */
export function normalizeTimer(timer: any, fallbackSeconds: number = 30): number {
  if (timer === null || timer === undefined) return fallbackSeconds;
  const num = Number(timer);
  return isNaN(num) || num < 0 ? 0 : Math.floor(num);
}

/**
 * Checks if timer has expired (<= 0)
 */
export function isTimerExpired(timer: number | null | undefined): boolean {
  if (timer === null || timer === undefined) return false;
  return Number(timer) <= 0;
}

/**
 * Validates Host State vs Guest State parity to prevent desync
 */
export function checkRoomStateConsistency(
  hostRoom: Room | null,
  guestRoom: Room | null
): { isConsistent: boolean; mismatchedFields: string[] } {
  if (!hostRoom || !guestRoom) {
    return { isConsistent: hostRoom === guestRoom, mismatchedFields: ['room_nullability'] };
  }

  const mismatches: string[] = [];

  if (hostRoom.gameType !== guestRoom.gameType) mismatches.push('gameType');
  if (hostRoom.currentRound !== guestRoom.currentRound) mismatches.push('currentRound');
  if (hostRoom.gamePhase !== guestRoom.gamePhase) mismatches.push('gamePhase');
  if (hostRoom.revealed !== guestRoom.revealed) mismatches.push('revealed');
  if (hostRoom.currentQuestion?.id !== guestRoom.currentQuestion?.id) mismatches.push('questionId');
  if (hostRoom.currentQuestion?.text !== guestRoom.currentQuestion?.text) mismatches.push('questionText');

  return {
    isConsistent: mismatches.length === 0,
    mismatchedFields: mismatches,
  };
}

export interface StuckDiagnostic {
  roomId: string;
  gameId: string;
  currentRound: number;
  maxRounds: number;
  gamePhase: string;
  hostId: string;
  currentQuestionId: string | null;
  timestamp: number;
  inactiveDurationMs: number;
  submittedCount: number;
  totalPlayers: number;
}

/**
 * Detects if a room has remained in active answering or revealing phase without progression past threshold
 */
export function detectStuckState(
  room: Room | null,
  lastActivityTime: number,
  thresholdMs: number = 45000
): { isStuck: boolean; diagnostic: StuckDiagnostic | null } {
  if (!room || room.status !== 'playing' || room.gamePhase === 'finished') {
    return { isStuck: false, diagnostic: null };
  }

  const inactiveDurationMs = Date.now() - (lastActivityTime || Date.now());
  const isStuck = inactiveDurationMs > thresholdMs;

  const totalPlayers = Object.keys(room.players || {}).length;
  const submittedCount = Array.isArray(room.submittedPlayers) ? room.submittedPlayers.length : 0;

  const diagnostic: StuckDiagnostic = {
    roomId: room.roomId,
    gameId: room.gameType,
    currentRound: room.currentRound || 1,
    maxRounds: room.maxRounds || 10,
    gamePhase: room.gamePhase,
    hostId: room.hostId,
    currentQuestionId: room.currentQuestion?.id || null,
    timestamp: Date.now(),
    inactiveDurationMs,
    submittedCount,
    totalPlayers,
  };

  return { isStuck, diagnostic };
}

const activeRoomLocks = new Set<string>();

import { RoundTransitionDebugger } from './roundTransitionDebugger';

const isDevEnv = () => typeof import.meta !== 'undefined' && Boolean((import.meta as any)?.env?.DEV);

/**
 * Idempotent, safe round advancer with automatic error recovery and retry protection
 */
export async function safeAdvanceRound(options: {
  room: Room | null;
  isHost: boolean;
  nextQuestion?: any;
  maxRounds?: number;
  nextRoundFn: (q: Question) => Promise<void>;
  finishGameFn: () => Promise<void>;
}): Promise<{ success: boolean; error?: string; transitionId?: string }> {
  const { room, isHost, nextQuestion, maxRounds = 10, nextRoundFn, finishGameFn } = options;

  if (!room) {
    RoundTransitionDebugger.log({
      roomId: 'unknown',
      gameId: 'unknown',
      isHost,
      roundBefore: 0,
      action: 'nextRound',
      actionState: 'ERROR',
      isTransitioning: false,
      error: 'Room not found',
    });
    return { success: false, error: 'Room not found' };
  }

  const currentRound = room.currentRound || 1;
  const safeMax = getSafeMaxRounds(room, maxRounds);
  const sessionKey = room.gameSessionId || room.gameSessionSeed || 's0';
  const transitionKey = `${room.roomId}_${room.gameType}_${sessionKey}_r${currentRound}_next`;
  const answerCount = Object.keys(room.answers || {}).length;
  const playerCount = Object.keys(room.players || {}).length;

  RoundTransitionDebugger.log({
    roomId: room.roomId,
    gameId: room.gameType,
    gameSessionId: sessionKey,
    isHost,
    roundBefore: currentRound,
    action: 'nextRound',
    actionState: 'START',
    isTransitioning: true,
    isRevealed: Boolean(room.revealed || room.gamePhase === 'revealing'),
    answerCount,
    playerCount,
    maxRounds: safeMax,
    transitionKey,
  });

  if (!isHost) {
    console.warn('[SAFE TRANSITION] Non-host attempted to advance round, rejected');
    RoundTransitionDebugger.log({
      roomId: room.roomId,
      gameId: room.gameType,
      gameSessionId: sessionKey,
      isHost: false,
      roundBefore: currentRound,
      action: 'nextRound',
      actionState: 'ERROR',
      isTransitioning: false,
      error: 'Only host can advance round',
    });
    return { success: false, error: 'Only host can advance round' };
  }

  if (activeRoomLocks.has(room.roomId)) {
    console.warn('[SAFE TRANSITION] Blocked duplicate transition call (lock active)');
    return { success: true, error: 'Transition in progress' };
  }

  if (isTransitionExecuted(transitionKey)) {
    console.warn(`[SAFE TRANSITION] Transition ${transitionKey} was already executed in this session`);
    return { success: true, transitionId: transitionKey };
  }

  activeRoomLocks.add(room.roomId);
  trackEvent('ROUND_TRANSITION_STARTED', { roomId: room.roomId, gameId: room.gameType });

  RoundTransitionDebugger.log({
    roomId: room.roomId,
    gameId: room.gameType,
    gameSessionId: sessionKey,
    isHost,
    roundBefore: currentRound,
    action: 'nextRound',
    actionState: 'REQUEST',
    isTransitioning: true,
    transitionKey,
  });

  try {
    if (isLastRound(currentRound, safeMax)) {
      RoundTransitionDebugger.log({
        roomId: room.roomId,
        gameId: room.gameType,
        gameSessionId: sessionKey,
        isHost,
        roundBefore: currentRound,
        action: 'finishGame',
        actionState: 'WRITE',
        isTransitioning: true,
      });

      await finishGameFn();
      recordTransitionExecuted(transitionKey);
      trackEvent('ROUND_TRANSITION_SUCCESS', { roomId: room.roomId, gameId: room.gameType });

      RoundTransitionDebugger.log({
        roomId: room.roomId,
        gameId: room.gameType,
        gameSessionId: sessionKey,
        isHost,
        roundBefore: currentRound,
        action: 'finishGame',
        actionState: 'SUCCESS',
        isTransitioning: false,
      });

      return { success: true, transitionId: transitionKey };
    }

    const safeQ = normalizeQuestion(nextQuestion, `q-${currentRound + 1}`);

    RoundTransitionDebugger.log({
      roomId: room.roomId,
      gameId: room.gameType,
      gameSessionId: sessionKey,
      isHost,
      roundBefore: currentRound,
      roundAfter: currentRound + 1,
      currentQuestionId: safeQ.id,
      action: 'nextRound',
      actionState: 'WRITE',
      isTransitioning: true,
    });

    // Execute with 1 safe retry if network momentarily hiccups
    let errorOccurred: any = null;
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await nextRoundFn(safeQ);
        errorOccurred = null;
        break;
      } catch (err: any) {
        errorOccurred = err;
        trackEvent('ROUND_TRANSITION_RETRY', { roomId: room.roomId, gameId: room.gameType });
        RoundTransitionDebugger.log({
          roomId: room.roomId,
          gameId: room.gameType,
          gameSessionId: sessionKey,
          isHost,
          roundBefore: currentRound,
          action: 'nextRound',
          actionState: 'RECOVERY',
          isTransitioning: true,
          error: `Retry attempt ${attempt}: ${err.message}`,
        });
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    if (errorOccurred) {
      trackEvent('ROUND_TRANSITION_FAILED', { roomId: room.roomId, gameId: room.gameType, errorCode: errorOccurred.message });
      throw errorOccurred;
    }

    RoundTransitionDebugger.log({
      roomId: room.roomId,
      gameId: room.gameType,
      gameSessionId: sessionKey,
      isHost,
      roundBefore: currentRound,
      roundAfter: currentRound + 1,
      currentQuestionId: safeQ.id,
      action: 'nextRound',
      actionState: 'VERIFY',
      isTransitioning: true,
    });

    recordTransitionExecuted(transitionKey);
    trackEvent('ROUND_TRANSITION_SUCCESS', { roomId: room.roomId, gameId: room.gameType });

    RoundTransitionDebugger.log({
      roomId: room.roomId,
      gameId: room.gameType,
      gameSessionId: sessionKey,
      isHost,
      roundBefore: currentRound,
      roundAfter: currentRound + 1,
      currentQuestionId: safeQ.id,
      action: 'nextRound',
      actionState: 'SUCCESS',
      isTransitioning: false,
      transitionKey,
    });

    return { success: true, transitionId: transitionKey };
  } catch (err: any) {
    console.error('[SAFE TRANSITION ERROR]', err);
    RoundTransitionDebugger.log({
      roomId: room.roomId,
      gameId: room.gameType,
      gameSessionId: sessionKey,
      isHost,
      roundBefore: currentRound,
      action: 'nextRound',
      actionState: 'ERROR',
      isTransitioning: false,
      error: err.message || 'Transition failed',
    });
    return { success: false, error: err.message || 'Transition failed' };
  } finally {
    activeRoomLocks.delete(room.roomId);
  }
}

export type ActionStateType = 'idle' | 'loading' | 'disabled' | 'success' | 'error' | 'recovering';

/**
 * Derives explicit ActionState to prevent silent click failures or stuck buttons
 */
export function getActionState(options: {
  isProcessing: boolean;
  isDisabled?: boolean;
  isError?: boolean;
  isSuccess?: boolean;
  isRecovering?: boolean;
}): ActionStateType {
  const { isProcessing, isDisabled, isError, isSuccess, isRecovering } = options;
  if (isRecovering) return 'recovering';
  if (isProcessing) return 'loading';
  if (isError) return 'error';
  if (isSuccess) return 'success';
  if (isDisabled) return 'disabled';
  return 'idle';
}

/**
 * Validates mutation state through Write -> Read Back -> Confirm cycle
 */
export async function verifyRoomMutation<T>(
  mutationFn: () => Promise<void>,
  readBackFn: () => Promise<T | null>,
  validator: (state: T | null) => boolean,
  retries: number = 2
): Promise<{ success: boolean; state: T | null; attempts: number }> {
  let attempts = 0;
  while (attempts < retries) {
    attempts++;
    try {
      await mutationFn();
      const readState = await readBackFn();
      if (validator(readState)) {
        return { success: true, state: readState, attempts };
      }
    } catch (err) {
      console.warn(`[MUTATION ATTEMPT ${attempts} FAILED]`, err);
    }
    await new Promise((res) => setTimeout(res, 200 * attempts));
  }

  const finalState = await readBackFn();
  const isValid = validator(finalState);
  return { success: isValid, state: finalState, attempts };
}

/**
 * Self-healing sanitizer for corrupted or invalid room states
 */
export function repairCorruptedRoomState(room: Partial<Room>): Room {
  const rawRound = Number(room.currentRound);
  const rawMax = Number(room.maxRounds);
  const safeMax = isNaN(rawMax) || rawMax < 1 ? 10 : Math.floor(rawMax);
  const safeRound = isNaN(rawRound) || rawRound < 1 ? 1 : Math.min(Math.floor(rawRound), safeMax);

  const safeQuestion = normalizeQuestion(room.currentQuestion, `q-${safeRound}`);
  const safePlayers = room.players && typeof room.players === 'object' ? room.players : {};
  const safeSubmitted = Array.isArray(room.submittedPlayers) ? room.submittedPlayers : [];
  const safeAnswers = room.answers && typeof room.answers === 'object' ? room.answers : {};
  const safeScores = room.scores && typeof room.scores === 'object' ? room.scores : {};

  return {
    roomId: String(room.roomId || 'repaired-room'),
    roomCode: String(room.roomCode || 'PLAY00').toUpperCase(),
    hostId: String(room.hostId || Object.keys(safePlayers)[0] || 'host-1'),
    gameType: room.gameType || 'fast-math',
    players: safePlayers,
    status: room.status === 'playing' || room.status === 'finished' ? room.status : 'waiting',
    gamePhase: room.gamePhase || 'answering',
    currentRound: safeRound,
    maxRounds: safeMax,
    scores: safeScores,
    currentQuestion: safeQuestion,
    answers: safeAnswers,
    submittedPlayers: safeSubmitted,
    revealed: Boolean(room.revealed),
    timer: normalizeTimer(room.timer, 30),
    createdAt: room.createdAt || Date.now(),
    gameSessionId: room.gameSessionId,
    gameSessionSeed: room.gameSessionSeed,
    usedContentIds: Array.isArray(room.usedContentIds) ? room.usedContentIds : [],
    previousSessionSummary: room.previousSessionSummary || null,
  };
}

