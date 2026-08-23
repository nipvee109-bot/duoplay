/**
 * DUOPLAY PHASE 76: BATTLE ARENA TOUCH UX & COMBAT DEPTH REGRESSION TEST
 */

import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
import { handleBasicAttack, createBlastProjectile, updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import { ArenaPlayer } from '../../src/games/arena/arenaTypes';

console.log('================================================================');
console.log('⚔️ DUOPLAY PHASE 76: ARENA TOUCH UX & COMBAT DEPTH TEST ⚔️');
console.log('================================================================\n');

let failedTests = 0;

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${msg}`);
    failedTests++;
  } else {
    console.log(`✅ PASS: ${msg}`);
  }
}

// 1. Dash Single Impulse & Friction Recovery
const basePlayer: ArenaPlayer = {
  playerId: 'p1',
  name: 'Tester',
  x: 400,
  y: 300,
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
  alive: true,
  ability: 'dash-master',
  shieldActive: false,
  combo: 0,
  highestCombo: 0,
  streak: 0,
  highestStreak: 0,
  damageDealt: 0,
  color: '#f59e0b',
  lastDashAt: 0,
  lastAttackAt: 0,
  lastShieldAt: 0,
  lastHitAt: 0,
};

import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';

const now = 10000;
const { player: dashedPlayer } = updatePlayerPhysics(
  basePlayer,
  { moveX: 1, moveY: 0, attack: false, blast: false, dash: true, shield: false },
  ARENA_MAPS[0],
  0.016,
  now
);

assert(dashedPlayer.vx > 10, `Dash sets high impulse speed (vx: ${dashedPlayer.vx.toFixed(1)})`);
assert(dashedPlayer.invulnerableUntil! > now, 'Dash grants invulnerability buffer');

// Test next frame with dash released
const { player: frictionPlayer } = updatePlayerPhysics(
  dashedPlayer,
  { moveX: 0, moveY: 0, attack: false, blast: false, dash: false, shield: false },
  ARENA_MAPS[0],
  0.1,
  now + 100
);

assert(frictionPlayer.vx < dashedPlayer.vx, 'Player naturally decelerates after dash (no continuous drift)');

// 2. Shield Parry & Damage Absorption
const attacker: ArenaPlayer = {
  ...basePlayer,
  playerId: 'p_atk',
  x: 400,
  y: 300,
  rotation: 0, // facing right
};

const targetWithShield: ArenaPlayer = {
  ...basePlayer,
  playerId: 'p_def',
  x: 440,
  y: 300,
  health: 100,
  shieldActive: true,
};

const { updatedPlayers, events, popups } = handleBasicAttack(
  attacker,
  [attacker, targetWithShield],
  now + 500
);

const defenderResult = updatedPlayers.find((p) => p.playerId === 'p_def');
assert(defenderResult?.health === 100, 'Shield absorbed melee attack completely (0 damage dealt to health)');
assert(defenderResult?.shieldActive === false, 'Shield breaks upon absorbing attack');
assert(popups.some((pop) => pop.text.includes('BLOCKED')), 'Shield popups BLOCKED message correctly');

// 3. Blast Projectile Generation & Range
const { projectile, updatedAttacker } = createBlastProjectile(basePlayer, now + 1000);
assert(projectile !== null, 'Blast projectile successfully generated');
assert(projectile!.vx > 0, 'Blast fires with forward velocity in heading direction');
assert(updatedAttacker.energy < basePlayer.energy, 'Blast consumes energy from player');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL BATTLE ARENA TOUCH & COMBAT DEPTH TESTS PASSED!\n');
}
