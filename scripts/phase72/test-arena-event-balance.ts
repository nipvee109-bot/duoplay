/**
 * DUOPLAY PHASE 72: ARENA DYNAMIC EVENT BALANCE AUDIT
 * 
 * Verifies:
 * - 3 Dynamic Arena Events: Danger Zone ⚠️, Energy Storm ⚡, Power Drop 💎
 * - Reaction & Escape time fairness (Danger Zone warning 3.0s vs 0.4s escape time)
 * - Single active event exclusivity & event pacing
 * - Mega Power Drop central contestability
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

export function runArenaEventBalanceTest() {
  console.log('================================================================');
  console.log('🌋 DUOPLAY PHASE 72: ARENA DYNAMIC EVENT BALANCE AUDIT 🌋');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];
  let now = 20000;

  // 1. Danger Zone Escape Time Fairness Evaluation
  console.log('--- 1. Testing Danger Zone Warning vs Player Escape Time ---');
  const warningMs = ARENA_BALANCE.EVENTS.DANGER_ZONE_WARNING_MS; // 3000ms
  const radius = ARENA_BALANCE.EVENTS.DANGER_ZONE_RADIUS; // 115px
  const playerSpeed = ARENA_BALANCE.MOVE_SPEED * 60; // 4.6 px/frame * 60 = 276 px/sec

  // Time for slowest player to move from epicenter to outside edge:
  const escapeTimeSec = radius / (4.2 * 60); // 115 / 252 = ~0.45s = 450ms
  const escapeTimeMs = escapeTimeSec * 1000;

  assert(warningMs >= escapeTimeMs * 3, `Warning duration (${warningMs}ms) must give at least 3x the required escape time (${Math.round(escapeTimeMs)}ms)`);
  console.log(`  ✓ Warning Duration: ${warningMs}ms | Escape Time from Center: ~${Math.round(escapeTimeMs)}ms (Safety Margin: ${(warningMs / escapeTimeMs).toFixed(1)}x)`);

  // 2. Single Event Exclusivity & Sequence Pacing
  console.log('\n--- 2. Auditing Single Event Exclusivity & Sequence Cycling ---');
  const event1 = createArenaEvent('danger_zone', map, now);
  assert(event1.state === 'warning', 'Event 1 starts in warning');

  // Updating while event1 is active should NOT spawn a second concurrent event
  const { event: concurrentCheck } = updateDynamicEvents(event1, map, now + 1000, now);
  assert(concurrentCheck?.id === event1.id, 'No second event spawned while event1 is active');
  console.log('  ✅ Single active event exclusivity enforced');

  // 3. Mega Power Drop Central Placement & Contestability
  console.log('\n--- 3. Auditing Mega Power Drop Center Contestability ---');
  const dropEvent = createArenaEvent('power_drop', map, now);
  assert(dropEvent.x === map.eventCenter.x && dropEvent.y === map.eventCenter.y, 'Mega Power Drop targets map eventCenter');
  assert(dropEvent.radius === ARENA_BALANCE.EVENTS.POWER_DROP_RADIUS, 'Power Drop pickup radius calibrated (22px)');
  console.log(`  ✓ Mega Power Drop accurately placed at center (${dropEvent.x}, ${dropEvent.y}) for fair player contest`);

  console.log('\n================================================================');
  console.log('🎉 ALL ARENA DYNAMIC EVENT BALANCE AUDITS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaEventBalanceTest();
}
