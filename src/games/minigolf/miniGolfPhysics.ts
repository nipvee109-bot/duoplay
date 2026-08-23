/**
 * DUOPLAY MINI GOLF — DETERMINISTIC 2D PHYSICS ENGINE
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 *
 * Implements:
 * - Deterministic continuous integration
 * - Circle-to-LineSegment wall collisions with normal reflection
 * - Circle-to-Box & Circle-to-Bumper collisions
 * - Dynamic moving obstacles calculated deterministically by timestamp
 * - Sand bunker high-friction zones
 * - Water/Void out-of-bounds hazard containment & penalty reset
 * - Boost strip acceleration zones
 * - Cup gravity suction & speed-threshold hole sinking
 * - Safe trajectory preview simulation
 */

import { GOLF_BALANCE } from './miniGolfBalance';
import type {
  GolfHole,
  GolfPlayer,
  GolfStrokeEvent,
  GolfTrajectoryPoint,
  HazardArea,
  MovingObstacle,
  ObstacleBox,
  Vector2D,
  WallSegment,
} from './miniGolfTypes';

export interface PhysicsSimulationStepResult {
  ballPosition: Vector2D;
  ballVelocity: Vector2D;
  isMoving: boolean;
  ballInHole: boolean;
  hazardTriggered?: HazardArea;
  wallHit?: boolean;
  boostHit?: boolean;
}

// ─── Mathematical & Vector Utilities ─────────────────────────────────

