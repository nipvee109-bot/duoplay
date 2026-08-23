/**
 * DUOPLAY PHASE 69: BATTLE ARENA COMEBACK & BOUNTY AUDIT
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { handleBasicAttack } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
}

async function runComebackAudit() {
  console.log('================================================================');
  console.log('💰 DUOPLAY PHASE 69: BATTLE ARENA COMEBACK & BOUNTY AUDIT 💰');
  console.log('================================================================\n');

  // Leader with Kill Streak & Bounty
  const leader: ArenaPlayer = {
    playerId: 'p1',
    name: 'ArenaLeader',
    color: '#ef4444',
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 10, // low health
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 800,
    kills: 6,
    deaths: 0,
    combo: 0,
    bestCombo: 4,
    lastHitAt: 0,
    streak: 3,
    maxStreak: 3,
    bounty: ARENA_BALANCE.BOUNTY_REWARD, // 75 pts bounty
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  // Trailing Player
  const challenger: ArenaPlayer = {
    playerId: 'p2',
    name: 'Challenger',
    color: '#3b82f6',
    x: 130,
    y: 100,
    vx: 0,
    vy: 0,
    rotation: Math.PI, // facing left towards leader
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 100,
    kills: 0,
    deaths: 2,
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

  console.log('--- 1. Testing Bounty Award upon Defeating Streaking Leader ---');
  const now = 5000;
  const { updatedPlayers, events, popups } = handleBasicAttack(challenger, [challenger, leader], now);

  const updatedChallenger = updatedPlayers.find((p) => p.playerId === 'p2')!;
  const updatedLeader = updatedPlayers.find((p) => p.playerId === 'p1')!;

  assert(!updatedLeader.alive, 'Leader must be KOd');
  assert(updatedLeader.streak === 0, 'Leader streak must reset to 0');
  assert(updatedChallenger.score >= 100 + ARENA_BALANCE.SCORE_KO + ARENA_BALANCE.BOUNTY_REWARD, `Challenger score must include bounty bonus, got ${updatedChallenger.score}`);

  const koEvent = events.find((e) => e.type === 'ko' && e.actorId === 'p2');
  assert(Boolean(koEvent), 'KO event must be recorded');
  assert(koEvent!.data?.bountyClaimed === ARENA_BALANCE.BOUNTY_REWARD, `KO event must record bounty reward (${ARENA_BALANCE.BOUNTY_REWARD})`);

  console.log(`  ✓ Leader Bounty Claimed: +${ARENA_BALANCE.BOUNTY_REWARD} pts bounty awarded to Challenger!`);
  console.log(`  ✓ Challenger new score: ${updatedChallenger.score}`);

  console.log('\n================================================================');
  console.log('🎉 BATTLE ARENA COMEBACK & BOUNTY AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runComebackAudit().catch((err) => {
  console.error('Fatal Comeback Error:', err);
  process.exit(1);
});
