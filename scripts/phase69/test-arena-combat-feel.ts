/**
 * DUOPLAY PHASE 69: BATTLE ARENA COMBAT FEEL & KNOCKBACK AUDIT
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import {
  handleBasicAttack,
  createBlastProjectile,
  updateProjectiles,
} from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
}

async function runCombatFeelAudit() {
  console.log('================================================================');
  console.log('⚔️ DUOPLAY PHASE 69: BATTLE ARENA COMBAT FEEL AUDIT ⚔️');
  console.log('================================================================\n');

  const now = 10000;
  const attacker: ArenaPlayer = {
    playerId: 'p1',
    name: 'Attacker',
    color: '#ef4444',
    x: 100,
    y: 100,
    vx: 0,
    vy: 0,
    rotation: 0, // facing right (dx > 0)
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

  const target: ArenaPlayer = {
    playerId: 'p2',
    name: 'Target',
    color: '#3b82f6',
    x: 135,
    y: 100,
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

  // 1. Melee Knockback Verification
  console.log('--- 1. Testing Melee Directional Knockback ---');
  const { updatedPlayers, popups } = handleBasicAttack(attacker, [attacker, target], now);
  const updatedTarget = updatedPlayers.find((p) => p.playerId === 'p2');

  assert(Boolean(updatedTarget), 'Target player must exist');
  assert(updatedTarget!.vx >= ARENA_BALANCE.MELEE_KNOCKBACK - 0.1, `Melee knockback vx must be >= ${ARENA_BALANCE.MELEE_KNOCKBACK}, got ${updatedTarget!.vx}`);
  assert(popups.length > 0, 'Damage popup must be generated on melee hit');
  console.log(`  ✓ Melee Knockback Applied: vx=${updatedTarget!.vx.toFixed(2)}, popups=${popups.length}`);

  // 2. Blast Projectile Knockback Verification
  console.log('--- 2. Testing Blast Projectile Knockback ---');
  const { projectile, updatedAttacker } = createBlastProjectile(attacker, now);
  assert(Boolean(projectile), 'Blast projectile must be created');

  const { updatedPlayers: postBlastPlayers, popups: blastPopups } = updateProjectiles(
    [projectile!],
    [updatedAttacker, target],
    ARENA_MAPS[0],
    now + 50
  );

  const blastTarget = postBlastPlayers.find((p) => p.playerId === 'p2');
  assert(Boolean(blastTarget), 'Blast target player must exist');
  assert(blastTarget!.vx >= ARENA_BALANCE.BLAST_KNOCKBACK - 0.1, `Blast knockback vx must be >= ${ARENA_BALANCE.BLAST_KNOCKBACK}, got ${blastTarget!.vx}`);
  console.log(`  ✓ Blast Knockback Applied: vx=${blastTarget!.vx.toFixed(2)}, popups=${blastPopups.length}`);

  console.log('\n================================================================');
  console.log('🎉 BATTLE ARENA COMBAT FEEL AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runCombatFeelAudit().catch((err) => {
  console.error('Fatal Combat Feel Error:', err);
  process.exit(1);
});
