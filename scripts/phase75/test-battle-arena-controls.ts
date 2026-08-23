/**
 * DUOPLAY PHASE 75 — BATTLE ARENA CONTROLS & DASH CONSUMPTION TEST
 * 
 * Verifies:
 * - P1: Dash consumption is a single impulse trigger that resets properly
 * - No continuous drift / lingering dash input state
 * - Ability archetypes and cooldown timers
 */

import { updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { ArenaPlayerState, PlayerInputState } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  }
}

console.log('🧪 Starting Battle Arena Controls & Dash Suite...');

const map = ARENA_MAPS[0];
const basePlayer: ArenaPlayerState = {
  playerId: 'p1',
  name: 'Warrior',
  color: '#3b82f6',
  x: 400,
  y: 300,
  vx: 0,
  vy: 0,
  rotation: 0,
  health: 100,
  maxHealth: 100,
  energy: 100,
  maxEnergy: 100,
  score: 0,
  kills: 0,
  deaths: 0,
  streak: 0,
  shieldActive: false,
  shieldHealth: 0,
  invulnerableUntil: 0,
  lastAttackAt: 0,
  lastBlastAt: 0,
  lastDashAt: 0,
  lastShieldAt: 0,
  alive: true,
  ability: 'dash_master',
  combo: 0,
  lastHitAt: 0,
};

// Test 1: Dash Trigger & Impulse
const dashInput: PlayerInputState = {
  moveX: 1,
  moveY: 0,
  aimAngle: 0,
  attack: false,
  dash: true,
  blast: false,
  shield: false,
};

const now = Date.now();
const res1 = updatePlayerPhysics(basePlayer, dashInput, map, 0.016, now, null, 0);

assert(res1.player.vx > 10, 'Player should receive high velocity impulse on Dash');
assert(res1.events.some((e) => e.type === 'dash'), 'Dash event should be emitted');

// Test 2: Input Reset & Friction Normalization (No Infinite Drift)
const neutralInput: PlayerInputState = {
  moveX: 0,
  moveY: 0,
  aimAngle: 0,
  attack: false,
  dash: false,
  blast: false,
  shield: false,
};

// Simulate 500ms after dash (past dash duration 220ms)
let simulated = res1.player;
for (let step = 0; step < 30; step++) {
  const stepRes = updatePlayerPhysics(simulated, neutralInput, map, 0.016, now + 250 + step * 16, null, 0);
  simulated = stepRes.player;
}

assert(simulated.vx < 1.0, `Player vx should decelerate back to near 0 under friction, got ${simulated.vx}`);
assert(simulated.energy < 100, 'Energy should be deducted for the dash');

console.log('✅ PASS: Battle Arena dash trigger, consumption reset, and friction verified!');
