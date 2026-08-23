/**
 * DUOPLAY MINI GOLF — BALANCE & PHYSICS CONSTANTS
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 *
 * Centralized deterministic physics constants.
 * All clients must use these exact constants for synchronized simulations.
 */

export const GOLF_BALANCE = {
  // Course dimensions (standard virtual coordinate space)
  COURSE_WIDTH: 800,
  COURSE_HEIGHT: 600,

  // Ball properties
  BALL_RADIUS: 7.5,
  BALL_MASS: 1.0,
  MAX_POWER: 100, // Max power input percentage
  MIN_POWER: 5,   // Min shot power
  POWER_TO_VELOCITY_RATIO: 0.185, // converts 0-100 power to initial pixels/ms speed (max ~18.5 px/ms)
  MAX_VELOCITY: 18.5,

  // Friction & Surface resistance
  BASE_FRICTION: 0.982,       // Normal grass fairway friction per frame (at 60fps equivalent)
  SAND_FRICTION: 0.915,       // Sand trap heavy resistance
  STOP_VELOCITY_EPSILON: 0.08, // When speed drops below this px/frame, ball is at rest

  // Wall bounce & elasticity
  WALL_RESTITUTION: 0.78,     // Normal cushion bounce factor
  BUMPER_RESTITUTION: 1.25,   // High-energy pinball bumper bounce
  OBSTACLE_RESTITUTION: 0.75, // Brick / wood obstacle bounce

  // Hole / Cup mechanics
  HOLE_RADIUS: 13,            // Physical cup radius
  HOLE_SUCTION_RADIUS: 16,    // Gravity well influence radius
  HOLE_SUCTION_STRENGTH: 0.025,// Subtle pull towards cup center when right on lip
  HOLE_CAPTURE_SPEED_MAX: 3.4, // If speed > 3.4 px/frame, ball rims out/overshoots rewarding power control

  // Hazards
  WATER_PENALTY_STROKES: 1,
  VOID_PENALTY_STROKES: 1,
  SAND_EXTRA_FRICTION_MULT: 3.5,

  // Boost strip
  BOOST_STRIP_ACCEL: 0.45,

  // Match progression
  TOTAL_HOLES: 9,
  MAX_STROKES_PER_HOLE: 10,  // Stroke cap for pacing
  TURN_TIMEOUT_SECONDS: 45,  // Turn timer safeguard
  CELEBRATION_DURATION_MS: 2200,

  // Player ball colors (high contrast, distinct for up to 8 players)
  PLAYER_COLORS: [
    '#ffffff', // White (Classic)
    '#f59e0b', // Amber Gold
    '#3b82f6', // Bright Blue
    '#ef4444', // Crimson Red
    '#10b981', // Emerald Green
    '#8b5cf6', // Purple
    '#ec4899', // Pink
    '#06b6d4', // Cyan
  ],
} as const;
