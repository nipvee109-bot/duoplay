import type { Room } from '../../types';

export interface TransitionLogPayload {
  roomId: string;
  gameId: string;
  gameSessionId?: string;
  isHost: boolean;
  roundBefore: number;
  roundAfter?: number;
  currentQuestionId?: string;
  action: string;
  actionState: 'START' | 'REQUEST' | 'WRITE' | 'READ_BACK' | 'VERIFY' | 'SUCCESS' | 'ERROR' | 'RECOVERY';
  isTransitioning: boolean;
  isRevealed?: boolean;
  answerCount?: number;
  playerCount?: number;
  maxRounds?: number;
  transitionKey?: string;
  timestamp?: number;
  error?: string;
}

const isDevEnv = () => typeof import.meta !== 'undefined' && Boolean((import.meta as any)?.env?.DEV);

export class RoundTransitionDebugger {
  private static logHistory: TransitionLogPayload[] = [];
  private static maxHistory = 100;

  static log(payload: TransitionLogPayload) {
    const timestamp = payload.timestamp || Date.now();
    const entry: TransitionLogPayload = { ...payload, timestamp };

    this.logHistory.push(entry);
    if (this.logHistory.length > this.maxHistory) {
      this.logHistory.shift();
    }

    if (isDevEnv()) {
      console.log(`[ROUND_DEBUG] [${entry.actionState}]`, {
        ROOM_ID: entry.roomId,
        GAME_ID: entry.gameId,
        GAME_SESSION_ID: entry.gameSessionId || 'default',
        IS_HOST: entry.isHost,
        ROUND_BEFORE: entry.roundBefore,
        ROUND_AFTER: entry.roundAfter,
        CURRENT_QUESTION_ID: entry.currentQuestionId || 'n/a',
        ACTION: entry.action,
        ACTION_STATE: entry.actionState,
        IS_TRANSITIONING: entry.isTransitioning,
        IS_REVEALED: entry.isRevealed ?? false,
        ANSWER_COUNT: entry.answerCount ?? 0,
        PLAYER_COUNT: entry.playerCount ?? 0,
        MAX_ROUNDS: entry.maxRounds ?? 10,
        TRANSITION_KEY: entry.transitionKey || 'n/a',
        TIMESTAMP: new Date(timestamp).toISOString(),
        ...(entry.error ? { ERROR: entry.error } : {}),
      });
    }
  }

  static getHistory(): readonly TransitionLogPayload[] {
    return this.logHistory;
  }

  static clearHistory() {
    this.logHistory = [];
  }
}
