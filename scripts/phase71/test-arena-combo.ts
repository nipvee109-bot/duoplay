/**
 * DUOPLAY PHASE 71: ARENA HIT COMBO & ENERGY RECOVERY TEST
 * 
 * Verifies:
 * - Multi-hit combo counter progression (x1 -> x2 -> x3...)
 * - Energy recovery reward per combo hit (+6 energy)
 * - Bonus score per combo tier
 * - Automatic combo drop after timeout (2500ms)
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { handleBasicAttack, updateProjectiles, updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import type { ArenaPlayer, ArenaProjectile } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaComboTest() {
  console.log('================================================================');
  console.log('🔥 DUOPLAY PHASE 71: ARENA HIT COMBO & ENERGY RECOVERY TEST 🔥');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];

  const attacker: ArenaPlayer = {
    playerId: 'p_attacker',
    name: 'Combo Master',
    color: '#ef4444',
    x: 400,
    y: 300,
    vx: 0,
    vy: 0,
    rotation: 0, // facing right
    ability: 'dash_master',
    health: 100,
    maxHealth: 100,
    energy: 50,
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

  const dummy: ArenaPlayer = {
    ...attacker,
    playerId: 'p_dummy',
    name: 'Target Dummy',
    x: 430, // within 50px melee range
    y: 300,
    energy: 100,
  };

  // 1. First Melee Hit -> Combo 1 & Energy Recovery
  console.log('--- 1. Testing First Hit Execution & Energy Recovery ---');
  let now = 1000;
  const { updatedPlayers: step1Players } = handleBasicAttack(attacker, [attacker, dummy], now);

  const modAttacker1 = step1Players.find((p) => p.playerId === 'p_attacker')!;
  assert(modAttacker1.combo === 1, 'Combo count is 1 after first hit');
  assert(modAttacker1.energy === 50 + ARENA_BALANCE.COMBO_ENERGY_RECOVERY, 'Attacker gained +6 energy on combo hit');
  assert(modAttacker1.lastHitAt === now, 'lastHitAt recorded');
  console.log(`  ✓ Hit 1: Combo x1 | Energy: ${modAttacker1.energy} (+6)`);

  // 2. Second Hit Within 2.5s -> Combo 2 & Score Multiplier
  console.log('\n--- 2. Testing Second Hit Within 2.5s (Combo x2 & Bonus Score) ---');
  now += 500; // 500ms later (well within 2500ms window)
  const { updatedPlayers: step2Players, popups: pop2 } = handleBasicAttack(
    modAttacker1,
    step1Players,
    now
  );

  const modAttacker2 = step2Players.find((p) => p.playerId === 'p_attacker')!;
  assert(modAttacker2.combo === 2, 'Combo count incremented to 2');
  assert(modAttacker2.bestCombo === 2, 'bestCombo updated to 2');
  assert(modAttacker2.score > modAttacker1.score, 'Score bonus awarded for combo x2');
  assert(modAttacker2.energy === 50 + ARENA_BALANCE.COMBO_ENERGY_RECOVERY * 2, 'Energy recovered again (+6)');
  assert(pop2.some((p) => p.text.includes('COMBO x2')), 'Combo x2 popup generated');
  console.log(`  ✓ Hit 2: Combo x2 | Score: ${modAttacker2.score} pts | Energy: ${modAttacker2.energy}`);

  // 3. Third Blast Hit -> Combo x3
  console.log('\n--- 3. Testing Projectile Blast Hit Continuing Combo ---');
  now += 400;
  const proj: ArenaProjectile = {
    id: 'proj_combo_test',
    ownerId: 'p_attacker',
    x: 425,
    y: 300,
    vx: 10,
    vy: 0,
    radius: 8,
    damage: 30,
    createdAt: now,
    expiresAt: now + 1500,
  };

  const { updatedPlayers: step3Players } = updateProjectiles([proj], step2Players, map, now);
  const modAttacker3 = step3Players.find((p) => p.playerId === 'p_attacker')!;
  assert(modAttacker3.combo === 3, 'Combo count incremented to 3 via projectile');
  assert(modAttacker3.bestCombo === 3, 'bestCombo updated to 3');
  console.log(`  ✓ Hit 3: Combo x3 | Best Combo: ${modAttacker3.bestCombo}`);

  // 4. Combo Drop After Timeout (2500ms)
  console.log('\n--- 4. Testing Combo Drop After 2.5s Inactivity ---');
  now += 2600; // timeout exceeded
  const { player: physPlayer } = updatePlayerPhysics(
    modAttacker3,
    { moveX: 0, moveY: 0, aimAngle: 0, attack: false, dash: false, blast: false, shield: false },
    map,
    0.016,
    now
  );

  assert(physPlayer.combo === 0, 'Combo drops to 0 after timeout');
  assert(physPlayer.bestCombo === 3, 'bestCombo preserved at 3');
  console.log(`  ✅ Combo safely dropped to 0 after timeout; bestCombo preserved at 3`);

  console.log('\n================================================================');
  console.log('🎉 ALL ARENA HIT COMBO & ENERGY RECOVERY TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaComboTest();
}
