/**
 * DUOPLAY PHASE 68: BATTLE ARENA RESPAWN & INVULNERABILITY AUDIT
 */

import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { handlePlayerRespawns } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRespawnAudit() {
  console.log('================================================================');
  console.log('🔄 DUOPLAY PHASE 68: BATTLE ARENA RESPAWN AUDIT 🔄');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];
  const now = 1000;

  let deadPlayer: ArenaPlayer = {
    playerId: 'p_dead',
    name: 'Ghost',
    color: '#ef4444',
    x: 450,
    y: 350,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 0,
    maxHealth: 100,
    energy: 0,
    maxEnergy: 100,
    score: 100,
    kills: 1,
    deaths: 1,
    alive: false,
    respawnAt: now + ARENA_BALANCE.RESPAWN_DELAY_MS,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  // 1. Pending Respawn Guard Test
  console.log('--- 1. Testing Pending Respawn Delay ---');
  const resPending = handlePlayerRespawns([deadPlayer], map, now + 1000);
  assert(resPending.updatedPlayers[0].alive === false, 'Player must remain dead before respawn delay elapses');
  console.log('  ✓ Player correctly kept in respawn state.');

  // 2. Successful Respawn Test
  console.log('--- 2. Testing Respawn Trigger & Spawn Protection ---');
  const resSpawn = handlePlayerRespawns([deadPlayer], map, now + ARENA_BALANCE.RESPAWN_DELAY_MS + 10);
  const respawned = resSpawn.updatedPlayers[0];

  assert(respawned.alive === true, 'Player must respawn when timer expires');
  assert(respawned.health === 100, 'Health must restore to 100 on respawn');
  assert(respawned.energy === 100, 'Energy must restore to 100 on respawn');
  assert(Boolean(respawned.invulnerableUntil && respawned.invulnerableUntil > now), 'Respawn must grant temporary invulnerability');
  console.log(`  ✓ Player respawned at (${respawned.x}, ${respawned.y}) with spawn protection!`);

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA RESPAWN AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runRespawnAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
