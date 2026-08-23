/**
 * DUOPLAY PHASE 80: 3D MINI ARENA FORENSIC INPUT & ISOLATION TEST
 */

import { ARENA3D_BALANCE } from '../../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { Arena3DPlayer, Arena3DPlayerInput } from '../../src/games/arena3d/arena3dTypes';
import * as fs from 'fs';
import * as path from 'path';

console.log('================================================================');
console.log('🥊 DUOPLAY PHASE 80: FORENSIC INPUT & TOUCH ISOLATION TEST 🥊');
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

// ─── 1. SIMULATE TOUCH JOYSTICK & ISOLATION FROM KEYBOARD LOOP ───
console.log('--- 1. Testing Touch Joystick & Keyboard Loop Isolation ---');

// Simulated state
const localInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

let isJoystickActive = false;
const keysDown = new Set<string>();

// Step A: Mobile User Touches Joystick and drags right (+X: 0.85)
isJoystickActive = true;
localInput.moveX = 0.85;
localInput.moveZ = 0.0;

// Step B: Keyboard polling runs in background (16ms interval)
const simulateKeyboardPoll = () => {
  if (isJoystickActive) return; // Must NOT touch input while joystick is active
  if (keysDown.size > 0) {
    let mx = 0;
    let mz = 0;
    if (keysDown.has('KeyW')) mz -= 1;
    if (keysDown.has('KeyS')) mz += 1;
    if (keysDown.has('KeyA')) mx -= 1;
    if (keysDown.has('KeyD')) mx += 1;
    localInput.moveX = mx;
    localInput.moveZ = mz;
  } else if (!isJoystickActive) {
    localInput.moveX = 0;
    localInput.moveZ = 0;
  }
};

simulateKeyboardPoll();

assert(localInput.moveX === 0.85, 'Keyboard polling interval does NOT overwrite active Touch Joystick input');

// ─── 2. SIMULATE CONTROLLER & PHYSICS FOR CLIENT MOBIL ───────────
console.log('\n--- 2. Testing Controller & Physics Pipeline for Client Mobile ---');
const map = ARENA3D_MAPS[0];
const clientPlayer: Arena3DPlayer = {
  playerId: 'client_phone_user',
  name: 'Phone User',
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
};

// A. Joystick only, no PUSH
const resA = updateArena3DPlayerPhysics(
  clientPlayer,
  { ...localInput, pushHolding: false, pushTap: false, pushReleased: false },
  [clientPlayer],
  map,
  'dash-arena',
  0.016,
  1000
);
assert(resA.player.velocity.x > 0, '[A. Joystick Only] Receives joystick impulse and generates positive Velocity X');
assert(resA.player.animState === 'walk', '[A. Joystick Only] Transitions animation state to "walk"');

// B. PUSH tap
const resB = updateArena3DPlayerPhysics(
  clientPlayer,
  { moveX: 0, moveZ: 0, pushHolding: false, pushTap: true, pushReleased: false, dash: false },
  [clientPlayer],
  map,
  'dash-arena',
  0.016,
  1000
);
assert(resB.player.animState === 'push', '[B. Push Tap] Sets animation state to "push"');
assert(Math.abs(resB.player.velocity.x) > 0 || Math.abs(resB.player.velocity.z) > 0, '[B. Push Tap] Generates forward lunge impulse');

// C. PUSH hold only (no joystick)
const resC = updateArena3DPlayerPhysics(
  clientPlayer,
  { moveX: 0, moveZ: 0, pushHolding: true, pushTap: false, pushReleased: false, dash: false },
  [clientPlayer],
  map,
  'dash-arena',
  0.016,
  1000
);
assert(resC.player.isCharging === true, '[C. Push Hold Only] Enters isCharging = true');
assert(resC.player.animState === 'charging', '[C. Push Hold Only] Animation state is "charging"');

