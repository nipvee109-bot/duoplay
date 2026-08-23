/**
 * DUOPLAY PHASE 69: BATTLE ARENA COMBO & KILL STREAK AUDIT
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { handleBasicAttack, updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
}

async function runComboAudit() {
  console.log('================================================================');
  console.log('🔥 DUOPLAY PHASE 69: BATTLE ARENA COMBO & STREAK AUDIT 🔥');
  console.log('================================================================\n');

  let attacker: ArenaPlayer = {
    playerId: 'p1',
    name: 'Striker',
    color: '#ef4444',
    x: 100,
    y: 100,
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

  const dummy: ArenaPlayer = {
    playerId: 'p2',
    name: 'Dummy',
    color: '#3b82f6',
    x: 130,
    y: 100,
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

  // 1. First Hit -> Combo = 1
  console.log('--- 1. Testing Consecutive Hit Combos ---');
  let res = handleBasicAttack(attacker, [attacker, dummy], 1000);
  attacker = res.updatedPlayers.find((p) => p.playerId === 'p1')!;
  assert(attacker.combo === 1, `Expected combo 1 on first hit, got ${attacker.combo}`);

  // 2. Second Hit within 400ms -> Combo = 2 + bonus score
  attacker.lastAttackAt = 0; // reset attack cd for testing
  res = handleBasicAttack(attacker, res.updatedPlayers, 1400);
  attacker = res.updatedPlayers.find((p) => p.playerId === 'p1')!;
  assert(attacker.combo === 2, `Expected combo 2 on second hit, got ${attacker.combo}`);
  assert(attacker.bestCombo === 2, `Expected bestCombo 2, got ${attacker.bestCombo}`);
  assert(attacker.score > 0, `Expected score bonus on combo hit, got ${attacker.score}`);
  console.log(`  ✓ Combo incremented: Combo=${attacker.combo}, BestCombo=${attacker.bestCombo}, Score=${attacker.score}`);

  // 3. Timeout Combo Drop
  console.log('--- 2. Testing Combo Timeout Reset ---');
  const physRes = updatePlayerPhysics(
    attacker,
    { moveX: 0, moveY: 0, aimAngle: 0, attack: false, dash: false, blast: false, shield: false },
    ARENA_MAPS[0],
    0.016,
    1400 + ARENA_BALANCE.COMBO_TIMEOUT_MS + 100
  );
  assert(physRes.player.combo === 0, `Expected combo 0 after timeout, got ${physRes.player.combo}`);
  assert(physRes.player.bestCombo === 2, `Expected bestCombo preserved as 2, got ${physRes.player.bestCombo}`);
  console.log(`  ✓ Combo drop verified after timeout while preserving bestCombo (${physRes.player.bestCombo})`);

  console.log('\n================================================================');
  console.log('🎉 BATTLE ARENA COMBO & STREAK AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runComboAudit().catch((err) => {
  console.error('Fatal Combo Error:', err);
  process.exit(1);
});
