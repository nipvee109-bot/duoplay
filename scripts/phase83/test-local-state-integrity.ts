/**
 * DUOPLAY PHASE 83 — TEST SUITE 2: LOCAL STATE INTEGRITY
 * Tests [C], [D], [E], [I]:
 * - Physics produces non-zero velocity.
 * - Local player position advances.
 * - Local player is not overwritten by stale "others".
 * - Charging / attacking states do not accidentally freeze movement.
 */

import fs from 'fs';
import path from 'path';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import type { Arena3DPlayer } from '../../src/games/arena3d/arena3dTypes';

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
console.log('🥊 DUOPLAY PHASE 83: [2/5] LOCAL STATE INTEGRITY AUDIT 🥊');
console.log('================================================================\n');

const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(
  miniArenaCode.includes('if (p.playerId !== playerId)'),
  '[E] 3D Mini Arena: State commit strictly prevents updatedOthers from overwriting local player'
);

const map = ARENA3D_MAPS[0];
const basePlayer: Arena3DPlayer = {
  playerId: 'p_alpha',
  name: 'Alpha',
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

// 1. Normal Movement Test
const physNormal = updateArena3DPlayerPhysics(
  basePlayer,
  { moveX: 0.6, moveZ: -0.8, pushHolding: false, pushTap: false, pushReleased: false, dash: false },
  [basePlayer],
  map,
  'dash-arena',
  0.016,
  1000
);

assert(
  physNormal.player.velocity.x > 0 && physNormal.player.velocity.z < 0,
  '[C] 3D Mini Arena: Joystick input produces non-zero velocity vector'
);

assert(
  physNormal.player.position.x > -5.5,
  '[D] 3D Mini Arena: Local player position advances along velocity vector'
);

// 2. Charging Movement Preservation Test
const physCharging = updateArena3DPlayerPhysics(
  basePlayer,
  { moveX: 0.5, moveZ: -0.5, pushHolding: true, pushTap: false, pushReleased: false, dash: false },
  [basePlayer],
  map,
  'dash-arena',
  0.016,
  1000
);

assert(
  physCharging.player.isCharging === true,
  '[I] 3D Mini Arena: Push holding transitions player to charging state'
);

assert(
  physCharging.player.velocity.x > 0 && physCharging.player.velocity.z < 0,
  '[I] 3D Mini Arena: Charging state maintains tactical movement velocity (not frozen)'
);

// 3. Multi-Player Simulation Overwrite Guard Test
const pBeta: Arena3DPlayer = { ...basePlayer, playerId: 'p_beta', position: { x: 5.0, y: 0, z: 0 } };
const simPlayers: Record<string, Arena3DPlayer> = {
  p_alpha: { ...basePlayer },
  p_beta: { ...pBeta },
};

const simResult = updateArena3DPlayerPhysics(
  simPlayers['p_alpha'],
  { moveX: 1.0, moveZ: 0, pushHolding: false, pushTap: false, pushReleased: false, dash: false },
  Object.values(simPlayers),
  map,
  'dash-arena',
  0.016,
  1000
);

// Commit local state
simPlayers['p_alpha'] = simResult.player;

// Commit others with guard
simResult.otherPlayers.forEach((p) => {
  if (p.playerId !== 'p_alpha') {
    simPlayers[p.playerId] = p;
  }
});

assert(
  simPlayers['p_alpha'].position.x > -5.5,
  '[E] 3D Mini Arena: Local player position survives full multi-player physics tick'
);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Local State Integrity Audit.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL LOCAL STATE INTEGRITY TESTS PASSED!\n');
}