export function distance(p1: Vector2D, p2: Vector2D): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function distanceSquared(p1: Vector2D, p2: Vector2D): number {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return dx * dx + dy * dy;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Calculates current position of a moving obstacle deterministically by timestamp.
 */
export function getMovingObstaclePosition(
  obs: MovingObstacle,
  timestamp: number
): { x: number; y: number; width: number; height: number } {
  const period = obs.periodMs || 3000;
  const offset = obs.initialOffsetMs || 0;
  const t = ((timestamp + offset) % period) / period; // 0 to 1

  // Ping-pong triangle wave (0 -> 1 -> 0)
  const progress = t < 0.5 ? t * 2 : (1 - t) * 2;

  const currentX = obs.x + (obs.rangeX || 0) * progress;
  const currentY = obs.y + (obs.rangeY || 0) * progress;

  return {
    x: currentX,
    y: currentY,
    width: obs.width,
    height: obs.height,
  };
}

/**
 * Circle to Line Segment collision resolution
 */
export function resolveCircleLineCollision(
  pos: Vector2D,
  vel: Vector2D,
  radius: number,
  wall: WallSegment
): { hit: boolean; newPos: Vector2D; newVel: Vector2D } {
  const { x1, y1, x2, y2 } = wall;
  const restitution = wall.restitution ?? GOLF_BALANCE.WALL_RESTITUTION;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return { hit: false, newPos: pos, newVel: vel };

  // Project circle center onto line segment clamped to [0, 1]
  const t = clamp(((pos.x - x1) * dx + (pos.y - y1) * dy) / lenSq, 0, 1);
  const closestX = x1 + t * dx;
  const closestY = y1 + t * dy;

  const distSq = (pos.x - closestX) * (pos.x - closestX) + (pos.y - closestY) * (pos.y - closestY);

  if (distSq < radius * radius && distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    // Collision normal pointing away from line to circle center
    const nx = (pos.x - closestX) / dist;
    const ny = (pos.y - closestY) / dist;

    // Normal velocity component
    const normalVel = vel.x * nx + vel.y * ny;

    // Only bounce if moving towards the line
    if (normalVel < 0) {
      // Reflect velocity: v' = v - (1 + e) * (v . n) * n
      const impulse = -(1 + restitution) * normalVel;
      const newVx = vel.x + impulse * nx;
      const newVy = vel.y + impulse * ny;

      // Push ball out of penetration
      const penetration = radius - dist;
      const newPx = pos.x + nx * (penetration + 0.5);
      const newPy = pos.y + ny * (penetration + 0.5);

      return {
        hit: true,
        newPos: { x: newPx, y: newPy },
        newVel: { x: newVx, y: newVy },
      };
    }
  }

  return { hit: false, newPos: pos, newVel: vel };
}

/**
 * Circle to Axis-Aligned Box collision resolution
 */
export function resolveCircleBoxCollision(
  pos: Vector2D,
  vel: Vector2D,
  radius: number,
  box: { x: number; y: number; width: number; height: number; restitution?: number; isBumper?: boolean }
): { hit: boolean; newPos: Vector2D; newVel: Vector2D } {
  const restitution = box.isBumper
    ? (box.restitution ?? GOLF_BALANCE.BUMPER_RESTITUTION)
    : (box.restitution ?? GOLF_BALANCE.OBSTACLE_RESTITUTION);

  // Find closest point on box to circle center
  const closestX = clamp(pos.x, box.x, box.x + box.width);
  const closestY = clamp(pos.y, box.y, box.y + box.height);

  const distX = pos.x - closestX;
  const distY = pos.y - closestY;
  const distSq = distX * distX + distY * distY;

  if (distSq < radius * radius) {
    let nx = 0;
    let ny = 0;
    let dist = Math.sqrt(distSq);

    if (dist > 0.0001) {
      nx = distX / dist;
      ny = distY / dist;
    } else {
      // Inside box, push out toward nearest edge
      const leftDist = pos.x - box.x;
      const rightDist = box.x + box.width - pos.x;
      const topDist = pos.y - box.y;
      const botDist = box.y + box.height - pos.y;
      const minEdge = Math.min(leftDist, rightDist, topDist, botDist);

      if (minEdge === leftDist) { nx = -1; ny = 0; }
      else if (minEdge === rightDist) { nx = 1; ny = 0; }
      else if (minEdge === topDist) { nx = 0; ny = -1; }
      else { nx = 0; ny = 1; }
      dist = 0.001;
    }

    const normalVel = vel.x * nx + vel.y * ny;

    if (normalVel < 0) {
      const impulse = -(1 + restitution) * normalVel;
      let newVx = vel.x + impulse * nx;
      let newVy = vel.y + impulse * ny;

      if (box.isBumper) {
        // Boost bumper gives a little extra pop
        newVx *= 1.1;
        newVy *= 1.1;
      }

      const penetration = radius - dist;
      const newPx = pos.x + nx * (penetration + 0.5);
      const newPy = pos.y + ny * (penetration + 0.5);

      return {
        hit: true,
        newPos: { x: newPx, y: newPy },
        newVel: { x: newVx, y: newVy },
      };
    }
  }

  return { hit: false, newPos: pos, newVel: vel };
}

/**
 * Initializes ball velocity from player's aim angle and power percentage
 */
export function calculateInitialVelocity(angle: number, power: number): Vector2D {
  const clampedPower = clamp(power, 0, GOLF_BALANCE.MAX_POWER);
  const speed = clampedPower * GOLF_BALANCE.POWER_TO_VELOCITY_RATIO;
  return {
    x: Math.cos(angle) * speed,
    y: Math.sin(angle) * speed,
  };
}

/**
 * Single physics step simulation for a ball on a given course hole.
 */
export function stepBallPhysics(
  currentPos: Vector2D,
  currentVel: Vector2D,
  hole: GolfHole,
  timestamp: number,
  subSteps: number = 2
): PhysicsSimulationStepResult {
  let pos = { ...currentPos };
  let vel = { ...currentVel };
  let wallHit = false;
  let boostHit = false;

  const dt = 1.0 / subSteps;

  for (let s = 0; s < subSteps; s++) {
    const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);

    if (speed < GOLF_BALANCE.STOP_VELOCITY_EPSILON) {
      return {
        ballPosition: pos,
        ballVelocity: { x: 0, y: 0 },
        isMoving: false,
        ballInHole: false,
      };
    }

    // 1. Check Cup Suction & Sinking
    const cupDist = distance(pos, hole.cupPosition);
    const cupRadius = hole.cupRadius ?? GOLF_BALANCE.HOLE_RADIUS;

    if (cupDist < cupRadius) {
      // Ball is over the cup. Check speed threshold
      if (speed <= GOLF_BALANCE.HOLE_CAPTURE_SPEED_MAX) {
        // Direct Hole In!
        return {
          ballPosition: { ...hole.cupPosition },
          ballVelocity: { x: 0, y: 0 },
          isMoving: false,
          ballInHole: true,
        };
      } else {
        // High speed overshoot / rim out (applies deflection and drag)
        vel.x *= 0.85;
        vel.y *= 0.85;
      }
    } else if (cupDist < GOLF_BALANCE.HOLE_SUCTION_RADIUS) {
      // Suction well: pull slightly toward cup center
      const pullX = ((hole.cupPosition.x - pos.x) / cupDist) * GOLF_BALANCE.HOLE_SUCTION_STRENGTH * dt;
      const pullY = ((hole.cupPosition.y - pos.y) / cupDist) * GOLF_BALANCE.HOLE_SUCTION_STRENGTH * dt;
      vel.x += pullX;
      vel.y += pullY;
    }

    // 2. Check Boost Strips
    for (const boost of hole.boostStrips) {
      if (
        pos.x >= boost.x &&
        pos.x <= boost.x + boost.width &&
        pos.y >= boost.y &&
        pos.y <= boost.y + boost.height
      ) {
        boostHit = true;
        const boostVx = Math.cos(boost.directionAngle) * boost.boostMagnitude * dt;
        const boostVy = Math.sin(boost.directionAngle) * boost.boostMagnitude * dt;
        vel.x += boostVx;
        vel.y += boostVy;
      }
    }

    // 3. Check Hazards
    let surfaceFriction: number = GOLF_BALANCE.BASE_FRICTION;

    for (const hazard of hole.hazards) {
      if (
        pos.x >= hazard.x &&
        pos.x <= hazard.x + hazard.width &&
        pos.y >= hazard.y &&
        pos.y <= hazard.y + hazard.height
      ) {
        if (hazard.type === 'water' || hazard.type === 'void' || hazard.type === 'lava') {
          // Ball fell into water / out of bounds!
          return {
            ballPosition: hazard.resetPosition ?? { ...hole.teePosition },
            ballVelocity: { x: 0, y: 0 },
            isMoving: false,
            ballInHole: false,
            hazardTriggered: hazard,
          };
        } else if (hazard.type === 'sand') {
          // Sand trap applies heavy friction
          surfaceFriction = GOLF_BALANCE.SAND_FRICTION;
        }
      }
    }

    // 4. Move Ball Position
    pos.x += vel.x * dt;
    pos.y += vel.y * dt;

    // 5. Apply Surface Friction
    const stepFriction = Math.pow(surfaceFriction, dt);
    vel.x *= stepFriction;
    vel.y *= stepFriction;

    // 6. Wall Collisions
    for (const wall of hole.walls) {
      const res = resolveCircleLineCollision(pos, vel, GOLF_BALANCE.BALL_RADIUS, wall);
      if (res.hit) {
        wallHit = true;
        pos = res.newPos;
        vel = res.newVel;
      }
    }

    // 7. Static Obstacle Collisions
    for (const obs of hole.obstacles) {
      const res = resolveCircleBoxCollision(pos, vel, GOLF_BALANCE.BALL_RADIUS, obs);
      if (res.hit) {
        wallHit = true;
        pos = res.newPos;
        vel = res.newVel;
      }
    }

    // 8. Moving Obstacle Collisions
    for (const movingObs of hole.movingObstacles) {
      const currentBox = getMovingObstaclePosition(movingObs, timestamp);
      const res = resolveCircleBoxCollision(pos, vel, GOLF_BALANCE.BALL_RADIUS, currentBox);
      if (res.hit) {
        wallHit = true;
        pos = res.newPos;
        vel = res.newVel;
      }
    }

    // 9. Boundary clamp safety
    if (pos.x < GOLF_BALANCE.BALL_RADIUS) {
      pos.x = GOLF_BALANCE.BALL_RADIUS;
      vel.x = -vel.x * GOLF_BALANCE.WALL_RESTITUTION;
      wallHit = true;
    } else if (pos.x > GOLF_BALANCE.COURSE_WIDTH - GOLF_BALANCE.BALL_RADIUS) {
      pos.x = GOLF_BALANCE.COURSE_WIDTH - GOLF_BALANCE.BALL_RADIUS;
      vel.x = -vel.x * GOLF_BALANCE.WALL_RESTITUTION;
      wallHit = true;
    }
    if (pos.y < GOLF_BALANCE.BALL_RADIUS) {
      pos.y = GOLF_BALANCE.BALL_RADIUS;
      vel.y = -vel.y * GOLF_BALANCE.WALL_RESTITUTION;
      wallHit = true;
    } else if (pos.y > GOLF_BALANCE.COURSE_HEIGHT - GOLF_BALANCE.BALL_RADIUS) {
      pos.y = GOLF_BALANCE.COURSE_HEIGHT - GOLF_BALANCE.BALL_RADIUS;
      vel.y = -vel.y * GOLF_BALANCE.WALL_RESTITUTION;
      wallHit = true;
    }
  }

  const finalSpeed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
  const isMoving = finalSpeed >= GOLF_BALANCE.STOP_VELOCITY_EPSILON;

  return {
    ballPosition: isMoving ? pos : { ...pos },
    ballVelocity: isMoving ? vel : { x: 0, y: 0 },
    isMoving,
    ballInHole: false,
    wallHit,
    boostHit,
  };
}

/**
 * Calculates a short trajectory preview array (up to maxPoints) for aiming assistance.
 */
export function calculateTrajectoryPreview(
  startPos: Vector2D,
  angle: number,
  power: number,
  hole: GolfHole,
  maxPoints: number = 24
): GolfTrajectoryPoint[] {
  const points: GolfTrajectoryPoint[] = [];
  let pos = { ...startPos };
  let vel = calculateInitialVelocity(angle, power);

  points.push({ x: pos.x, y: pos.y, speed: Math.sqrt(vel.x * vel.x + vel.y * vel.y) });

  for (let i = 0; i < maxPoints; i++) {
    const step = stepBallPhysics(pos, vel, hole, Date.now(), 2);
    pos = step.ballPosition;
    vel = step.ballVelocity;

    const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
    points.push({ x: pos.x, y: pos.y, speed });

    if (!step.isMoving || step.ballInHole || step.hazardTriggered) {
      break;
    }
  }

  return points;
}
