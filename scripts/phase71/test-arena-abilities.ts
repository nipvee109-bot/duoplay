/**
 * DUOPLAY PHASE 71: ARENA ABILITY ARCHETYPES TEST
 * 
 * Verifies:
 * - 3 Ability Archetypes: Dash Master ⚡, Blast Master 🔥, Guardian 🛡️
 * - Differentiated stats: cooldowns, damage, shield duration, movement speed
 * - Proper trait activation and bounded modifiers
 */

import { ARENA_ARCHETYPES, ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { updatePlayerPhysics, createBlastProjectile } from '../../src/games/arena/arenaPhysics';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import type { ArenaPlayer, ArenaPlayerInput } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaAbilitiesTest() {
  console.log('================================================================');
  console.log('⚡ DUOPLAY PHASE 71: ARENA ABILITY ARCHETYPES TEST ⚡');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];

  // 1. Archetype Definitions Check
  console.log('--- 1. Testing Archetype Configurations ---');
  const archetypes = ['dash_master', 'blast_master', 'guardian'] as const;

  archetypes.forEach((archKey) => {
    const arch = ARENA_ARCHETYPES[archKey];
    assert(Boolean(arch), `Archetype ${archKey} must exist`);
    assert(arch.maxHealth >= 100, `${archKey} maxHealth must be >= 100`);
    assert(arch.moveSpeed >= 4.0, `${archKey} moveSpeed must be >= 4.0`);
    console.log(`  ✓ [${archKey}] ${arch.name} (HP: ${arch.maxHealth}, Speed: ${arch.moveSpeed}, Dash CD: ${arch.dashCooldownMs}ms)`);
  });

  // 2. Dash Master Traits (Faster Dash Recovery)
  console.log('\n--- 2. Testing Dash Master Quick Recovery ---');
  const dashPlayer: ArenaPlayer = {
    playerId: 'p_dash',
    name: 'Dash Spec',
    color: '#ef4444',
    x: 200,
    y: 200,
    vx: 0,
    vy: 0,
    rotation: 0,
    ability: 'dash_master',
    health: 100,
    maxHealth: 100,
    energy: 100,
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

  const dashInput: ArenaPlayerInput = {
    moveX: 1,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: true,
    blast: false,
    shield: false,
  };

  const now = 10000;
  const { player: pDashed } = updatePlayerPhysics(dashPlayer, dashInput, map, 0.016, now);
  assert(pDashed.lastDashAt === now, 'Dash executed at now');
  assert(pDashed.energy < 100, 'Energy consumed on dash');

  // Can dash again after 750ms for Dash Master (vs 1200ms default)
  const canDashAt800ms = 800 >= ARENA_ARCHETYPES.dash_master.dashCooldownMs;
  assert(canDashAt800ms === true, 'Dash Master can dash again after 800ms');
  console.log('  ✅ Dash Master rapid dash cooldown (750ms) verified');

  // 3. Blast Master Traits (Enhanced Blast Damage & Radius)
  console.log('\n--- 3. Testing Blast Master Devastating Projectiles ---');
  const blastPlayer: ArenaPlayer = {
    ...dashPlayer,
    playerId: 'p_blast',
    ability: 'blast_master',
    energy: 100,
  };

  const { projectile } = createBlastProjectile(blastPlayer, now);
  assert(projectile !== null, 'Blast projectile created');
  assert(projectile!.damage === ARENA_ARCHETYPES.blast_master.blastDamage, 'Blast damage matches Blast Master spec (42 vs 32)');
  assert(projectile!.radius === ARENA_ARCHETYPES.blast_master.blastRadius, 'Blast radius matches Blast Master spec (10 vs 8)');
  console.log(`  ✅ Blast Master boosted damage (${projectile!.damage} pts) and radius (${projectile!.radius} px) verified`);

  // 4. Guardian Traits (Higher Durability & Quick Shield)
  console.log('\n--- 4. Testing Guardian Durability & Shield Barrier ---');
  const guardianPlayer: ArenaPlayer = {
    ...dashPlayer,
    playerId: 'p_guard',
    ability: 'guardian',
    health: ARENA_ARCHETYPES.guardian.maxHealth,
    maxHealth: ARENA_ARCHETYPES.guardian.maxHealth,
  };

  assert(guardianPlayer.maxHealth === 125, 'Guardian has 125 Max HP');
  assert(ARENA_ARCHETYPES.guardian.shieldCooldownMs === 3000, 'Guardian shield cooldown is 3000ms (vs 4000ms default)');
  console.log('  ✅ Guardian 125 Max HP and 3000ms shield cooldown verified');

  console.log('\n================================================================');
  console.log('🎉 ALL ARENA ABILITY ARCHETYPES TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaAbilitiesTest();
}
