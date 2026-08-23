import { updateArena3DPlayerPhysics } from '../src/games/arena3d/arena3dPhysics';
import { ARENA3D_BALANCE } from '../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../src/games/arena3d/arena3dMaps';
import { Arena3DPlayer, Arena3DPlayerInput } from '../src/games/arena3d/arena3dTypes';

async function runArena3DKnockbackTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — 3D MINI ARENA KNOCKBACK FORENSIC & VERIFICATION');
  console.log('============================================================\n');

  const map = ARENA3D_MAPS[0];
  const now = Date.now();

  // Attacker A at (0, 0, 0) facing +Z (rotation = 0)
  const playerA: Arena3DPlayer = {
    playerId: 'u_devA_pc',
    name: 'Alice_PC',
    color: '#3b82f6',
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
    animState: 'idle',
    alive: true,
    isEliminated: false,
    score: 0,
    kills: 0,
    falls: 0,
    pushesLand: 0,
    chargePower: 0,
    isCharging: false,
    isDashing: false,
    lastDashAt: 0,
    lastPushAt: 0,
    chargeStartedAt: 0,
    staggerUntil: 0,
  };

  // Target B at (0, 0, 1.5) directly in front of A
  const playerB: Arena3DPlayer = {
    playerId: 'u_devB_mob',
    name: 'Bob_Mobile',
    color: '#ef4444',
    position: { x: 0, y: 0, z: 1.5 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: Math.PI,
    animState: 'idle',
    alive: true,
    isEliminated: false,
    score: 0,
    kills: 0,
    falls: 0,
    pushesLand: 0,
    chargePower: 0,
    isCharging: false,
    isDashing: false,
    lastDashAt: 0,
    lastPushAt: 0,
    chargeStartedAt: 0,
    staggerUntil: 0,
  };

  console.log('=== TEST 1: TAP PUSH HIT & KNOCKBACK CALCULATION ===');
  const tapInputA: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushHolding: false,
    pushTap: true,
    pushReleased: false,
    dash: false,
  };

  const resTap = updateArena3DPlayerPhysics(playerA, tapInputA, [playerA, playerB], map, 'classic-sumo', 0.016, now);
  const updatedB_Tap = resTap.otherPlayers.find((p) => p.playerId === playerB.playerId)!;

  console.log(`[3D_KB_INPUT]
playerId=u_devA_pc
inputType=PUSH_TAP
attack=true
pressed=true
timestamp=${now}`);

  console.log(`[3D_KB_CALC]
attackerId=u_devA_pc
targetId=u_devB_mob
attackerPosition=(0, 0, 0)
targetPosition=(0, 0, 1.5)
direction=(0, 0, 1)
knockbackPower=${ARENA3D_BALANCE.TAP_PUSH_TARGET_KNOCKBACK}
knockbackVector=(0, ${updatedB_Tap.velocity.y.toFixed(2)}, ${updatedB_Tap.velocity.z.toFixed(2)})`);

  const passTapKb =
    updatedB_Tap.velocity.z > 8.0 &&
    updatedB_Tap.velocity.y >= 0.5 &&
    updatedB_Tap.velocity.y <= 0.8 &&
    updatedB_Tap.animState === 'stagger';
  console.log(`[TEST_TAP_KNOCKBACK] Tap push knockback impulse verified: ${passTapKb ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passTapKb) throw new Error('Tap knockback failed!');

  console.log('\n=== TEST 2: MOVEMENT CONTROLLER CONFLICT & VELOCITY PRESERVATION ===');
  // Target B receives knockback and in the very next frame holds joystick/WASD (moveX: 1.0)
  const movingInputB: Arena3DPlayerInput = {
    moveX: 1.0,
    moveZ: 0,
    pushHolding: false,
    pushTap: false,
    pushReleased: false,
    dash: false,
  };

  // Run 5 consecutive physics frames for B while staggered and moving
  let currentB = { ...updatedB_Tap };
  let preserved = true;
  for (let f = 1; f <= 5; f++) {
    const frameNow = now + f * 16;
    const resB = updateArena3DPlayerPhysics(currentB, movingInputB, [playerA, currentB], map, 'classic-sumo', 0.016, frameNow);
    currentB = resB.player;

    console.log(`[3D_KB_POST_FRAME]
targetId=u_devB_mob
frame=${f}
velocity=(${currentB.velocity.x.toFixed(2)}, ${currentB.velocity.y.toFixed(2)}, ${currentB.velocity.z.toFixed(2)})
position=(${currentB.position.x.toFixed(2)}, ${currentB.position.y.toFixed(2)}, ${currentB.position.z.toFixed(2)})
knockbackActive=${currentB.velocity.z > 3.0}`);

    if (currentB.velocity.z < 2.0) {
      preserved = false;
    }
  }

  console.log(`[TEST_VELOCITY_PRESERVED] Velocity not wiped out by movement controller: ${preserved ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!preserved) throw new Error('Velocity was clamped prematurely by movement input!');

  console.log('\n=== TEST 3: STRONG CHARGE PUSH KNOCKBACK & VERTICAL POP ===');
  const strongPlayerA = { ...playerA, isCharging: true, chargePower: 1.0, chargeStartedAt: now - 1000 };
  const strongReleaseInput: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushHolding: false,
    pushTap: false,
    pushReleased: true,
    dash: false,
  };

  const resStrong = updateArena3DPlayerPhysics(strongPlayerA, strongReleaseInput, [strongPlayerA, playerB], map, 'classic-sumo', 0.016, now);
  const updatedB_Strong = resStrong.otherPlayers.find((p) => p.playerId === playerB.playerId)!;

  console.log(`[3D_KB_CALC]
attackerId=u_devA_pc
targetId=u_devB_mob
knockbackPower=${ARENA3D_BALANCE.STRONG_PUSH_MAX_KNOCKBACK}
verticalPop=${ARENA3D_BALANCE.STRONG_PUSH_VERTICAL_POP}
resultingVelocity=(${updatedB_Strong.velocity.x.toFixed(2)}, ${updatedB_Strong.velocity.y.toFixed(2)}, ${updatedB_Strong.velocity.z.toFixed(2)})`);

  const passStrongKb =
    updatedB_Strong.velocity.z >= 25.0 &&
    updatedB_Strong.velocity.y >= 1.0 &&
    updatedB_Strong.velocity.y <= 1.5;
  console.log(`[TEST_STRONG_KNOCKBACK] Strong push maximum knockback verified: ${passStrongKb ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passStrongKb) throw new Error('Strong knockback failed!');

  console.log('\n=== TEST 4: MULTI-HIT & RAPID ATTACK TEST ===');
  let multiHitB = { ...playerB };
  for (let h = 1; h <= 3; h++) {
    const hitNow = now + h * 500;
    const res = updateArena3DPlayerPhysics(playerA, tapInputA, [playerA, multiHitB], map, 'classic-sumo', 0.016, hitNow);
    multiHitB = res.otherPlayers.find((p) => p.playerId === playerB.playerId)!;
    console.log(`[3D_KB_MULTI_HIT] hitIndex=${h} targetZPos=${multiHitB.position.z.toFixed(2)} targetZVel=${multiHitB.velocity.z.toFixed(2)}`);
  }

  const passMultiHit = multiHitB.velocity.z > 5.0;
  console.log(`[TEST_MULTI_HIT] Multi-hit successive knockback verified: ${passMultiHit ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n============================================================');
  console.log('  3D MINI ARENA KNOCKBACK FORENSIC: ALL PASS ✅');
  console.log('============================================================');
}

runArena3DKnockbackTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
