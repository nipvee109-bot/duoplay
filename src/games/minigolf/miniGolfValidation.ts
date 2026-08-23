/**
 * DUOPLAY MINI GOLF — VALIDATION & IDEMPOTENCY ENGINE
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 */

import { GOLF_BALANCE } from './miniGolfBalance';
import type { GolfPlayer, GolfStrokeEvent } from './miniGolfTypes';

export interface StrokeValidationResult {
  valid: boolean;
  error?: string;
  sanitizedStroke?: GolfStrokeEvent;
}

export function validateStrokeSubmission(
  stroke: Partial<GolfStrokeEvent>,
  activePlayerId: string,
  players: Record<string, GolfPlayer>,
  processedStrokeIds: Set<string>
): StrokeValidationResult {
  if (!stroke || typeof stroke !== 'object') {
    return { valid: false, error: 'Invalid stroke payload' };
  }

  // 1. Check Player Authorization (Out-of-turn protection)
  if (!stroke.playerId || stroke.playerId !== activePlayerId) {
    return { valid: false, error: 'Out of turn stroke rejected' };
  }

  const player = players[stroke.playerId];
  if (!player) {
    return { valid: false, error: 'Player not found in active match' };
  }

  if (player.finishedHole) {
    return { valid: false, error: 'Player has already finished this hole' };
  }

  if (player.isMoving) {
    return { valid: false, error: 'Cannot shoot while ball is still in motion' };
  }

  // 2. Stroke Idempotency Check
  const strokeId =
    stroke.strokeId ||
    `h${stroke.holeNumber || 1}_${stroke.playerId}_s${(player.currentHoleStrokes || 0) + 1}`;

  if (processedStrokeIds.has(strokeId)) {
    return { valid: false, error: 'Duplicate stroke ID rejected' };
  }

  // 3. Parameter bounds clamping
  const angle = Number(stroke.angle) || 0;
  const rawPower = Number(stroke.power);
  const power = Math.max(
    GOLF_BALANCE.MIN_POWER,
    Math.min(GOLF_BALANCE.MAX_POWER, isNaN(rawPower) ? 50 : rawPower)
  );

  const startX =
    typeof stroke.startX === 'number' && !isNaN(stroke.startX)
      ? stroke.startX
      : player.ballPosition.x;
  const startY =
    typeof stroke.startY === 'number' && !isNaN(stroke.startY)
      ? stroke.startY
      : player.ballPosition.y;

  const sanitized: GolfStrokeEvent = {
    strokeId,
    playerId: stroke.playerId,
    holeNumber: Number(stroke.holeNumber) || 1,
    strokeNumber: (player.currentHoleStrokes || 0) + 1,
    startX,
    startY,
    angle,
    power,
    timestamp: stroke.timestamp || Date.now(),
  };

  return {
    valid: true,
    sanitizedStroke: sanitized,
  };
}
