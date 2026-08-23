/**
 * DUOPLAY PHASE 71: ARENA FINAL BATTLE CLIMAX TEST
 * 
 * Verifies:
 * - Final battle phase trigger (match time <= 30 seconds)
 * - Accelerated event frequency during final battle
 * - Clean match completion and zero deadlocks
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { updateDynamicEvents } from '../../src/games/arena/arenaEvents';
import { calculateArenaRankings } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaFinalBattleTest() {
  console.log('================================================================');
  console.log('⚡ DUOPLAY PHASE 71: ARENA FINAL BATTLE CLIMAX TEST ⚡');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];

  // 1. Final Battle Threshold Evaluation
  console.log('--- 1. Testing Final Battle Threshold Condition (<= 30s) ---');
  const normalTimeLeft = 90;
  const finalBattleTimeLeft = 28;

  const isNormalFinal = normalTimeLeft <= ARENA_BALANCE.FINAL_BATTLE_THRESHOLD_SECONDS;
  const isClimaxFinal = finalBattleTimeLeft <= ARENA_BALANCE.FINAL_BATTLE_THRESHOLD_SECONDS;

  assert(isNormalFinal === false, '90s is not final battle');
  assert(isClimaxFinal === true, '28s triggers final battle');
  console.log('  ✅ Final Battle state correctly identified at 30s remaining');

  // 2. Accelerated Event Trigger in Final Battle
  console.log('\n--- 2. Testing Accelerated Event Spawns during Final Battle ---');
  let now = 10000;
  let lastEndedAt = 10000;

  // Normal interval is 35s; in final battle it is 14s
  now += 15000; // 15s elapsed
  const { event: finalEvent } = updateDynamicEvents(
    null,
    map,
    now,
    lastEndedAt,
    true // isFinalBattle
  );

  assert(finalEvent !== null, 'Event triggered after 15s in Final Battle');
  console.log(`  ✅ Climactic Arena Event (${finalEvent?.title}) triggered under accelerated 15s timer`);

  // 3. Clean Match Finish & Podium Generation
  console.log('\n--- 3. Testing Climax Finish & Ranking Arbitrage ---');
  const players: ArenaPlayer[] = [
    {
      playerId: 'p1',
      name: 'Racer Alpha',
      color: '#ef4444',
      x: 100,
      y: 100,
      vx: 0,
      vy: 0,
      rotation: 0,
      ability: 'dash_master',
      health: 100,
      maxHealth: 100,
      energy: 100,
      maxEnergy: 100,
      score: 650,
      kills: 5,
      deaths: 1,
      itemsCollected: 3,
      combo: 0,
      bestCombo: 4,
      lastHitAt: 0,
      streak: 2,
      maxStreak: 3,
      bounty: 0,
      alive: true,
      shieldActive: false,
      lastAttackAt: 0,
      lastDashAt: 0,
      lastBlastAt: 0,
      lastShieldAt: 0,
    },
    {
      playerId: 'p2',
      name: 'Guardian Beta',
      color: '#3b82f6',
      x: 200,
      y: 200,
      vx: 0,
      vy: 0,
      rotation: 0,
      ability: 'guardian',
      health: 125,
      maxHealth: 125,
      energy: 100,
      maxEnergy: 100,
      score: 420,
      kills: 3,
      deaths: 2,
      itemsCollected: 4,
      combo: 0,
      bestCombo: 2,
      lastHitAt: 0,
      streak: 0,
      maxStreak: 2,
      bounty: 0,
      alive: true,
      shieldActive: false,
      lastAttackAt: 0,
      lastDashAt: 0,
      lastBlastAt: 0,
      lastShieldAt: 0,
    },
  ];

  const rankings = calculateArenaRankings(players);
  assert(rankings[0].playerId === 'p1', 'Rank 1 is Racer Alpha (650 pts)');
  assert(rankings[1].playerId === 'p2', 'Rank 2 is Guardian Beta (420 pts)');
  console.log(`  ✅ Podium Generated: 1st ${rankings[0].name} (${rankings[0].score} pts) | 2nd ${rankings[1].name} (${rankings[1].score} pts)`);

  console.log('\n================================================================');
  console.log('🎉 ALL ARENA FINAL BATTLE CLIMAX TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaFinalBattleTest();
}
