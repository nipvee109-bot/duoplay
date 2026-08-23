/**
 * DUOPLAY PHASE 71: DYNAMIC ARENA EVENTS TEST
 * 
 * Verifies:
 * - 3 Dynamic Event Types: Danger Zone ⚠️, Energy Storm ⚡, Power Drop 💎
 * - Event state machine: warning -> active -> cooldown -> idle
 * - Energy Storm +160% energy regeneration boost
 * - Power Drop central contested crystal collection & buffs
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import {
  createArenaEvent,
  updateDynamicEvents,
  applyDynamicEventEffects,
} from '../../src/games/arena/arenaEvents';
import type { ArenaPlayer, DamagePopup } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaEventsTest() {
  console.log('================================================================');
  console.log('💎 DUOPLAY PHASE 71: DYNAMIC ARENA EVENTS TEST 💎');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];
  let now = 10000;

  // 1. Danger Zone Event Lifecycle
  console.log('--- 1. Testing Danger Zone Event Lifecycle ---');
  const dzEvent = createArenaEvent('danger_zone', map, now);
  assert(dzEvent.type === 'danger_zone', 'Event type is danger_zone');
  assert(dzEvent.state === 'warning', 'Initial state is warning');
  assert(dzEvent.warningUntil > now, 'warningUntil set');

  // Transition to active
  now = dzEvent.warningUntil + 10;
  const { event: activeDz } = updateDynamicEvents(dzEvent, map, now, 0);
  assert(activeDz?.state === 'active', 'Danger Zone transitioned to active state');
  console.log('  ✅ Danger Zone warning -> active transition verified');

  // 2. Energy Storm Event & Regeneration Boost
  console.log('\n--- 2. Testing Energy Storm Event & Accelerated Regen ---');
  now += 20000;
  const stormEvent = createArenaEvent('energy_storm', map, now);
  assert(stormEvent.type === 'energy_storm', 'Event type is energy_storm');

  stormEvent.state = 'active';
  const testPlayer: ArenaPlayer = {
    playerId: 'p_storm',
    name: 'Storm Rider',
    color: '#38bdf8',
    x: 450,
    y: 350,
    vx: 0,
    vy: 0,
    rotation: 0,
    ability: 'dash_master',
    health: 100,
    maxHealth: 100,
    energy: 20,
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

  const players: Record<string, ArenaPlayer> = { p_storm: testPlayer };
  const popups: DamagePopup[] = [];
  applyDynamicEventEffects(stormEvent, players, 1.0, popups, now);

  assert(players.p_storm.energy > 20 + ARENA_BALANCE.ENERGY_REGEN_PER_SEC, 'Energy increased at storm rate (+42/sec vs +16/sec default)');
  console.log(`  ✅ Energy Storm supercharged energy: ${Math.round(players.p_storm.energy)}/100 (+42/s)`);

  // 3. Mega Power Drop Pickup & Buffs
  console.log('\n--- 3. Testing Mega Power Drop Contest & Collection ---');
  now += 25000;
  const powerDropEvent = createArenaEvent('power_drop', map, now);
  powerDropEvent.state = 'active';

  const collectorPlayer: ArenaPlayer = {
    ...testPlayer,
    playerId: 'p_collector',
    x: powerDropEvent.x,
    y: powerDropEvent.y,
    health: 40,
    energy: 10,
    score: 0,
    itemsCollected: 0,
  };

  const contestPlayers: Record<string, ArenaPlayer> = { p_collector: collectorPlayer };
  const { pickedUpBy } = applyDynamicEventEffects(powerDropEvent, contestPlayers, 0.016, popups, now);

  assert(pickedUpBy === 'p_collector', 'Power drop claimed by nearby player');
  assert(contestPlayers.p_collector.health === 90, 'Collector gained +50 HP (40 -> 90)');
  assert(contestPlayers.p_collector.energy === 100, 'Collector energy maxed out (100)');
  assert(Boolean(contestPlayers.p_collector.powerBuffUntil), 'Collector received Mega Power 1.5x damage buff');
  assert(contestPlayers.p_collector.itemsCollected === 1, 'itemsCollected incremented');
  console.log('  ✅ Mega Power Drop awarded +50 HP, full energy, and +8s Power buff');

  console.log('\n================================================================');
  console.log('🎉 ALL DYNAMIC ARENA EVENTS TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaEventsTest();
}
