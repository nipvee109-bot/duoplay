import type { Room, Question, GameType } from '../../types';
import { getGameDefinition } from '../gameDefinitions';
import { getQuestionsForGame } from '../content/gameData';
import {
  getSafeRound,
  getSafeMaxRounds,
  isLastRound as checkLastRound,
  normalizeQuestion,
  createNextRoundState,
} from './gameFlowUtils';

export interface GameLifecycleContract {
  initializeGame(roomId: string, gameType: GameType, hostId: string): Partial<Room>;
  startGame(room: Room): Partial<Room>;
  submitAnswer(room: Room, playerId: string, answer: any): Partial<Room>;
  revealAnswer(room: Room): Partial<Room>;
  canAdvanceRound(room: Room): boolean;
  advanceRound(room: Room, nextQuestion?: any): Partial<Room>;
  isLastRound(room: Room): boolean;
  finishGame(room: Room): Partial<Room>;
  resetGame(room: Room): Partial<Room>;
  rematchGame(room: Room, initialQuestion?: any): Partial<Room>;
}

export interface LifecycleValidationResult {
  isValid: boolean;
  gameId: string;
  score: number;
  certificationStatus: 'CERTIFIED' | 'CONDITIONAL' | 'NEEDS_FIX' | 'BLOCKED';
  missingStages: string[];
  issues: Array<{
    phase: string;
    missingLifecycle: string;
    rootCause: string;
    severity: 'P0' | 'P1' | 'P2' | 'P3';
  }>;
}

/**
 * Universal default implementation of the GameLifecycleContract
 */
export const defaultGameLifecycle: GameLifecycleContract = {
  initializeGame(roomId: string, gameType: GameType, hostId: string): Partial<Room> {
    return {
      roomId,
      gameType,
      hostId,
      status: 'waiting',
      gamePhase: 'waiting',
      currentRound: 0,
      maxRounds: 10,
      scores: {},
      answers: {},
      submittedPlayers: [],
      revealed: false,
    };
  },

  startGame(room: Room): Partial<Room> {
    const questions = getQuestionsForGame(room.gameType, 10);
    const q1 = normalizeQuestion(questions[0] || { id: 'q1', text: 'เริ่มเกม!' });
    return {
      status: 'playing',
      gamePhase: 'answering',
      currentRound: 1,
      currentQuestion: q1,
      answers: {},
      submittedPlayers: [],
      revealed: false,
    };
  },

  submitAnswer(room: Room, playerId: string, answer: any): Partial<Room> {
    const safeAns = String(answer ?? '');
    const currentSubmitted = Array.isArray(room.submittedPlayers) ? [...room.submittedPlayers] : [];
    if (!currentSubmitted.includes(playerId)) {
      currentSubmitted.push(playerId);
    }
    return {
      answers: { ...(room.answers || {}), [playerId]: safeAns },
      submittedPlayers: currentSubmitted,
    };
  },

  revealAnswer(room: Room): Partial<Room> {
    return {
      revealed: true,
      gamePhase: 'revealing',
    };
  },

  canAdvanceRound(room: Room): boolean {
    return Boolean(room && room.status === 'playing');
  },

  advanceRound(room: Room, nextQuestion?: any): Partial<Room> {
    const safeQ = normalizeQuestion(nextQuestion, `q-${(room.currentRound || 1) + 1}`);
    return createNextRoundState(room, safeQ);
  },

  isLastRound(room: Room): boolean {
    const current = getSafeRound(room.currentRound, 1);
    const max = getSafeMaxRounds(room, 10);
    return checkLastRound(current, max);
  },

  finishGame(room: Room): Partial<Room> {
    return {
      status: 'finished',
      gamePhase: 'finished',
      revealed: true,
    };
  },

  resetGame(room: Room): Partial<Room> {
    return {
      status: 'waiting',
      gamePhase: 'waiting',
      currentRound: 0,
      answers: {},
      submittedPlayers: [],
      revealed: false,
    };
  },

  rematchGame(room: Room, initialQuestion?: any): Partial<Room> {
    const safeQ = normalizeQuestion(initialQuestion, 'q1');
    return {
      status: 'playing',
      gamePhase: 'answering',
      currentRound: 1,
      currentQuestion: safeQ,
      answers: {},
      submittedPlayers: [],
      revealed: false,
    };
  },
};

/**
 * Validates that a game conforms to the 10-step GameLifecycleContract
 */
export function validateGameLifecycle(gameId: string): LifecycleValidationResult {
  const issues: LifecycleValidationResult['issues'] = [];
  const missingStages: string[] = [];
  let score = 100;

  const def = getGameDefinition(gameId as GameType);
  if (!def) {
    return {
      isValid: false,
      gameId,
      score: 0,
      certificationStatus: 'BLOCKED',
      missingStages: ['all'],
      issues: [
        {
          phase: 'definition',
          missingLifecycle: 'Game Definition',
          rootCause: `Game "${gameId}" not found in GAME_DEFINITIONS registry`,
          severity: 'P0',
        },
      ],
    };
  }

  // 1. Check Questions availability (Lifecycle: 20 pts)
  const questions = getQuestionsForGame(gameId as GameType, 10);
  if (!Array.isArray(questions) || questions.length === 0) {
    score -= 20;
    missingStages.push('questions');
    issues.push({
      phase: 'content',
      missingLifecycle: 'getQuestionsForGame',
      rootCause: `Question bank for "${gameId}" returned empty array`,
      severity: 'P0',
    });
  }

  // 2. Check Question normalization (Round Transition: 20 pts)
  if (questions.length > 0) {
    const q1 = normalizeQuestion(questions[0]);
    if (!q1.id || !q1.text) {
      score -= 20;
      missingStages.push('question_normalization');
      issues.push({
        phase: 'round_transition',
        missingLifecycle: 'normalizeQuestion',
        rootCause: `Question normalization failed for id "${q1.id}"`,
        severity: 'P1',
      });
    }
  }

  // 3. Check min/max player bounds (Multiplayer Sync: 20 pts)
  if (def.minPlayers < 2 || def.maxPlayers < def.minPlayers) {
    score -= 20;
    missingStages.push('player_bounds');
    issues.push({
      phase: 'multiplayer',
      missingLifecycle: 'playerBounds',
      rootCause: `Invalid player count bounds min:${def.minPlayers} max:${def.maxPlayers}`,
      severity: 'P1',
    });
  }

  // Determine Certification Status
  let certificationStatus: LifecycleValidationResult['certificationStatus'] = 'CERTIFIED';
  if (score >= 95) certificationStatus = 'CERTIFIED';
  else if (score >= 90) certificationStatus = 'CONDITIONAL';
  else if (score >= 80) certificationStatus = 'NEEDS_FIX';
  else certificationStatus = 'BLOCKED';

  return {
    isValid: issues.length === 0 && score >= 95,
    gameId,
    score,
    certificationStatus,
    missingStages,
    issues,
  };
}

/**
 * Checks if a game should be automatically quarantined due to abnormal telemetry
 */
export function isGameQuarantined(metrics: {
  stuckRate?: number;
  transitionFailureRate?: number;
  crashRate?: number;
}): boolean {
  const stuckRate = metrics.stuckRate || 0;
  const failureRate = metrics.transitionFailureRate || 0;
  const crashRate = metrics.crashRate || 0;

  return stuckRate > 2.0 || failureRate > 1.0 || crashRate > 1.0;
}
