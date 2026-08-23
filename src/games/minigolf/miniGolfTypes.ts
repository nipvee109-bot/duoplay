/**
 * DUOPLAY MINI GOLF — TYPE DEFINITIONS
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 */

export interface Vector2D {
  x: number;
  y: number;
}

export interface WallSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  restitution?: number; // Bounce elasticity (default GOLF_BALANCE.WALL_RESTITUTION)
}

export interface ObstacleBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number; // Radians rotation
  restitution?: number;
  isBumper?: boolean; // Extra bounce bumper
}

export interface MovingObstacle {
  id: string;
  type: 'gate' | 'slider' | 'spinner' | 'windmill';
  x: number;
  y: number;
  width: number;
  height: number;
  // Movement definition
  rangeX?: number;
  rangeY?: number;
  speed: number;
  periodMs: number;
  initialOffsetMs?: number;
}

export interface HazardArea {
  id: string;
  type: 'water' | 'sand' | 'void' | 'lava';
  x: number;
  y: number;
  width: number;
  height: number;
  penaltyStrokes: number; // e.g. +1 for water/void, 0 for sand (sand applies friction instead)
  frictionMultiplier?: number; // For sand
  resetPosition?: Vector2D; // Where ball respawns
}

export interface BoostStrip {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  directionAngle: number; // Radians direction of boost
  boostMagnitude: number; // Acceleration added to ball
}

export interface GolfHole {
  id: string;
  number: number; // 1 to 9
  name: string;
  par: number;
  description: string;
  strategicHint: string;
  
  teePosition: Vector2D;
  cupPosition: Vector2D;
  cupRadius?: number;
  
  // Fairway boundary polygons / walls
  walls: WallSegment[];
  
  // Static obstacles
  obstacles: ObstacleBox[];
  
  // Dynamic / Moving obstacles
  movingObstacles: MovingObstacle[];
  
  // Hazards (Sand bunkers, Water, Void)
  hazards: HazardArea[];
  
  // Boost strips
  boostStrips: BoostStrip[];
}

export interface GolfPlayer {
  playerId: string;
  playerName: string;
  color: string;
  
  // Ball state
  ballPosition: Vector2D;
  ballVelocity: Vector2D;
  lastSafePosition: Vector2D;
  
  // Score & Hole state
  currentHoleStrokes: number;
  totalStrokes: number;
  holeScorecard: Record<number, number>; // holeNumber -> strokes
  
  ballInHole: boolean;
  finishedHole: boolean;
  isMoving: boolean;
  
  // Hazard state
  inHazard: boolean;
  lastHazardType?: string;
}

export interface GolfStrokeEvent {
  strokeId: string; // hole_playerId_strokeNumber
  playerId: string;
  holeNumber: number;
  strokeNumber: number;
  startX: number;
  startY: number;
  angle: number; // Radians (0 = pointing right)
  power: number; // 0 to 100 percentage
  timestamp: number;
}

export interface GolfTrajectoryPoint {
  x: number;
  y: number;
  speed: number;
}

export interface GolfHoleScoreResult {
  holeNumber: number;
  par: number;
  strokes: number;
  label: 'Hole in One' | 'Albatross' | 'Eagle' | 'Birdie' | 'Par' | 'Bogey' | 'Double Bogey' | 'Triple Bogey' | 'Over Par';
  diff: number; // strokes - par
}

export interface GolfLeaderboardEntry {
  playerId: string;
  playerName: string;
  color: string;
  totalStrokes: number;
  totalParDiff: number;
  holesCompleted: number;
  rank: number;
  scorecard: Record<number, number>;
}
