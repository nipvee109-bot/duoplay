/**
 * DUOPLAY PHASE 68: BATTLE ARENA MOVEMENT & DASH AUDIT
 */

import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer, ArenaPlayerInput } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runMovementAudit() {
  console.log('================================================================');
  console.log('🏃 DUOPLAY PHASE 68: BATTLE ARENA MOVEMENT AUDIT 🏃');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];
  let player: ArenaPlayer = {
    playerId: 'p1',
    name: 'Test_Player',
    color: '#ef4444',
    x: 400,
    y: 400,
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
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  // 1. Acceleration & Max Speed Test
  console.log('--- 1. Testing Acceleration & Speed Clamping ---');
  const rightInput: ArenaPlayerInput = {
    moveX: 1,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: false,
    blast: false,
    shield: false,
  };

  for (let f = 0; f < 30; f++) {
    const res = updatePlayerPhysics(player, rightInput, map, 0.016, 1000 + f * 16);
    player = res.player;
  }

  assert(player.vx > 0, 'Velocity X must be positive');
  assert(player.vx <= ARENA_BALANCE.MOVE_SPEED + 0.01, `Velocity X (${player.vx}) must not exceed move speed (${ARENA_BALANCE.MOVE_SPEED})`);
  console.log(`  ✓ Player accelerated to ${player.vx.toFixed(2)} px/frame (Clamped at ${ARENA_BALANCE.MOVE_SPEED})`);

  // 2. Friction & Deceleration Test
  console.log('--- 2. Testing Friction & Deceleration ---');
  const stopInput: ArenaPlayerInput = {
    moveX: 0,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: false,
    blast: false,
    shield: false,
  };

  for (let f = 0; f < 30; f++) {
    const res = updatePlayerPhysics(player, stopInput, map, 0.016, 2000 + f * 16);
    player = res.player;
  }

  assert(player.vx === 0 && player.vy === 0, 'Player must come to a complete stop via friction');
  console.log('  ✓ Friction successfully brought velocity to 0.');

  // 3. Dash Burst & Energy Drain Test
  console.log('--- 3. Testing Dash Burst & Energy Cost ---');
  const dashInput: ArenaPlayerInput = {
    moveX: 1,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: true,
    blast: false,
    shield: false,
  };

  const initialEnergy = player.energy;
  const resDash = updatePlayerPhysics(player, dashInput, map, 0.016, 3000);
  player = resDash.player;

  assert(player.energy === initialEnergy - ARENA_BALANCE.DASH_ENERGY_COST, 'Dash must consume energy');
  assert(player.vx >= ARENA_BALANCE.DASH_SPEED - 1, 'Dash must burst velocity');
  assert(Boolean(player.invulnerableUntil && player.invulnerableUntil > 3000), 'Dash grants invulnerability');
  console.log(`  ✓ Dash activated: Speed ${player.vx.toFixed(1)}, Energy ${player.energy}/${player.maxEnergy}`);

  // 4. Boundary Clamping Test
  console.log('--- 4. Testing Boundary Constraints ---');
  player.x = map.width + 100;
  player.y = -50;
  const resBound = updatePlayerPhysics(player, stopInput, map, 0.016, 4000);
  player = resBound.player;

  const r = ARENA_BALANCE.PLAYER_RADIUS;
  assert(player.x === map.width - r, `Player X (${player.x}) must clamp to width - r (${map.width - r})`);
  assert(player.y === r, `Player Y (${player.y}) must clamp to r (${r})`);
  console.log('  ✓ Player position clamped safely inside map boundaries.');

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA MOVEMENT AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runMovementAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
