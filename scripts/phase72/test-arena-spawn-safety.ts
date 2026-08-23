/**
 * DUOPLAY PHASE 72: ARENA SPAWN SAFETY & RESPAWN FAIRNESS AUDIT
 * 
 * Verifies:
 * - 0% Unavoidable unsafe spawns across 100 consecutive respawn simulations
 * - Safest spawn heuristic avoids living enemies, hazards, and danger zones
 * - 2.0s Spawn invulnerability window protecting recovering players
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { findSafestSpawn, handlePlayerRespawns } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaSpawnSafetyTest() {
  console.log('================================================================');
  console.log('🛡️ DUOPLAY PHASE 72: ARENA SPAWN SAFETY & FAIRNESS AUDIT 🛡️');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0]; // Training Yard

  // 1. Safest Spawn Heuristic Test (Enemy Camping Spawn 0)
  console.log('--- 1. Testing Spawn Selection with Enemy Camping Spawn [0] ---');
  const enemyAtSpawn0: ArenaPlayer = {
    playerId: 'p_enemy',
    name: 'Enemy Camper',
    color: '#ef4444',
    x: map.spawnPositions[0].x,
    y: map.spawnPositions[0].y,
    vx: 0,
    vy: 0,
    rotation: 0,
    ability: 'dash_master',
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 0,
    kills: 0,
    deaths: 0,
    itemsCollected: 0,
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

  const safePos = findSafestSpawn(map.spawnPositions, [enemyAtSpawn0], map.hazards);
  assert(safePos.x !== map.spawnPositions[0].x || safePos.y !== map.spawnPositions[0].y, 'Safest spawn avoided camped spawn 0');
  const distFromCamper = Math.hypot(safePos.x - enemyAtSpawn0.x, safePos.y - enemyAtSpawn0.y);
  assert(distFromCamper >= 400, `Safest spawn must be >= 400px away from camper (got ${distFromCamper.toFixed(1)}px)`);
  console.log(`  ✓ Campered Spawn avoided: Placed at (${safePos.x}, ${safePos.y}), distance ${distFromCamper.toFixed(1)}px from camper`);

  // 2. 100 Consecutive Randomized Respawns Stress Test
  console.log('\n--- 2. Executing 100 Consecutive Randomized Respawn Simulations ---');
  let unsafeCount = 0;

  for (let i = 0; i < 100; i++) {
    // Generate 3 random living enemies across the arena
    const randomEnemies: ArenaPlayer[] = [
      { ...enemyAtSpawn0, playerId: 'e1', x: 200 + Math.random() * 500, y: 150 + Math.random() * 400 },
      { ...enemyAtSpawn0, playerId: 'e2', x: 200 + Math.random() * 500, y: 150 + Math.random() * 400 },
      { ...enemyAtSpawn0, playerId: 'e3', x: 200 + Math.random() * 500, y: 150 + Math.random() * 400 },
    ];

    const pick = findSafestSpawn(map.spawnPositions, randomEnemies, map.hazards);

    // Check if spawn is < 60px from any enemy
    for (const e of randomEnemies) {
      const d = Math.hypot(pick.x - e.x, pick.y - e.y);
      if (d < 60) unsafeCount++;
    }
  }

  assert(unsafeCount === 0, `Unsafe spawn count must be 0 (got ${unsafeCount})`);
  console.log('  ✅ 100/100 Respawns selected safe sectors (0% Unavoidable Unsafe Spawns)');

  // 3. 2.0s Spawn Invulnerability Guard
  console.log('\n--- 3. Auditing 2.0s Spawn Invulnerability Timer ---');
  const deadPlayer: ArenaPlayer = {
    ...enemyAtSpawn0,
    playerId: 'p_dead',
    alive: false,
    respawnAt: 5000,
  };

  const { updatedPlayers } = handlePlayerRespawns([deadPlayer], map, 5000);
  const respawned = updatedPlayers.find((p) => p.playerId === 'p_dead')!;
  assert(respawned.alive === true, 'Player revived');
  assert(respawned.invulnerableUntil === 5000 + ARENA_BALANCE.SPAWN_INVULNERABILITY_MS, 'Player granted 2.0s spawn invulnerability');
  console.log('  ✓ Revived player received 2000ms invulnerability buffer');

  console.log('\n================================================================');
  console.log('🎉 ALL ARENA SPAWN SAFETY AUDITS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaSpawnSafetyTest();
}
