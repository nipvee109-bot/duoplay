/**
 * DUOPLAY PHASE 69: BATTLE ARENA SPAWN SAFETY & ANTI-CAMP AUDIT
 */

import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { findSafestSpawn } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
}

async function runSpawnSafetyAudit() {
  console.log('================================================================');
  console.log('🛡️ DUOPLAY PHASE 69: BATTLE ARENA SPAWN SAFETY AUDIT 🛡️');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0]; // training yard
  // Spawn positions: (100, 100), (700, 500), (700, 100), (100, 500), etc.

  // Simulate enemies camping at (100, 100) and (100, 500)
  const enemy1: ArenaPlayer = {
    playerId: 'p1',
    name: 'Camper1',
    color: '#ef4444',
    x: 105,
    y: 105,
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
    combo: 0,
    bestCombo: 0,
    lastHitAt: 0,
    streak: 0,
    maxStreak: 0,
    bounty: 0,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  const enemy2: ArenaPlayer = {
    playerId: 'p2',
    name: 'Camper2',
    color: '#ef4444',
    x: 110,
    y: 490,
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
    combo: 0,
    bestCombo: 0,
    lastHitAt: 0,
    streak: 0,
    maxStreak: 0,
    bounty: 0,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  console.log('--- 1. Testing Safest Spawn Point Selection ---');
  const safest = findSafestSpawn(map.spawnPositions, [enemy1, enemy2], map.hazards, null);

  assert(Boolean(safest), 'Safest spawn must be found');
  // Should pick spawn far away on the right side e.g. (700, 500) or (700, 100)
  assert(safest.x > 300, `Spawn must avoid campers on the left (x=100), chosen spawn: (${safest.x}, ${safest.y})`);
  console.log(`  ✓ Smart spawn algorithm avoided camped zone (x=100) and selected safe coordinates: (${safest.x}, ${safest.y})`);

  console.log('\n================================================================');
  console.log('🎉 BATTLE ARENA SPAWN SAFETY AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runSpawnSafetyAudit().catch((err) => {
  console.error('Fatal Spawn Safety Error:', err);
  process.exit(1);
});
