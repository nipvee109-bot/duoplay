/**
 * DUOPLAY PHASE 68: BATTLE ARENA SCORING & LEADERBOARD AUDIT
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { calculateArenaRankings } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runScoringAudit() {
  console.log('================================================================');
  console.log('🏆 DUOPLAY PHASE 68: BATTLE ARENA SCORING AUDIT 🏆');
  console.log('================================================================\n');

  const p1: ArenaPlayer = {
    playerId: 'p1',
    name: 'Alpha',
    color: '#ef4444',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 350,
    kills: 3,
    deaths: 1,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  const p2: ArenaPlayer = {
    playerId: 'p2',
    name: 'Beta',
    color: '#3b82f6',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 500, // Winner
    kills: 4,
    deaths: 0,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  const p3: ArenaPlayer = {
    playerId: 'p3',
    name: 'Gamma',
    color: '#10b981',
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 200,
    kills: 1,
    deaths: 3,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  console.log('--- 1. Testing Deterministic Ranking Calculation ---');
  const rankings = calculateArenaRankings([p1, p3, p2]);

  assert(rankings[0].playerId === 'p2', '1st place must be Beta (500 pts)');
  assert(rankings[1].playerId === 'p1', '2nd place must be Alpha (350 pts)');
  assert(rankings[2].playerId === 'p3', '3rd place must be Gamma (200 pts)');

  console.log(`  ✓ 1st Place: ${rankings[0].name} (${rankings[0].score} pts, ${rankings[0].kills} Kills)`);
  console.log(`  ✓ 2nd Place: ${rankings[1].name} (${rankings[1].score} pts, ${rankings[1].kills} Kills)`);
  console.log(`  ✓ 3rd Place: ${rankings[2].name} (${rankings[2].score} pts, ${rankings[2].kills} Kills)`);

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA SCORING AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runScoringAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
