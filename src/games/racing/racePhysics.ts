/**
 * DUOPLAY PHASE 65: TURBO RACE 2D PHYSICS & CHECKPOINT ENGINE
 */

import type { RacePlayer, TrackDefinition, VehicleConfig, Vector2D } from './raceTypes';

export interface VehicleInput {
  throttle: boolean; // Gas / Forward
  brake: boolean;    // Brake / Reverse
  steerLeft: boolean;
  steerRight: boolean;
  boost: boolean;
  useItem?: boolean;
}

/**
 * Calculates distance between two points
 */
export function getDistance(p1: Vector2D, p2: Vector2D): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Updates a single vehicle physics state for one frame (60 FPS tick)
 */
export function updateVehiclePhysics(
  player: RacePlayer,
  config: VehicleConfig,
  input: VehicleInput,
  track: TrackDefinition,
  deltaTimeSec: number = 1 / 60
): RacePlayer {
  if (player.finished) {
    // Slowly coast to stop
    return {
      ...player,
      speed: Math.max(0, player.speed - config.friction * 2),
      x: player.x + Math.cos(player.angle) * player.speed,
      y: player.y + Math.sin(player.angle) * player.speed,
    };
  }

  let { x, y, angle, speed, boostMeter, isBoosting, lap, currentCheckpoint, score } = player;
  let finished: boolean = Boolean(player.finished);
  let finishTimeMs: number | undefined = player.finishTimeMs;

  // 1. Boost Handling
  const isBoostRequested = input.boost && boostMeter >= 10;
  if (isBoostRequested || isBoosting) {
    if (boostMeter > 0) {
      isBoosting = true;
      boostMeter = Math.max(0, boostMeter - 0.75);
    } else {
      isBoosting = false;
    }
  } else {
    isBoosting = false;
    // Slow boost passive recharge up to 100
    boostMeter = Math.min(100, boostMeter + 0.15);
  }

  // Boost Pad Check
  if (track.boostPads) {
    for (const pad of track.boostPads) {
      if (getDistance({ x, y }, pad) < 40) {
        isBoosting = true;
        boostMeter = Math.min(100, boostMeter + 25);
        speed = Math.min(config.topSpeed * config.boostMultiplier, speed + 2.0);
      }
    }
  }

  // Active Item Effects
  let speedMultiplier = isBoosting ? config.boostMultiplier : 1.0;
  if (player.activeItem === 'turbo' && player.itemEffectUntil && Date.now() < player.itemEffectUntil) {
    speedMultiplier *= 1.35;
  } else if (player.activeItem === 'slow' && player.itemEffectUntil && Date.now() < player.itemEffectUntil) {
    speedMultiplier *= 0.55;
  }

  const effectiveMaxSpeed = config.topSpeed * speedMultiplier;
  const effectiveReverseSpeed = config.reverseSpeed;

  // 2. Acceleration & Braking
  if (input.throttle) {
    if (speed < 0) {
      speed += config.braking;
    } else {
      speed = Math.min(effectiveMaxSpeed, speed + config.acceleration);
    }
  } else if (input.brake) {
    if (speed > 0) {
      speed = Math.max(0, speed - config.braking);
    } else {
      speed = Math.max(-effectiveReverseSpeed, speed - config.acceleration * 0.7);
    }
  } else {
    // Natural friction
    if (speed > 0) {
      speed = Math.max(0, speed - config.friction);
    } else if (speed < 0) {
      speed = Math.min(0, speed + config.friction);
    }
  }

  // 3. Steering
  if (Math.abs(speed) > 0.1) {
    const steerDirection = speed > 0 ? 1 : -1;
    const currentTurnSpeed = config.turnSpeed * (speed / config.topSpeed);
    if (input.steerLeft) {
      angle -= currentTurnSpeed * steerDirection;
    }
    if (input.steerRight) {
      angle += currentTurnSpeed * steerDirection;
    }
  }

  // Normalize angle [-PI, PI]
  angle = Math.atan2(Math.sin(angle), Math.cos(angle));

  // 4. Movement Update
  let nextX = x + Math.cos(angle) * speed;
  let nextY = y + Math.sin(angle) * speed;

  // 5. Boundary Collision Check & Elastic Bounce
  const isOutOfBounds = nextX < 20 || nextX > track.width - 20 || nextY < 20 || nextY > track.height - 20;
  if (isOutOfBounds) {
    speed = -speed * 0.4;
    nextX = Math.max(25, Math.min(track.width - 25, nextX));
    nextY = Math.max(25, Math.min(track.height - 25, nextY));
  }

  // Obstacle Collision Check
  if (track.obstacles) {
    for (const obs of track.obstacles) {
      if (getDistance({ x: nextX, y: nextY }, obs) < obs.radius + 15) {
        if (obs.type === 'oil') {
          speed *= 0.5; // Slip and slow
          angle += (Math.random() - 0.5) * 0.5;
        } else {
          speed = -speed * 0.3; // Hard bump
        }
      }
    }
  }

  x = nextX;
  y = nextY;

  // 6. Checkpoint Progress Validation
  const targetCp = track.checkpoints[currentCheckpoint];
  if (targetCp && getDistance({ x, y }, targetCp) <= targetCp.radius) {
    currentCheckpoint++;

    // Hit all checkpoints in this lap -> check if crossing start/finish line
    if (currentCheckpoint >= track.checkpoints.length) {
      currentCheckpoint = 0;
      lap++;

      // Finish condition
      if (lap > track.totalLaps) {
        finished = true;
        finishTimeMs = Date.now();
        lap = track.totalLaps;
      }
    }
  }

  return {
    ...player,
    x,
    y,
    angle,
    speed,
    boostMeter,
    isBoosting,
    lap,
    currentCheckpoint,
    finished,
    finishTimeMs,
    score,
  };
}

/**
 * Calculates live position ranking for all players
 */
export function calculateLiveRankings(players: RacePlayer[], track: TrackDefinition): RacePlayer[] {
  return [...players].sort((a, b) => {
    // 1. Finished players come first ordered by finishTimeMs
    if (a.finished && b.finished) {
      return (a.finishTimeMs || 0) - (b.finishTimeMs || 0);
    }
    if (a.finished) return -1;
    if (b.finished) return 1;

    // 2. Higher Lap comes first
    if (a.lap !== b.lap) {
      return b.lap - a.lap;
    }

    // 3. Higher Checkpoint progress comes first
    if (a.currentCheckpoint !== b.currentCheckpoint) {
      return b.currentCheckpoint - a.currentCheckpoint;
    }

    // 4. Closer to next Checkpoint comes first
    const targetCp = track.checkpoints[a.currentCheckpoint] || track.checkpoints[0];
    if (targetCp) {
      const distA = getDistance({ x: a.x, y: a.y }, targetCp);
      const distB = getDistance({ x: b.x, y: b.y }, targetCp);
      return distA - distB;
    }

    return 0;
  });
}

/**
 * Deterministic rank points
 */
export const RANK_SCORES = [1000, 800, 650, 500, 400, 300, 200, 100];

export function getScoreForRank(rank: number): number {
  return RANK_SCORES[rank - 1] || 100;
}
