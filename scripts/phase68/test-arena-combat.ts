/**
 * DUOPLAY PHASE 68: BATTLE ARENA COMBAT, BLAST & SHIELD AUDIT
 */

import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import {
  handleBasicAttack,
  createBlastProjectile,
  updateProjectiles,
} from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCombatAudit() {
  console.log('================================================================');
  console.log('⚔️ DUOPLAY PHASE 68: BATTLE ARENA COMBAT AUDIT ⚔️');
  console.log('================================================================\n');

  const map = ARENA_MAPS[0];

  const p1: ArenaPlayer = {
    playerId: 'p1',
    name: 'Attacker_Alpha',
    color: '#ef4444',
    x: 400,
    y: 400,
    vx: 0,
    vy: 0,
    rotation: 0, // facing right
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 0,
    kills: 0,
    deaths: 0,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  const p2: ArenaPlayer = {
    playerId: 'p2',
    name: 'Target_Beta',
    color: '#3b82f6',
    x: 430, // 30px to the right of p1 (within melee range)
    y: 400,
    vx: 0,
    vy: 0,
    rotation: Math.PI,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 0,
    kills: 0,
    deaths: 0,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  // 1. Basic Attack Hit & Damage Test
  console.log('--- 1. Testing Basic Melee Attack ---');
  const now = 1000;
  const { updatedPlayers, events } = handleBasicAttack(p1, [p1, p2], now);
  const updatedP2 = updatedPlayers.find((p) => p.playerId === 'p2')!;

  assert(events.some((e) => e.type === 'hit'), 'Attack must register a hit event');
  assert(updatedP2.health === 100 - ARENA_BALANCE.BASIC_ATTACK_DAMAGE, `Target health must decrease by ${ARENA_BALANCE.BASIC_ATTACK_DAMAGE}`);
  console.log(`  ✓ Melee attack hit: Target HP ${updatedP2.health}/${updatedP2.maxHealth}`);

  // 2. Attack Cooldown Guard
  console.log('--- 2. Testing Attack Cooldown Enforcement ---');
  const rapidAtk = handleBasicAttack(updatedPlayers[0], updatedPlayers, now + 50);
  assert(rapidAtk.events.length === 0, 'Attack during cooldown must produce 0 events');
  console.log('  ✓ Rapid attack deduplication verified.');

  // 3. Energy Blast Projectile Test
  console.log('--- 3. Testing Energy Blast Projectile ---');
  const { projectile, updatedAttacker } = createBlastProjectile(p1, now + 2000);
  assert(Boolean(projectile), 'Blast projectile must be created');
  assert(updatedAttacker.energy === 100 - ARENA_BALANCE.BLAST_ENERGY_COST, 'Blast must consume energy');

  // Update projectile to hit p2
  const { updatedPlayers: postBlastPlayers, events: blastEvents } = updateProjectiles(
    [projectile!],
    [updatedAttacker, p2],
    map,
    now + 2000
  );
  const blastTarget = postBlastPlayers.find((p) => p.playerId === 'p2')!;
  assert(blastEvents.some((e) => e.type === 'hit'), 'Blast projectile must hit target');
  assert(blastTarget.health === 100 - ARENA_BALANCE.BLAST_DAMAGE, `Target HP must decrease by ${ARENA_BALANCE.BLAST_DAMAGE}`);
  console.log(`  ✓ Blast hit: Target HP ${blastTarget.health}/${blastTarget.maxHealth}`);

  // 4. Shield Damage Absorption Test
  console.log('--- 4. Testing Shield Damage Absorption ---');
  const shieldedP2: ArenaPlayer = {
    ...p2,
    health: 100,
    shieldActive: true,
  };
  const { updatedPlayers: postShieldAtk, events: shieldEvents } = handleBasicAttack(
    p1,
    [p1, shieldedP2],
    now + 5000
  );
  const shieldedTarget = postShieldAtk.find((p) => p.playerId === 'p2')!;
  assert(shieldedTarget.health === 100, 'Shield must absorb 100% of damage');
  assert(shieldedTarget.shieldActive === false, 'Shield must be consumed upon absorption');
  assert(shieldEvents.some((e) => e.data?.absorbed === true), 'Absorbed event recorded');
  console.log('  ✓ Shield successfully absorbed full melee damage.');

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA COMBAT AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runCombatAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
