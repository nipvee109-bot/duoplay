/**
 * DUOPLAY PHASE 68: BATTLE ARENA COLLISION & HAZARD AUDIT
 */

import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { resolveCircleRectCollision, updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer, ArenaPlayerInput } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCollisionAudit() {
  console.log('================================================================');
  console.log('🧱 DUOPLAY PHASE 68: BATTLE ARENA COLLISION AUDIT 🧱');
  console.log('================================================================\n');

  // 1. Circle-Rect Obstacle Collision Test
  console.log('--- 1. Testing Obstacle Collision & Wall Sliding ---');
  const obstacle = { id: 'obs-test', x: 200, y: 200, width: 100, height: 100, type: 'wall' as const };
  const r = ARENA_BALANCE.PLAYER_RADIUS;

  // Player attempting to walk into the left side of the obstacle
  const res = resolveCircleRectCollision(200 - r + 5, 250, r, obstacle);
  assert(res.collided === true, 'Collision must be detected');
  assert(res.x <= 200 - r, 'Resolved X position must be pushed outside the wall');
  console.log(`  ✓ Obstacle penetration resolved: original ${200 - r + 5} -> resolved ${res.x}`);

  // 2. Danger Pit Hazard Zone Test
  console.log('--- 2. Testing Danger Pit Hazard Lava DoT ---');
  const dangerMap = ARENA_MAPS.find((m) => m.id === 'danger-pit')!;
  const lavaHazard = dangerMap.hazards[0];

  let victim: ArenaPlayer = {
    playerId: 'p_hazard',
    name: 'Victim',
    color: '#ef4444',
    x: lavaHazard.x,
    y: lavaHazard.y,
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

  const emptyInput: ArenaPlayerInput = {
    moveX: 0,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: false,
    blast: false,
    shield: false,
  };

  // Simulate 1 second inside lava
  for (let f = 0; f < 60; f++) {
    const resH = updatePlayerPhysics(victim, emptyInput, dangerMap, 0.016, 1000 + f * 16);
    victim = resH.player;
  }

  assert(victim.health < 100, 'Lava must inflict continuous damage');
  assert(victim.health <= 100 - lavaHazard.damagePerSec * 0.9, 'Lava damage per second verified');
  console.log(`  ✓ Hazard DoT verified: HP ${victim.health.toFixed(1)}/100`);

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA COLLISION & HAZARD AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runCollisionAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
