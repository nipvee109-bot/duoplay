/**
 * useHostRoundTransition
 *
 * A React hook that provides a safe, idempotent, host-only round advancement function.
 *
 * Features:
 * - isHost guard: Only the room host can advance rounds
 * - isTransitioning state: Prevents double-clicks and rapid repeat presses
 * - safeAdvanceRound wrapper: Idempotency key + retry + analytics tracking
 * - error state: Reports failure so UI can show retry option
 *
 * Usage:
 * ```tsx
 * const { handleNextRound, isTransitioning, transitionError } = useHostRoundTransition({
 *   room,
 *   isHost,
 *   nextRound,
 *   finishGame,
 *   buildNextQuestion: (currentRound) => normalizeQuestion(questions[currentRound % questions.length]),
 *   maxRounds,
 * });
 * ```
 */

import { useState, useCallback } from 'react';
import type { Room, Question } from '../../types';
import { safeAdvanceRound } from './gameRecoveryUtils';
import { getSafeMaxRounds } from './gameFlowUtils';

export interface UseHostRoundTransitionOptions {
  room: Room | null;
  isHost: boolean;
  nextRound: (q: Question) => Promise<void>;
  finishGame: () => Promise<void>;
  /** Return the next question for the round. Called with nextRoundNum. */
  buildNextQuestion: (nextRoundNum: number) => Question;
  maxRounds?: number;
}

export interface UseHostRoundTransitionResult {
  handleNextRound: () => Promise<void>;
  isTransitioning: boolean;
  transitionError: string | null;
  clearError: () => void;
}

export function useHostRoundTransition(
  options: UseHostRoundTransitionOptions
): UseHostRoundTransitionResult {
  const { room, isHost, nextRound, finishGame, buildNextQuestion, maxRounds: maxRoundsOverride } = options;

  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);

  const handleNextRound = useCallback(async () => {
    if (!isHost || isTransitioning || !room) return;

    setIsTransitioning(true);
    setTransitionError(null);

    // Watchdog timeout to guarantee isTransitioning is NEVER permanently stuck
    const watchdog = setTimeout(() => {
      setIsTransitioning(false);
      setTransitionError('การเชื่อมต่อล่าช้า กรุณากดลองอีกครั้ง');
    }, 4500);

    try {
      const maxRounds = getSafeMaxRounds(room, maxRoundsOverride ?? 10);
      const nextRoundNum = (room.currentRound || 1) + 1;
      const nextQuestion = buildNextQuestion(nextRoundNum);

      const res = await safeAdvanceRound({
        room,
        isHost,
        nextQuestion,
        maxRounds,
        nextRoundFn: nextRound,
        finishGameFn: finishGame,
      });

      if (!res.success) {
        setTransitionError('ไม่สามารถเริ่มรอบใหม่ได้ กรุณากดลองอีกครั้ง');
      }
    } catch (err: any) {
      setTransitionError('เกิดข้อผิดพลาดในการเปลี่ยนรอบ กรุณาลองอีกครั้ง');
    } finally {
      clearTimeout(watchdog);
      setIsTransitioning(false);
    }
  }, [room, isHost, nextRound, finishGame, buildNextQuestion, maxRoundsOverride, isTransitioning]);

  const clearError = useCallback(() => setTransitionError(null), []);

  return { handleNextRound, isTransitioning, transitionError, clearError };
}
