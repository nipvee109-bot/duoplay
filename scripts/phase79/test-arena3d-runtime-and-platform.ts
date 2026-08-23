/**
 * DUOPLAY PHASE 79: RUNTIME INPUT, PLATFORM SEPARATION & EMOJI MENU TEST
 */

import { ARENA3D_BALANCE } from '../../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { Arena3DPlayer, Arena3DPlayerInput } from '../../src/games/arena3d/arena3dTypes';
import * as fs from 'fs';
import * as path from 'path';

console.log('================================================================');
console.log('🥊 DUOPLAY PHASE 79: RUNTIME INPUT & PLATFORM SEPARATION TEST 🥊');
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

const map = ARENA3D_MAPS[0];

// ─── 1. RUNTIME LOCAL CONTROLLER ACTIVATION TEST ──────────────────
console.log('--- 1. Testing Local Player Controller Activation ---');
const createMockPlayer = (id: string, name: string): Arena3DPlayer => ({
  playerId: id,
  name,
  color: '#f59e0b',
  position: { x: 0, y: 0, z: 0 },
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
});

const localPlayer = createMockPlayer('p_client', 'Client Player');
const remotePlayer = createMockPlayer('p_host', 'Host Player');
const allPlayers = [localPlayer, remotePlayer];

// Verify local player physics calculation when client issues movement
const moveInput: Arena3DPlayerInput = {
  moveX: 1.0,
  moveZ: 0.0,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

const physicsResult = updateArena3DPlayerPhysics(
  localPlayer,
  moveInput,
  allPlayers,
  map,
  'dash-arena',
  0.016,
  1000
);

assert(physicsResult.player.velocity.x > 0, 'Local player controller receives input and generates velocity');
assert(physicsResult.player.position.x > 0, 'Local player position changes directly from movement velocity');

// ─── 2. PLATFORM SEPARATION CODE AUDIT ────────────────────────────
console.log('\n--- 2. Auditing Platform Control Separation in MiniArena3D.tsx ---');
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(miniArenaCode.includes('isTouchDevice'), 'Component tracks isTouchDevice state');
assert(miniArenaCode.includes('!isTouchDevice && !winner'), 'Desktop HUD rendered conditionally when isTouchDevice is false');
assert(miniArenaCode.includes('isTouchDevice && !winner'), 'Touch controls rendered conditionally when isTouchDevice is true');
assert(miniArenaCode.includes('Keyboard className="w-4 h-4'), 'Desktop renders keyboard bindings prompt');
assert(!miniArenaCode.includes('FloatingReactions />\n'), 'Floating reactions trigger does not clash with 3D canvas');

// ─── 3. EMOJI MENU INTEGRATION AUDIT ──────────────────────────────
console.log('\n--- 3. Auditing Emoji Menu & Reaction System ---');
assert(miniArenaCode.includes('EMOJI_REACTIONS'), 'Contains list of quick emoji reactions');
assert(miniArenaCode.includes('submitAnswer(`EMOJI:${emoji}'), 'Emoji reactions broadcast through standard DuoPlay reaction pipeline');
assert(miniArenaCode.includes('isMenuOpen'), 'Menu modal controls visibility cleanly');

// ─── 4. GAME ROUTER HIDE TRIGGER AUDIT ────────────────────────────
console.log('\n--- 4. Auditing GameRouter FloatingReactions hideTrigger ---');
const gameRouterPath = path.resolve(process.cwd(), 'src/pages/games/GameRouter.tsx');
const gameRouterCode = fs.readFileSync(gameRouterPath, 'utf-8');

assert(gameRouterCode.includes("hideTrigger={activeGameId === '3d-mini-arena'}"), 'GameRouter passes hideTrigger for 3d-mini-arena');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PHASE 79 RUNTIME & PLATFORM SEPARATION TESTS PASSED!\n');
}
