import type { Room, Question } from '../../types';

export interface SafeQuestionIndexOptions {
  currentRound: number;
  totalQuestions: number;
}

/**
 * Safely computes positive round number (1-indexed)
 */
export function getSafeRound(round: number | null | undefined, fallback: number = 1): number {
  if (round === null || round === undefined) return fallback;
  const num = Number(round);
  return isNaN(num) || num < 1 ? fallback : Math.floor(num);
}

/**
 * Safely computes non-negative, bounded question index (1-indexed round to 0-indexed array)
 */
export function getSafeQuestionIndex(currentRound: number = 1, totalCount: number = 10): number {
  if (totalCount <= 0) return 0;
  const round = Math.max(1, Number(currentRound) || 1);
  return (round - 1) % totalCount;
}

/**
 * Safely computes default max rounds per game type
 */
export function getSafeMaxRounds(room: Room | null, defaultMax: number = 10): number {
  if (!room) return Math.max(1, defaultMax);
  const val = Number(room.maxRounds);
  return !isNaN(val) && val > 0 ? Math.floor(val) : Math.max(1, defaultMax);
}

/**
 * Checks if current round is the final round
 */
export function isLastRound(currentRound: number = 1, maxRounds: number = 10): boolean {
  const safeRound = Math.max(1, Number(currentRound) || 1);
  const safeMax = Math.max(1, Number(maxRounds) || 10);
  return safeRound >= safeMax;
}

/**
 * Checks if all connected players in the room have submitted their answer/vote
 */
export function isAllPlayersSubmitted(room: Room | null): boolean {
  if (!room) return false;
  const players = Object.values(room.players || {}).filter(Boolean);
  if (players.length === 0) return false;
  const submitted = Array.isArray(room.submittedPlayers) ? room.submittedPlayers : [];
  return submitted.length >= players.length;
}

/**
 * Normalizes and sanitizes any Question payload to ensure 0 undefined properties are sent to Firebase / Network
 */
export function normalizeQuestion(q: any, fallbackId = 'q1'): Question {
  if (!q || typeof q !== 'object') {
    return {
      id: fallbackId,
      text: 'เริ่มเกมสนุกๆ กันเลย!',
      hint: 'ตอบตามความรู้สึกของคุณ',
    };
  }

  const safe: Question = {
    id: String(q.id || fallbackId),
    text: String(q.text || q.question || q.topic || q.situation || q.statement || q.prompt || q.word || q.emojis || 'โจทย์ข้อต่อไป'),
  };

  if (q.category !== undefined && q.category !== null) safe.category = String(q.category);
  if (q.optionA !== undefined && q.optionA !== null) safe.optionA = String(q.optionA);
  if (q.optionB !== undefined && q.optionB !== null) safe.optionB = String(q.optionB);
  if (Array.isArray(q.options) && q.options.length > 0) safe.options = q.options.map(String);
  if (q.hint !== undefined && q.hint !== null) safe.hint = String(q.hint || q.example || '');
  if (q.explanation !== undefined && q.explanation !== null) safe.explanation = String(q.explanation);
  if (q.answer !== undefined && q.answer !== null) safe.answer = String(q.answer);
  if (q.variantId !== undefined && q.variantId !== null) safe.variantId = String(q.variantId);
  if (q.variantName !== undefined && q.variantName !== null) safe.variantName = String(q.variantName);
  if (q.difficulty !== undefined && q.difficulty !== null && ['easy', 'medium', 'hard'].includes(q.difficulty)) {
    safe.difficulty = q.difficulty;
  }
  if (q.mode !== undefined && q.mode !== null) safe.mode = String(q.mode);
  if (q.timeLimit !== undefined && q.timeLimit !== null && !isNaN(Number(q.timeLimit))) {
    safe.timeLimit = Number(q.timeLimit);
  }
  if (q.startedAt !== undefined && q.startedAt !== null) safe.startedAt = Number(q.startedAt);
  if (q.endsAt !== undefined && q.endsAt !== null) safe.endsAt = Number(q.endsAt);
  if (q.revealedAnswer !== undefined && q.revealedAnswer !== null) safe.revealedAnswer = String(q.revealedAnswer);
  if (q.metadata && typeof q.metadata === 'object') {
    safe.metadata = JSON.parse(JSON.stringify(q.metadata));
  }

  return safe;
}

/**
 * Builds a sanitized public Question payload strictly stripping all secret answers, solutions, and secret metadata.
 * Ensures zero secret leakage before the reveal phase.
 */
export function buildPublicQuestion(q: any, fallbackId = 'q1'): Question {
  const safe = normalizeQuestion(q, fallbackId);
  delete (safe as any).answer;
  delete (safe as any).correctAnswer;
  delete (safe as any).solution;
  if (safe.metadata && typeof safe.metadata === 'object') {
    const cleanMeta = { ...safe.metadata };
    delete cleanMeta.correctAnswer;
    delete cleanMeta.answer;
    delete cleanMeta.solution;
    delete cleanMeta.oddIndex;
    safe.metadata = cleanMeta;
  }
  return safe;
}

export interface UniversalQuizActionPayload {
  actionId: string;
  gameId: string;
  playerId: string;
  round: number;
  questionId: string;
  selectedAnswer: string;
  answerIndex?: number;
  timestamp: number;
}

/**
 * Alias for normalizeQuestion
 */
export const buildSafeQuestion = normalizeQuestion;

/**
 * Safely extracts non-null question with fallback
 */
export function getSafeCurrentQuestion<T extends Partial<Question>>(
  questions: T[],
  currentRound: number,
  fallback: T
): T {
  if (!Array.isArray(questions) || questions.length === 0) return fallback;
  const idx = getSafeQuestionIndex(currentRound, questions.length);
  return questions[idx] || questions[0] || fallback;
}

/**
 * Constructs next round room state resetting only round-specific state
 */
export function createNextRoundState(currentRoom: Room, nextQuestion: Question): Partial<Room> {
  const nextRoundNum = (currentRoom.currentRound || 0) + 1;
  return {
    currentRound: nextRoundNum,
    currentQuestion: normalizeQuestion(nextQuestion),
    answers: {},
    submittedPlayers: [],
    revealed: false,
    gamePhase: 'answering',
  };
}

/**
 * Strips all undefined properties, NaN, Infinity, and function references from a payload
 */
export function cleanFirebasePayload<T = any>(payload: T): T {
  if (payload === null || payload === undefined) {
    return null as any;
  }
  return JSON.parse(JSON.stringify(payload));
}

