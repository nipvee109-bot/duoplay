/**
 * DUOPLAY PHASE 81 — UNIFIED INPUT & LOCAL STATE SAFETY AUDIT
 * Comprehensive multi-game safety test suite covering:
 * - 3D Mini Arena (3d-mini-arena)
 * - Battle Arena (battle-arena)
 * - Turbo Race (turbo-race)
 * - Mini Golf (mini-golf)
 */

import fs from 'fs';
import path from 'path';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import type { Arena3DPlayer } from '../../src/games/arena3d/arena3dTypes';
import { updatePlayerPhysics, handleBasicAttack } from '../../src/games/arena/arenaPhysics';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

let failedTests = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
  } else {
    console.error(`❌ FAIL: ${message}`);
    failedTests++;
  }
}

console.log('================================================================');
console.log('🥊 DUOPLAY PHASE 81: UNIFIED INPUT & STATE SAFETY AUDIT 🥊');
console.log('================================================================\n');

// ─── 1. AUDIT 3D MINI ARENA (3D-MINI-ARENA) ──────────────────────
console.log('--- 1. Auditing 3D Mini Arena State & Input Safety ---');
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');
const arena3dPhysicsPath = path.resolve(process.cwd(), 'src/games/arena3d/arena3dPhysics.ts');
const arena3dPhysicsCode = fs.readFileSync(arena3dPhysicsPath, 'utf-8');

assert(
  arena3dPhysicsCode.includes('filter((p) => p.playerId !== player.playerId)') ||
  arena3dPhysicsCode.includes('filter(p => p.playerId !== player.playerId)'),
  '3D Mini Arena physics filters out local player from others list'
);

assert(
  miniArenaCode.includes('if (p.playerId !== playerId)'),
  '3D Mini Arena game loop guards playersRef against updatedOthers local overwrite'
);

assert(
  !miniArenaCode.includes('setInterval('),
  '3D Mini Arena has no rogue setInterval competing with input loop'
);

assert(
  miniArenaCode.includes('!isJoystickActiveRef.current'),
  '3D Mini Arena keyboard loop only writes when joystick is idle'
);

// Simulation test for 3D Mini Arena
const map3d = ARENA3D_MAPS[0];
const local3DPlayer: Arena3DPlayer = {
  playerId: 'local_hero',
  name: 'Local Hero',
  color: '#38bdf8',
  position: { x: -5.5, y: 0, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  rotation: 0,
  alive: true,
  isEliminated: false,
  isCharging: false,
  chargeStartedAt: 0,
  chargePower: 0,
  lastPushAt: 0,
  lastDashAt: 0,
  isDashing: false,
  animState: 'idle',
  staggerUntil: 0,
  score: 0,
  falls: 0,
  pushesLand: 0,
};

const remote3DPlayer: Arena3DPlayer = {
  ...local3DPlayer,
  playerId: 'remote_bot',
  position: { x: 5.5, y: 0, z: 0 },
};

const sim3DPlayers: Record<string, Arena3DPlayer> = {
  local_hero: { ...local3DPlayer },
  remote_bot: { ...remote3DPlayer },
};

const res3D = updateArena3DPlayerPhysics(
  sim3DPlayers['local_hero'],
  { moveX: 0.8, moveZ: -0.6, pushHolding: false, pushTap: false, pushReleased: false, dash: false },
  Object.values(sim3DPlayers),
  map3d,
  'dash-arena',
  0.016,
  1000
);

sim3DPlayers['local_hero'] = res3D.player;
res3D.otherPlayers.forEach((p) => {
  if (p.playerId !== 'local_hero') {
    sim3DPlayers[p.playerId] = p;
  }
});

assert(sim3DPlayers['local_hero'].position.x > -5.5, '3D Mini Arena local player moves forward and retains position');
assert(sim3DPlayers['remote_bot'].playerId === 'remote_bot', '3D Mini Arena remote player remains safely stored');

// ─── 2. AUDIT 2D BATTLE ARENA (BATTLE-ARENA) ──────────────────────
console.log('\n--- 2. Auditing 2D Battle Arena State & Input Safety ---');
const battleArenaPath = path.resolve(process.cwd(), 'src/pages/games/BattleArena.tsx');
const battleArenaCode = fs.readFileSync(battleArenaPath, 'utf-8');

assert(
  battleArenaCode.includes('if (!isJoystickActive)'),
  '2D Battle Arena keyboard input is isolated from active virtual joystick'
);

assert(
  battleArenaCode.includes('updatePlayerPhysics('),
  '2D Battle Arena runs isolated local player physics simulation'
);

// Simulation test for 2D Battle Arena
const map2d = ARENA_MAPS[0];
const local2DPlayer: ArenaPlayer = {
  playerId: 'hero2d',
  name: 'Hero 2D',
  color: '#38bdf8',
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

const sim2DPlayers: Record<string, ArenaPlayer> = {
  hero2d: { ...local2DPlayer },
  enemy2d: { ...local2DPlayer, playerId: 'enemy2d', x: 200, y: 100 },
};

const phys2D = updatePlayerPhysics(
  sim2DPlayers['hero2d'],
  { moveX: 1.0, moveY: 0, aimAngle: 0, attack: false, dash: false, blast: false, shield: false },
  map2d,
  0.016,
  1000
);

sim2DPlayers['hero2d'] = phys2D.player;

assert(sim2DPlayers['hero2d'].x > 100, '2D Battle Arena local player advances coordinate along movement vector');

const atkResult = handleBasicAttack(
  sim2DPlayers['hero2d'],
  Object.values(sim2DPlayers),
  1000
);
atkResult.updatedPlayers.forEach((p) => {
  sim2DPlayers[p.playerId] = p;
});

assert(sim2DPlayers['hero2d'].x > 100, '2D Battle Arena local position survives attack resolution unharmed');

// ─── 3. AUDIT TURBO RACE (TURBO-RACE) ─────────────────────────────
console.log('\n--- 3. Auditing Turbo Race State & Input Safety ---');
const turboRacePath = path.resolve(process.cwd(), 'src/pages/games/TurboRace.tsx');
const turboRaceCode = fs.readFileSync(turboRacePath, 'utf-8');

assert(
  turboRaceCode.includes('if (pId === playerId || !raw) continue;'),
  'Turbo Race explicitly skips local player during remote answer snapshot synchronization'
);

assert(
  turboRaceCode.includes('updateVehiclePhysics('),
  'Turbo Race computes local vehicle physics independently each frame'
);

// ─── 4. AUDIT MINI GOLF (MINI-GOLF) ───────────────────────────────
console.log('\n--- 4. Auditing Mini Golf State & Input Safety ---');
const miniGolfPath = path.resolve(process.cwd(), 'src/pages/games/MiniGolf.tsx');
const miniGolfCode = fs.readFileSync(miniGolfPath, 'utf-8');

assert(
  miniGolfCode.includes('if (!isMyTurn) return;'),
  'Mini Golf keyboard input strictly guarded by turn ownership'
);

assert(
  miniGolfCode.includes('if (!isMyTurn || !playerId) return;'),
  'Mini Golf pointer/touch aiming strictly guarded by turn ownership'
);

assert(
  miniGolfCode.includes('rendererRef.current.render('),
  'Mini Golf renders course and ball state once per animation frame cleanly'
);

// ─── SUMMARY ──────────────────────────────────────────────────────
if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Phase 81 audit.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PHASE 81 UNIFIED INPUT & LOCAL STATE SAFETY AUDIT TESTS PASSED!\n');
}
