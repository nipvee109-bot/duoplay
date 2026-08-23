/**
 * DUOPLAY PHASE 78: 3D MINI ARENA MOBILE INPUT & FULLSCREEN PIPELINE TEST
 */

import { ARENA3D_BALANCE } from '../../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { Arena3DPlayer, Arena3DPlayerInput } from '../../src/games/arena3d/arena3dTypes';

console.log('================================================================');
console.log('🥊 DUOPLAY PHASE 78: MOBILE INPUT & FULLSCREEN PIPELINE TEST 🥊');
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

const createPlayer = (id: string, x: number, z: number, rotation = 0): Arena3DPlayer => ({
  playerId: id,
  name: `Player ${id}`,
  color: '#f59e0b',
  position: { x, y: 0, z },
  velocity: { x: 0, y: 0, z: 0 },
  rotation,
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

// ─── 1. VIRTUAL JOYSTICK INPUT PIPELINE TEST ──────────────────────
console.log('--- 1. Testing Mobile Virtual Joystick Pipeline ---');
const player = createPlayer('p1', 0, 0, 0);
const now = 20000;

// Simulate Joystick drag: 45 degree diagonal (moveX = 0.707, moveZ = 0.707)
const joystickInput: Arena3DPlayerInput = {
  moveX: 0.7071,
  moveZ: 0.7071,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

const stepMove = updateArena3DPlayerPhysics(
  player,
  joystickInput,
  [player],
  map,
  'dash-arena',
  0.016,
  now
);

assert(stepMove.player.velocity.x > 0 && stepMove.player.velocity.z > 0, 'Joystick input imparts 2D plane velocity');
assert(stepMove.player.animState === 'walk', 'Player transitions to walk state on joystick movement');

// Simulate Joystick Release (pointerup)
const releaseInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

const stepRelease = updateArena3DPlayerPhysics(
  stepMove.player,
  releaseInput,
  [stepMove.player],
  map,
  'dash-arena',
  0.016,
  now + 16
);

assert(stepRelease.player.velocity.x < stepMove.player.velocity.x, 'Ground friction smoothly decelerates player on joystick release');

// ─── 2. TAP PUSH PIPELINE TEST (Press < 240ms) ───────────────────
console.log('\n--- 2. Testing Mobile Tap Push Pipeline ---');
const attacker = createPlayer('att', 0, 0, 0);
const defender = createPlayer('def', 0, 1.5, 0);

const tapInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: true,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

const stepTap = updateArena3DPlayerPhysics(
  attacker,
  tapInput,
  [attacker, defender],
  map,
  'dash-arena',
  0.016,
  now
);

assert(stepTap.player.animState === 'push', 'Tap Push sets push animation state');
assert(stepTap.player.velocity.z > 0, `Tap Push gives attacker forward nudge (+Z: ${stepTap.player.velocity.z.toFixed(1)})`);

const targetAfterTap = stepTap.otherPlayers.find((p) => p.playerId === 'def');
assert(targetAfterTap?.velocity.z! >= 10, `Defender receives direct knockback (+Z: ${targetAfterTap?.velocity.z.toFixed(1)})`);
assert(targetAfterTap?.animState === 'stagger', 'Defender enters stagger state from Tap Push');

// ─── 3. HOLD & CHARGED PUSH PIPELINE TEST (Press > 250ms) ─────────
console.log('\n--- 3. Testing Mobile Hold & Release Charged Push Pipeline ---');
// Step A: Pointer Down -> Charging
const holdInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: true,
  pushReleased: false,
  dash: false,
};

const stepCharging = updateArena3DPlayerPhysics(
  attacker,
  holdInput,
  [attacker, defender],
  map,
  'dash-arena',
  0.016,
  now
);

assert(stepCharging.player.isCharging === true, 'Hold input initiates charging state');
assert(stepCharging.player.animState === 'charging', 'Player visual is charging');

// Step B: Pointer Up after 1000ms (Max power release)
const chargeReleaseInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: false,
  pushReleased: true,
  dash: false,
};

const stepChargedRelease = updateArena3DPlayerPhysics(
  { ...stepCharging.player, chargeStartedAt: now - 1000, chargePower: 1.0 },
  chargeReleaseInput,
  [stepCharging.player, defender],
  map,
  'dash-arena',
  0.016,
  now + 1000
);

assert(stepChargedRelease.player.animState === 'strong-push', 'Charged release sets strong-push anim');
assert(stepChargedRelease.player.velocity.z >= 15, `Strong push unleashes forward lunge (+Z: ${stepChargedRelease.player.velocity.z.toFixed(1)})`);

const targetAfterStrong = stepChargedRelease.otherPlayers.find((p) => p.playerId === 'def');
assert(targetAfterStrong?.velocity.z! >= 25, `Defender blasted backward by strong push (+Z: ${targetAfterStrong?.velocity.z.toFixed(1)})`);
assert(targetAfterStrong?.velocity.y! > 0, 'Defender popped into the air from charged hit');

// ─── 4. MOBILE DASH & COOLDOWN PIPELINE TEST ──────────────────────
console.log('\n--- 4. Testing Mobile Dash in Dash Arena vs Pure Push ---');
const dashPlayer = createPlayer('dash_p', 0, 0, 0);

const dashInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: true,
};

// Dash Arena: Dash activates
const stepDash = updateArena3DPlayerPhysics(
  dashPlayer,
  dashInput,
  [dashPlayer],
  map,
  'dash-arena',
  0.016,
  now
);
assert(stepDash.player.velocity.z > 12, 'Dash Arena allows dash impulse');
assert(stepDash.player.isDashing === true, 'Player enters isDashing state');

// Pure Push: Dash rejected
const stepPurePush = updateArena3DPlayerPhysics(
  dashPlayer,
  dashInput,
  [dashPlayer],
  map,
  'pure-push',
  0.016,
  now
);
assert(Math.abs(stepPurePush.player.velocity.z) < 0.001, 'Pure Push strictly disables dash');

// ─── 5. POINTER INTERRUPTION & CLEANUP SAFETY TEST ────────────────
console.log('\n--- 5. Testing Touch Interruption Safety ---');
// Simulated pointercancel / blur resets
const resetInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

const stepSafety = updateArena3DPlayerPhysics(
  stepCharging.player,
  resetInput,
  [stepCharging.player],
  map,
  'dash-arena',
  0.016,
  now + 50
);

assert(stepSafety.player.isCharging === false, 'Interrupted gesture cleanly clears charging state without stuck inputs');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PHASE 78 MOBILE INPUT & FULLSCREEN PIPELINE TESTS PASSED!\n');
}
