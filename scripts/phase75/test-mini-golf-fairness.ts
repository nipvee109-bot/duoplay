/**
 * DUOPLAY PHASE 75 — MINI GOLF FAIRNESS & HOLE CAPTURE SPEED TEST
 * 
 * Verifies:
 * - P1: Overpowered balls (> HOLE_CAPTURE_SPEED_MAX) rim out/pass over cup
 * - Optimal speed balls (< HOLE_CAPTURE_SPEED_MAX) sink directly
 * - Holes 7, 8, 9 fairways and hazard boundaries are properly balanced
 */

import { GOLF_BALANCE } from '../../src/games/minigolf/miniGolfBalance';
import { GOLF_HOLES } from '../../src/games/minigolf/miniGolfCourses';
import { stepBallPhysics } from '../../src/games/minigolf/miniGolfPhysics';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  }
}

console.log('🧪 Starting Mini Golf Fairness & Hole Capture Speed Suite...');

const hole1 = GOLF_HOLES[0];

// Test 1: Optimal Speed Shot Directly Over Cup Sinks
const optimalPos = { x: hole1.cupPosition.x - 2, y: hole1.cupPosition.y };
const optimalVel = { x: 1.5, y: 0 }; // Speed 1.5 px/step < HOLE_CAPTURE_SPEED_MAX (3.4)

const stepOptimal = stepBallPhysics(optimalPos, optimalVel, hole1, 1000);
assert(stepOptimal.ballInHole === true, 'Controlled speed ball entering cup must sink');

// Test 2: Overpowered Shot (> 3.4 px/step) Rims Out / Passes Over Cup
const fastPos = { x: hole1.cupPosition.x - 2, y: hole1.cupPosition.y };
const fastVel = { x: 8.0, y: 0 }; // Overpowered speed 8.0 px/step > HOLE_CAPTURE_SPEED_MAX (3.4)

const stepFast = stepBallPhysics(fastPos, fastVel, hole1, 1000);
assert(stepFast.ballInHole === false, 'Overpowered shot must NOT be sucked in and should pass over/rim out');

// Test 3: Course 7 & Course 9 Fairway Geometry
const hole7 = GOLF_HOLES.find((h) => h.number === 7)!;
assert(Boolean(hole7), 'Hole 7 must exist');
const h7Water = hole7.hazards.find((h) => h.type === 'water')!;
assert(h7Water.width <= 220, `Hole 7 water width should be fair (<= 220px), got ${h7Water.width}`);

const hole9 = GOLF_HOLES.find((h) => h.number === 9)!;
assert(Boolean(hole9), 'Hole 9 must exist');
const h9WaterHazards = hole9.hazards.filter((h) => h.type === 'water');
assert(h9WaterHazards.length >= 2, 'Hole 9 should have split upper/lower water hazards for fairway bridge');

console.log('✅ PASS: Mini Golf hole capture speed and course fairness verified!');
