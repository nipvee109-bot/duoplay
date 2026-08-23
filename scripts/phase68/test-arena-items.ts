/**
 * DUOPLAY PHASE 68: BATTLE ARENA POWER-UP ITEMS AUDIT
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { updateItemPickups } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer, ArenaItem } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runItemsAudit() {
  console.log('================================================================');
  console.log('✨ DUOPLAY PHASE 68: BATTLE ARENA POWER-UP ITEMS AUDIT ✨');
  console.log('================================================================\n');

  let player: ArenaPlayer = {
    playerId: 'p1',
    name: 'Collector',
    color: '#ef4444',
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 50, // Damaged
    maxHealth: 100,
    energy: 20, // Low energy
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

  const healItem: ArenaItem = {
    id: 'heal-1',
    type: 'heal',
    x: 100,
    y: 100,
    radius: 18,
    durationMs: 0,
    spawnedAt: 0,
    respawnTimeMs: 12000,
    isActive: true,
  };

  const speedItem: ArenaItem = {
    id: 'speed-1',
    type: 'speed',
    x: 100,
    y: 100,
    radius: 18,
    durationMs: 6000,
    spawnedAt: 0,
    respawnTimeMs: 12000,
    isActive: true,
  };

  // 1. Heal Item Pickup Test
  console.log('--- 1. Testing Heal Power-up Pickup ---');
  const now = 1000;
  const resHeal = updateItemPickups([player], [healItem], now);
  player = resHeal.updatedPlayers[0];

  assert(player.health === 50 + ARENA_BALANCE.HEAL_AMOUNT, 'Heal item must restore health');
  assert(player.score === ARENA_BALANCE.SCORE_ITEM_PICKUP, 'Item pickup must award score');
  assert(resHeal.updatedItems[0].isActive === false, 'Picked up item must become inactive');
  console.log(`  ✓ Heal applied: HP ${player.health}/100, Score ${player.score}`);

  // 2. Anti-Duplicate Pickup Guard
  console.log('--- 2. Testing Anti-Duplicate Inactive Pickup Guard ---');
  const resDup = updateItemPickups([player], resHeal.updatedItems, now + 100);
  assert(resDup.events.length === 0, 'Inactive item must not trigger another pickup');
  console.log('  ✓ Inactive item correctly ignored.');

  // 3. Speed Buff Item Pickup Test
  console.log('--- 3. Testing Speed Buff Item ---');
  const resSpeed = updateItemPickups([player], [speedItem], now + 200);
  player = resSpeed.updatedPlayers[0];
  assert(Boolean(player.speedBuffUntil && player.speedBuffUntil > now), 'Speed buff duration set');
  console.log(`  ✓ Speed buff active until ${player.speedBuffUntil}`);

  // 4. Item Respawn Cycle Test
  console.log('--- 4. Testing Item Respawn Cycle ---');
  const resRespawn = updateItemPickups(
    [player],
    resHeal.updatedItems,
    now + healItem.respawnTimeMs + 500
  );
  assert(resRespawn.updatedItems[0].isActive === true, 'Item must reactivate after respawn delay');
  console.log('  ✓ Item respawn cycle verified.');

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA POWER-UP ITEMS AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runItemsAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
