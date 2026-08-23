/**
 * DUOPLAY PHASE 69: BATTLE ARENA DYNAMIC MAP EVENTS (DANGER ZONE) AUDIT
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { updateDangerZone, updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
}

async function runMapEventsAudit() {
  console.log('================================================================');
  console.log('🌋 DUOPLAY PHASE 69: BATTLE ARENA MAP EVENTS AUDIT 🌋');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];
  const now = 100000;
  const lastSpawn = now - ARENA_BALANCE.DANGER_ZONE_INTERVAL_MS - 100;

  // 1. Danger Zone Spawning & Warning Phase
  console.log('--- 1. Testing Danger Zone Spawning & Warning Lifecycle ---');
  const { dangerZone, newSpawnTime, event } = updateDangerZone(null, map, lastSpawn, now);

  assert(Boolean(dangerZone), 'Danger zone must be created after interval');
  assert(Boolean(event), 'Danger zone event must be emitted');
  assert(event?.type === 'danger_zone_warn', 'Event must be danger_zone_warn');
  assert(dangerZone!.warningUntil === now + ARENA_BALANCE.DANGER_ZONE_WARNING_MS, 'Warning duration must match balance');
  assert(dangerZone!.activeUntil > dangerZone!.warningUntil, 'Active duration must be after warning duration');
  console.log(`  ✓ Danger Zone Spawned at (${dangerZone!.x.toFixed(1)}, ${dangerZone!.y.toFixed(1)}), Warning for ${ARENA_BALANCE.DANGER_ZONE_WARNING_MS}ms`);

  // 2. Ticking Hazard Damage inside Active Danger Zone
  console.log('--- 2. Testing Active Danger Zone Damage over Time ---');
  const activeZone = {
    ...dangerZone!,
    warningUntil: now - 1000, // already past warning
    activeUntil: now + 10000,
  };

  const playerInside: ArenaPlayer = {
    playerId: 'p1',
    name: 'Victim',
    color: '#ef4444',
    x: activeZone.x,
    y: activeZone.y,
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

  const { player: postDmgPlayer } = updatePlayerPhysics(
    playerInside,
    { moveX: 0, moveY: 0, aimAngle: 0, attack: false, dash: false, blast: false, shield: false },
    map,
    1.0, // 1 second dt
    now,
    activeZone
  );

  assert(postDmgPlayer.health < 100, `Player inside active danger zone must take damage, got ${postDmgPlayer.health}`);
  console.log(`  ✓ Player Health after 1.0s in active Danger Zone: ${postDmgPlayer.health.toFixed(1)}/100`);

  console.log('\n================================================================');
  console.log('🎉 BATTLE ARENA MAP EVENTS AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runMapEventsAudit().catch((err) => {
  console.error('Fatal Map Events Error:', err);
  process.exit(1);
});
