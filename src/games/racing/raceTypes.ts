/**
 * DUOPLAY PHASE 65: TURBO RACE DATA TYPES & MODELS
 */

export type RacePhase = 'lobby' | 'countdown' | 'racing' | 'finished' | 'result';

export interface Vector2D {
  x: number;
  y: number;
}

export interface Checkpoint {
  id: number;
  x: number;
  y: number;
  radius: number;
  width?: number;
  height?: number;
}

export interface TrackDefinition {
  id: string;
  name: string;
  nameTh: string;
  description: string;
  width: number;
  height: number;
  totalLaps: number;
  startLine: { x1: number; y1: number; x2: number; y2: number };
  startDirection: number; // Angle in radians
  spawnPositions: Vector2D[];
  checkpoints: Checkpoint[];
  innerBoundary: Vector2D[];
  outerBoundary: Vector2D[];
  boostPads?: Vector2D[];
  obstacles?: { x: number; y: number; radius: number; type: 'oil' | 'rock' }[];
  backgroundColor: string;
  roadColor: string;
  accentColor: string;
}

export interface VehicleConfig {
  id: string;
  name: string;
  nameTh: string;
  emoji: string;
  color: string;
  secondaryColor: string;
  topSpeed: number;        // Max forward speed (units/frame)
  reverseSpeed: number;    // Max reverse speed
  acceleration: number;    // Acceleration per frame
  braking: number;         // Deceleration when braking
  friction: number;        // Natural rolling resistance
  turnSpeed: number;       // Steering angular velocity (rad/frame)
  handling: number;        // Grip (higher = less sliding)
  boostMultiplier: number; // Speed boost multiplier
  boostDuration: number;   // Duration in frames
}

export type RaceItemType = 'turbo' | 'shield' | 'slow' | 'burst';

export interface RaceItem {
  id: string;
  type: RaceItemType;
  name: string;
  nameTh: string;
  emoji: string;
  description: string;
  durationMs: number;
}

export interface RacePlayer {
  playerId: string;
  name: string;
  vehicleId: string;
  x: number;
  y: number;
  angle: number; // in radians
  speed: number;
  lap: number; // 1-indexed (1, 2, 3...)
  currentCheckpoint: number; // Index of next checkpoint to hit
  finished: boolean;
  finishTimeMs?: number;
  finishRank?: number;
  boostMeter: number; // 0 - 100
  isBoosting: boolean;
  activeItem?: RaceItemType;
  itemEffectUntil?: number;
  score: number;
}

export interface RaceSnapshot {
  playerId: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  lap: number;
  checkpoint: number;
  finished: boolean;
  timestamp: number;
}

export interface RaceState {
  raceId: string;
  trackId: string;
  phase: RacePhase;
  countdown: number; // 3, 2, 1, 0
  startTimeMs: number;
  totalLaps: number;
  players: Record<string, RacePlayer>;
  finishOrder: string[]; // playerIds in order of finish
  winnerId?: string;
}