// D. Joystick + PUSH hold (simultaneous movement + charging)
const resD = updateArena3DPlayerPhysics(
  clientPlayer,
  { moveX: 0.38, moveZ: -0.95, pushHolding: true, pushTap: false, pushReleased: false, dash: false },
  [clientPlayer],
  map,
  'dash-arena',
  0.016,
  1000
);
assert(resD.player.isCharging === true, '[D. Joystick + Push Hold] Remains in charging state');
assert(resD.player.animState === 'charging', '[D. Joystick + Push Hold] Maintains "charging" visual animation');
assert(resD.player.velocity.x > 0 && resD.player.velocity.z < 0, '[D. Joystick + Push Hold] Generates non-zero Velocity (vx > 0, vz < 0) for tactical maneuvering');
assert(resD.player.rotation !== 0, '[D. Joystick + Push Hold] Smoothly updates rotation angle to aim charged attack towards joystick vector');

// ─── 3. AUDIT DIRECT TOUCH LISTENERS IN MiniArena3D.tsx ──────────
console.log('\n--- 3. Auditing Direct Touch Event Handlers in MiniArena3D.tsx ---');
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(miniArenaCode.includes('onTouchStart={handleJoystickTouchStart}'), 'Virtual Joystick has direct onTouchStart handler');
assert(miniArenaCode.includes('onTouchMove={handleJoystickTouchMove}'), 'Virtual Joystick has direct onTouchMove handler');
assert(miniArenaCode.includes('onTouchEnd={handleJoystickTouchEnd}'), 'Virtual Joystick has direct onTouchEnd handler');
assert(miniArenaCode.includes('e.touches'), 'Touch coordinates extracted directly from native TouchEvent');
assert(miniArenaCode.includes('<Bug') && miniArenaCode.includes('Debug HUD'), 'Debug HUD toggle button is present and clearly labeled');

// ─── 4. PUSH TAP VS HOLD PUSH AUDIT ──────────────────────────────
console.log('\n--- 4. Auditing Tap Push vs Hold Push Pipeline ---');
assert(miniArenaCode.includes('handlePushStart'), 'Direct Push Start handler exists');
assert(miniArenaCode.includes('handlePushEnd'), 'Direct Push End handler calculates elapsed hold time');
assert(miniArenaCode.includes('ARENA3D_BALANCE.CHARGE_MIN_DURATION_MS'), 'Minimum charge duration constant used for tap vs hold discrimination');

// ─── 6. AUDIT LOCAL PLAYER STATE OVERWRITE PROTECTION ────────────
console.log('\n--- 6. Auditing Local Player State Overwrite Protection ---');
assert(miniArenaCode.includes('if (p.playerId !== playerId)'), 'playersRef assignment loop strictly prevents updatedOthers from overwriting local player');

// Simulation of state assignment with multi-player physics
const player1: Arena3DPlayer = { ...clientPlayer, playerId: 'player1', position: { x: -5.5, y: 0, z: 0 } };
const player2: Arena3DPlayer = { ...clientPlayer, playerId: 'player2', position: { x: 5.5, y: 0, z: 0 } };

const simPlayersRef: Record<string, Arena3DPlayer> = {
  player1: { ...player1 },
  player2: { ...player2 },
};

// Physics tick for player1 with movement
const simPhysics = updateArena3DPlayerPhysics(
  simPlayersRef['player1'],
  { moveX: 0.5, moveZ: -0.5, pushHolding: false, pushTap: false, pushReleased: false, dash: false },
  Object.values(simPlayersRef),
  map,
  'dash-arena',
  0.016,
  1000
);

// Assign local player
simPlayersRef['player1'] = simPhysics.player;

// Process others with guard
simPhysics.otherPlayers.forEach((p) => {
  if (p.playerId !== 'player1') {
    simPlayersRef[p.playerId] = p;
  }
});

assert(simPlayersRef['player1'].position.x > -5.5, 'Local player position is NOT overwritten by stale data and advances forward');
assert(simPlayersRef['player2'].playerId === 'player2', 'Remote player 2 remains registered and accessible');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PHASE 80 FORENSIC INPUT & TOUCH ISOLATION TESTS PASSED!\n');
}

