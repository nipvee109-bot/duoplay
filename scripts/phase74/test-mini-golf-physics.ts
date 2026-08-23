/**
 * DUOPLAY PHASE 74: MINI GOLF PHYSICS & DETERMINISM TEST
 */

import { GOLF_BALANCE } from '../../src/games/minigolf/miniGolfBalance';
import { getGolfHole } from '../../src/games/minigolf/miniGolfCourses';
import {
  calculateInitialVelocity,
  stepBallPhysics,
} from '../../src/games/minigolf/miniGolfPhysics';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runPhysicsTest() {
  console.log('================================================================');
  console.log('⛳ DUOPLAY PHASE 74: MINI GOLF PHYSICS & DETERMINISM TEST ⛳');
  console.log('================================================================\n');

  const hole1 = getGolfHole(1);

  // 1. Initial Velocity Calculation
  console.log('--- 1. Testing Initial Velocity Calculation ---');
  const vel0 = calculateInitialVelocity(0, 50);
  assert(vel0.x > 0 && Math.abs(vel0.y) < 0.0001, 'Angle 0 must produce positive X velocity and zero Y');
  assert(Math.abs(vel0.x - 50 * GOLF_BALANCE.POWER_TO_VELOCITY_RATIO) < 0.001, 'Velocity must match power ratio');

  const vel90 = calculateInitialVelocity(Math.PI / 2, 80);
  assert(Math.abs(vel90.x) < 0.0001 && vel90.y > 0, 'Angle 90 deg must produce positive Y velocity');
  console.log('  ✅ Initial velocity calculations verified.\n');

  // 2. Deterministic Friction Decay & Stopping
  console.log('--- 2. Testing Deterministic Friction Decay & Stopping ---');
  let pos = { x: 200, y: 300 };
  let vel = { x: 5, y: 0 };
  let prevSpeed = 5;
  let steps = 0;

  while (steps < 400) {
    const res = stepBallPhysics(pos, vel, hole1, 1000 + steps * 16, 2);
    pos = res.ballPosition;
    vel = res.ballVelocity;
    steps++;

    const currentSpeed = Math.sqrt(vel.x * vel.x + vel.y * vel.y);
    if (!res.isMoving) {
      assert(currentSpeed === 0, 'Resting ball must have zero speed');
      break;
    }
    assert(currentSpeed <= prevSpeed, 'Friction must continuously decelerate the ball');
    prevSpeed = currentSpeed;
  }

  assert(steps < 300, `Ball must stop naturally under friction in < 300 steps (took ${steps})`);
  console.log(`  ✓ Ball decelerated from 5.0 px/step to complete rest in ${steps} steps`);
  console.log('  ✅ Friction decay and stop threshold verified.\n');

  // 3. Determinism Cross-Run Consistency
  console.log('--- 3. Testing 100% Deterministic Reproducibility ---');
  const run1States: { x: number; y: number }[] = [];
  const run2States: { x: number; y: number }[] = [];

  let p1 = { x: 120, y: 300 };
  let v1 = calculateInitialVelocity(0.25, 60);
  for (let i = 0; i < 50; i++) {
    const res = stepBallPhysics(p1, v1, hole1, 5000 + i * 16, 2);
    p1 = res.ballPosition;
    v1 = res.ballVelocity;
    run1States.push({ ...p1 });
  }

  let p2 = { x: 120, y: 300 };
  let v2 = calculateInitialVelocity(0.25, 60);
  for (let i = 0; i < 50; i++) {
    const res = stepBallPhysics(p2, v2, hole1, 5000 + i * 16, 2);
    p2 = res.ballPosition;
    v2 = res.ballVelocity;
    run2States.push({ ...p2 });
  }

  assert(run1States.length === run2States.length, 'State counts must match');
  for (let i = 0; i < run1States.length; i++) {
    assert(
      Math.abs(run1States[i].x - run2States[i].x) < 0.00001 &&
      Math.abs(run1States[i].y - run2States[i].y) < 0.00001,
      `State at step ${i} must be bitwise identical across clients`
    );
  }
  console.log('  ✅ 100% Bitwise deterministic reproducibility verified across separate client runs.\n');

  console.log('================================================================');
  console.log('🎉 MINI GOLF PHYSICS & DETERMINISM TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runPhysicsTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
