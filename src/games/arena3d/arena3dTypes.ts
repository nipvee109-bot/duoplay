/**
 * DUOPLAY 3D MINI ARENA 🥊
 * Type definitions for 3D multiplayer physics, players, arenas, and inputs.
 */

export type Arena3DGameMode = 'dash-arena' | 'pure-push';

export interface Vector3D {
  x: number;
  y: number;
  z: number;
}

export type Arena3DAnimationState =
  | 'idle'
  | 'walk'
  | 'push'
  | 'charging'
  | 'strong-push'
  | 'stagger'
  | 'falling'
  | 'eliminated';

export interface Arena3DPlayer {
  playerId: string;
  name: string;
  color: string;
  position: Vector3D;
  velocity: Vector3D;
  rotation: number; // Angle in radians around Y-axis
  alive: boolean;
  isEliminated: boolean;
  eliminatedAt?: number;
  
  // Push / Charge Mechanics
  isCharging: boolean;
  chargeStartedAt: number;
  chargePower: number; // 0.0 to 1.0
  lastPushAt: number;
  
  // Dash Mechanics (for Dash Arena mode)
  lastDashAt: number;
  isDashing: boolean;
  
  // Animation & Stagger
  animState: Arena3DAnimationState;
  staggerUntil: number;
  score: number;
  falls: number;
  pushesLand: number;
}

export interface Arena3DPlayerInput {
  moveX: number; // -1 to 1
  moveZ: number; // -1 to 1
  pushTap: boolean;
  pushHolding: boolean;
  pushReleased: boolean;
  dash: boolean;
}

export interface Arena3DObstacle {
  id: string;
  type: 'cylinder' | 'box';
  position: Vector3D;
  radius?: number;
  size?: Vector3D;
  color: string;
}

export interface Arena3DMap {
  id: string;
  name: string;
  nameTh: string;
  description: string;
  shape: 'circle' | 'octagon' | 'segmented';
  radius: number;
  height: number;
  floorColor: string;
  ringBorderColor: string;
  obstacles: Arena3DObstacle[];
  spawnPositions: Vector3D[];
  dangerZones?: {
    center: Vector3D;
    radius: number;
  }[];
}

export interface Arena3DEvent {
  id: string;
  type: 'push' | 'strong-push' | 'hit' | 'dash' | 'fall' | 'eliminate' | 'winner';
  actorId: string;
  targetId?: string;
  data?: any;
  timestamp: number;
}

export interface Arena3DParticle {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  alpha: number;
  maxLife: number;
  createdAt: number;
}
