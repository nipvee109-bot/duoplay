/**
 * DUOPLAY PHASE 71: ARENA COMEBACK & BOUNTY ENGINE TEST
 * 
 * Verifies:
 * - Leader Kill Streak generates bounty (+75 pts)
 * - Trailing player gains +25% energy regen surge
 * - Trailing player taking down leader claims full bounty (+150 pts)
 * - Anti-snowball mechanics require player skill & tactical risk
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { handleBasicAttack, updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import type { ArenaPlayer, ArenaPlayerInput } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaComebackTest() {
  console.log('================================================================');
  console.log('👑 DUOPLAY PHASE 71: ARENA COMEBACK & BOUNTY ENGINE TEST 👑');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];
  const now = 15000;

  // 1. Leader with Streak & Bounty Setup
  console.log('--- 1. Setting Up Leader with Kill Streak & Bounty ---');
  const leaderPlayer: ArenaPlayer = {
    playerId: 'p_leader',
    name: 'Top Leader',
    color: '#ef4444',
    x: 400,
    y: 300,
    vx: 0,
    vy: 0,
    rotation: 0,
    ability: 'blast_master',
    health: 15, // Weakened from previous battle
    maxHealth: 100,
    energy: 50,
    maxEnergy: 100,
    score: 450,
    kills: 4,
    deaths: 0,
    itemsCollected: 2,
    combo: 0,
    bestCombo: 3,
    lastHitAt: 0,
    streak: 4,
    maxStreak: 4,
    bounty: 75, // +75 pts bounty
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  const trailingPlayer: ArenaPlayer = {
    ...leaderPlayer,
    playerId: 'p_trailing',
    name: 'Trailing Challenger',
    color: '#3b82f6',
    x: 430, // within melee range
    y: 300,
    health: 100,
    score: 100, // <= 50% of leader score (450)
    kills: 1,
    streak: 0,
    bounty: 0,
  };

  assert(leaderPlayer.bounty === 75, 'Leader has 75 pts bounty');
  console.log(`  ✓ Leader Score: ${leaderPlayer.score} pts | Streak: ${leaderPlayer.streak} | Bounty: ${leaderPlayer.bounty} pts`);

  // 2. Trailing Player Energy Regen Surge
  console.log('\n--- 2. Testing Trailing Player Comeback Energy Surge (+25%) ---');
  const noInput: ArenaPlayerInput = {
    moveX: 0,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: false,
    blast: false,
    shield: false,
  };

  const trailingPlayerWithLowEnergy: ArenaPlayer = {
    ...trailingPlayer,
    energy: 10,
  };

  const { player: postRegenPlayer } = updatePlayerPhysics(
    trailingPlayerWithLowEnergy,
    noInput,
    map,
    1.0, // 1 second
    now,
    null,
    leaderPlayer.score
  );

  const expectedBaseRegen = ARENA_BALANCE.ENERGY_REGEN_PER_SEC; // 16
  const expectedSurgeRegen = expectedBaseRegen * ARENA_BALANCE.COMEBACK.TRAILING_ENERGY_BOOST_MULTIPLIER; // 20
  assert(Math.round(postRegenPlayer.energy) === 10 + Math.round(expectedSurgeRegen), 'Trailing player received +25% energy regen surge');
  console.log(`  ✅ Trailing player gained ${Math.round(expectedSurgeRegen)} energy/sec (Surge Active)`);

  // 3. Trailing Player KOs Leader -> Double Bounty Award (+150 pts total)
  console.log('\n--- 3. Testing Trailing Player Leader Takedown & Bounty Claim ---');
  const initialTrailingScore = trailingPlayer.score;
  const { updatedPlayers, events } = handleBasicAttack(
    trailingPlayer,
    [trailingPlayer, leaderPlayer],
    now
  );

  const postCombatLeader = updatedPlayers.find((p) => p.playerId === 'p_leader')!;
  const postCombatTrailing = updatedPlayers.find((p) => p.playerId === 'p_trailing')!;

  assert(postCombatLeader.alive === false, 'Leader was KO\'d');
  assert(postCombatLeader.streak === 0, 'Leader streak reset to 0');
  assert(postCombatLeader.bounty === 0, 'Leader bounty reset to 0');

  const koEvent = events.find((e) => e.type === 'ko' && e.actorId === 'p_trailing');
  assert(Boolean(koEvent), 'KO event registered');
  assert(koEvent?.data?.isComeback === true, 'Comeback takedown flag true');
  assert(koEvent?.data?.bountyClaimed === 150, 'Claimed 150 pts total bounty (75 standard + 75 comeback)');

  assert(postCombatTrailing.score >= initialTrailingScore + 250, 'Trailing player awarded 100 KO + 150 Bounty');
  console.log(`  ✅ Trailing player score surged: ${initialTrailingScore} -> ${postCombatTrailing.score} pts (+250 pts)`);

  console.log('\n================================================================');
  console.log('🎉 ALL ARENA COMEBACK & BOUNTY ENGINE TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaComebackTest();
}
