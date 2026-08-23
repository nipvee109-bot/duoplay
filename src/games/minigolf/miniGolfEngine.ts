/**
 * DUOPLAY MINI GOLF — TURN & MATCH ENGINE
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 */

import { GOLF_BALANCE } from './miniGolfBalance';
import { getGolfHole } from './miniGolfCourses';
import { calculateInitialVelocity, stepBallPhysics } from './miniGolfPhysics';
import type {
  GolfHole,
  GolfPlayer,
  GolfStrokeEvent,
} from './miniGolfTypes';

export interface MiniGolfEngineState {
  currentHoleNumber: number;
  activePlayerId: string;
  players: Record<string, GolfPlayer>;
  processedStrokeIds: Set<string>;
  activeStroke: GolfStrokeEvent | null;
  holeCompleted: boolean;
  matchCompleted: boolean;
}

export function initializeMiniGolfPlayers(
  playerList: { playerId: string; name: string }[],
  holeNumber: number = 1
): Record<string, GolfPlayer> {
  const hole = getGolfHole(holeNumber);
  const players: Record<string, GolfPlayer> = {};

  playerList.forEach((p, idx) => {
    const color = GOLF_BALANCE.PLAYER_COLORS[idx % GOLF_BALANCE.PLAYER_COLORS.length];
    players[p.playerId] = {
      playerId: p.playerId,
      playerName: p.name || `Player ${idx + 1}`,
      color,
      ballPosition: { ...hole.teePosition },
      ballVelocity: { x: 0, y: 0 },
      lastSafePosition: { ...hole.teePosition },
      currentHoleStrokes: 0,
      totalStrokes: 0,
      holeScorecard: {},
      ballInHole: false,
      finishedHole: false,
      isMoving: false,
      inHazard: false,
    };
  });

  return players;
}

/**
 * Resets players for a new hole while preserving cumulative scorecards.
 */
export function resetPlayersForNextHole(
  players: Record<string, GolfPlayer>,
  holeNumber: number
): Record<string, GolfPlayer> {
  const hole = getGolfHole(holeNumber);
  const updated: Record<string, GolfPlayer> = {};

  for (const [pId, p] of Object.entries(players)) {
    updated[pId] = {
      ...p,
      ballPosition: { ...hole.teePosition },
      ballVelocity: { x: 0, y: 0 },
      lastSafePosition: { ...hole.teePosition },
      currentHoleStrokes: 0,
      ballInHole: false,
      finishedHole: false,
      isMoving: false,
      inHazard: false,
    };
  }

  return updated;
}

/**
 * Determines which player shoots next on the current hole.
 * Priority: First unfinished player in room player order.
 */
export function determineNextActivePlayer(
  players: Record<string, GolfPlayer>,
  playerIds: string[],
  currentActiveId: string
): string | null {
  const unfinishedIds = playerIds.filter((id) => players[id] && !players[id].finishedHole);

  if (unfinishedIds.length === 0) {
    return null; // All players finished the hole
  }

  // Find index of currentActiveId
  const currentIndex = playerIds.indexOf(currentActiveId);
  if (currentIndex === -1) {
    return unfinishedIds[0];
  }

  // Search forward in circular turn order for next unfinished player
  for (let i = 1; i <= playerIds.length; i++) {
    const nextId = playerIds[(currentIndex + i) % playerIds.length];
    if (players[nextId] && !players[nextId].finishedHole) {
      return nextId;
    }
  }

  return unfinishedIds[0];
}

/**
 * Executes a simulated stroke to completion (useful for test assertions and fast simulation).
 */
export function simulateFullStroke(
  player: GolfPlayer,
  stroke: GolfStrokeEvent,
  hole: GolfHole,
  maxSteps: number = 600
): {
  finalPosition: { x: number; y: number };
  strokes: number;
  ballInHole: boolean;
  finishedHole: boolean;
  hazardTriggered: boolean;
} {
  let pos = { x: stroke.startX, y: stroke.startY };
  let vel = calculateInitialVelocity(stroke.angle, stroke.power);
  let inHole = false;
  let hazardTriggered = false;

  for (let step = 0; step < maxSteps; step++) {
    const res = stepBallPhysics(pos, vel, hole, stroke.timestamp + step * 16, 2);
    pos = res.ballPosition;
    vel = res.ballVelocity;

    if (res.ballInHole) {
      inHole = true;
      break;
    }

    if (res.hazardTriggered) {
      hazardTriggered = true;
      pos = res.hazardTriggered.resetPosition ?? { ...hole.teePosition };
      break;
    }

    if (!res.isMoving) {
      break;
    }
  }

  const newStrokes = (player.currentHoleStrokes || 0) + 1 + (hazardTriggered ? 1 : 0);
  const finished = inHole || newStrokes >= GOLF_BALANCE.MAX_STROKES_PER_HOLE;

  return {
    finalPosition: pos,
    strokes: newStrokes,
    ballInHole: inHole,
    finishedHole: finished,
    hazardTriggered,
  };
}
