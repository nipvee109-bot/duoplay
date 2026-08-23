/**
 * DUOPLAY PHASE 65: TURBO RACE REGISTRY & DEFINITION AUDIT
 * 
 * Verifies:
 * - turbo-race is registered in GAME_DEFINITIONS with status: 'CANARY'
 * - Exactly 64 Production games remain untouched
 * - 6 balanced vehicles defined in RACE_VEHICLES
 * - 3 complete tracks defined in RACE_TRACKS
 * - All power-up items defined in RACE_ITEMS
 */

import { GAME_DEFINITIONS, getProductionGames, getCanaryGames } from '../../src/games/gameDefinitions';
import { RACE_VEHICLES } from '../../src/games/racing/raceVehicles';
import { RACE_TRACKS } from '../../src/games/racing/raceTracks';
import { RACE_ITEMS } from '../../src/games/racing/raceItems';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runTurboRaceRegistryAudit() {
  console.log('================================================================');
  console.log('📋 DUOPLAY PHASE 65: TURBO RACE REGISTRY & ASSET AUDIT 📋');
  console.log('================================================================\n');

  // 1. Production vs Canary Isolation
  const productionGames = GAME_DEFINITIONS.filter((g) => !g.status || g.status === 'PRODUCTION');
  const canaryGames = getCanaryGames();

  console.log(`  ✓ Built-in Production Games Count: ${productionGames.length} (Target: 65)`);
  console.log(`  ✓ Canary Staging Games Count: ${canaryGames.length} (Target: >= 3)`);
  assert(productionGames.length === 65, `Expected 65 production games, got ${productionGames.length}`);
  assert(canaryGames.length >= 3, `Expected at least 3 canary games, got ${canaryGames.length}`);

  const turboRaceDef = productionGames.find((g) => g.id === 'turbo-race');
  assert(Boolean(turboRaceDef), 'turbo-race must be registered in PRODUCTION catalog');
  assert(turboRaceDef?.status === 'PRODUCTION', 'turbo-race status must be PRODUCTION');
  assert(turboRaceDef?.minPlayers === 2, 'turbo-race minPlayers must be 2');
  assert(turboRaceDef?.maxPlayers === 8, 'turbo-race maxPlayers must be 8');
  assert(Boolean(turboRaceDef?.supportsRealtime), 'turbo-race must support realtime');

  console.log('  ✅ turbo-race registered as PRODUCTION with 65 production games intact.\n');

  // 2. Vehicle Registry & Balance
  console.log('--- 2. Auditing 6 Vehicles in RACE_VEHICLES ---');
  assert(RACE_VEHICLES.length === 6, `Expected 6 vehicles, got ${RACE_VEHICLES.length}`);
  const vIds = new Set<string>();

  RACE_VEHICLES.forEach((v) => {
    assert(!vIds.has(v.id), `Duplicate vehicle ID: ${v.id}`);
    vIds.add(v.id);
    assert(v.topSpeed >= 6.5 && v.topSpeed <= 8.0, `Vehicle [${v.id}] topSpeed out of balanced range`);
    assert(v.acceleration >= 0.12 && v.acceleration <= 0.25, `Vehicle [${v.id}] accel out of balanced range`);
    assert(v.turnSpeed >= 0.045 && v.turnSpeed <= 0.075, `Vehicle [${v.id}] turnSpeed out of balanced range`);
    assert(v.boostMultiplier >= 1.35 && v.boostMultiplier <= 1.60, `Vehicle [${v.id}] boost out of balanced range`);
    console.log(`    - ${v.emoji} [${v.id}] ${v.nameTh}: Speed=${v.topSpeed}, Accel=${v.acceleration}, Boost=x${v.boostMultiplier}`);
  });
  console.log('  ✅ 6/6 Vehicles competitively balanced.\n');

  // 3. Track Registry
  console.log('--- 3. Auditing 3 Tracks in RACE_TRACKS ---');
  assert(RACE_TRACKS.length === 3, `Expected 3 tracks, got ${RACE_TRACKS.length}`);
  RACE_TRACKS.forEach((t) => {
    assert(Boolean(t.id && t.name && t.nameTh), `Track missing name: ${t.id}`);
    assert(t.totalLaps === 3, `Track [${t.id}] totalLaps must be 3`);
    assert(t.checkpoints.length >= 4, `Track [${t.id}] must have at least 4 checkpoints`);
    assert(t.spawnPositions.length >= 8, `Track [${t.id}] must support at least 8 spawn positions`);
    console.log(`    - 🏁 [${t.id}] ${t.nameTh}: ${t.checkpoints.length} Checkpoints, ${t.totalLaps} Laps, ${t.spawnPositions.length} Spawns`);
  });
  console.log('  ✅ 3/3 Tracks validated.\n');

  // 4. Items & Power-ups
  console.log('--- 4. Auditing Power-Up Items in RACE_ITEMS ---');
  const itemsList = Object.values(RACE_ITEMS);
  assert(itemsList.length >= 4, `Expected at least 4 items, got ${itemsList.length}`);
  itemsList.forEach((item) => {
    assert(Boolean(item.id && item.nameTh && item.emoji), `Item missing metadata: ${item.id}`);
    assert(item.durationMs > 0, `Item [${item.id}] duration must be > 0`);
    console.log(`    - ${item.emoji} [${item.type}] ${item.nameTh}: Duration ${item.durationMs}ms`);
  });
  console.log('  ✅ Power-Up items validated.');

  console.log('\n================================================================');
  console.log('🎉 TURBO RACE REGISTRY & ASSET AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runTurboRaceRegistryAudit().catch((err) => {
  console.error('Fatal turbo race registry audit error:', err);
  process.exit(1);
});
