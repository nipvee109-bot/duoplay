/**
 * DUOPLAY PHASE 74: MINI GOLF HAZARDS & BOOST STRIPS TEST
 */

import { GOLF_BALANCE } from '../../src/games/minigolf/miniGolfBalance';
import { getGolfHole } from '../../src/games/minigolf/miniGolfCourses';
import { calculateInitialVelocity, stepBallPhysics } from '../../src/games/minigolf/miniGolfPhysics';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runHazardsTest() {
  console.log('================================================================');
  console.log('⚠️ DUOPLAY PHASE 74: HAZARDS & BOOST STRIP TEST ⚠️');
  console.log('================================================================\n');

  // 1. Water Hazard Trigger & Penalty Reset
  console.log('--- 1. Testing Water Hazard Penalty & Reset ---');
  const hole6 = getGolfHole(6); // Narrow bridge with water top and bottom
  // Shoot directly into top water hazard
  let pos = { x: 300, y: 250 };
  let vel = { x: 0, y: -5 }; // Moving directly upwards into water

  let waterTriggered = false;
  let resetPos = { x: 0, y: 0 };

  for (let step = 0; step < 100; step++) {
    const res = stepBallPhysics(pos, vel, hole6, 1000 + step * 16, 2);
    pos = res.ballPosition;
    vel = res.ballVelocity;

    if (res.hazardTriggered) {
      waterTriggered = true;
      resetPos = res.ballPosition;
      break;
    }
  }

  assert(waterTriggered, 'Ball entering water must trigger hazard');
  assert(
    resetPos.x === hole6.hazards[0].resetPosition?.x &&
    resetPos.y === hole6.hazards[0].resetPosition?.y,
    'Ball must reset to designated safe drop point'
  );
  console.log(`  ✓ Water hazard caught ball and safely reset to (${resetPos.x}, ${resetPos.y})`);
  console.log('  ✅ Water hazard penalty handling verified.\n');

  // 2. Sand Bunker High Friction
  console.log('--- 2. Testing Sand Trap High-Friction Deceleration ---');
  const hole3 = getGolfHole(3);
  // Compare deceleration on grass vs inside sand bunker
  let grassPos = { x: 200, y: 300 };
  let grassVel = { x: 4, y: 0 };
  let grassSteps = 0;

  while (grassSteps < 300) {
    const res = stepBallPhysics(grassPos, grassVel, hole1Clean, 1000, 2);
    grassPos = res.ballPosition;
    grassVel = res.ballVelocity;
    grassSteps++;
    if (!res.isMoving) break;
  }

  // Inside sand bunker
  const sandTrap = hole3.hazards[0];
  let sandPos = { x: sandTrap.x + 10, y: sandTrap.y + 10 };
  let sandVel = { x: 4, y: 0 };
  let sandSteps = 0;

  while (sandSteps < 300) {
    const res = stepBallPhysics(sandPos, sandVel, hole3, 1000, 2);
    sandPos = res.ballPosition;
    sandVel = res.ballVelocity;
    sandSteps++;
    if (!res.isMoving) break;
  }

  assert(sandSteps < grassSteps, `Sand bunker must stop ball much faster than normal grass (${sandSteps} vs ${grassSteps} steps)`);
  console.log(`  ✓ Deceleration: Sand Bunker stopped in ${sandSteps} steps vs Grass ${grassSteps} steps`);
  console.log('  ✅ Sand bunker high friction verified.\n');

  // 3. Boost Strip Acceleration
  console.log('--- 3. Testing Boost Strip Acceleration ---');
  const hole5 = getGolfHole(5);
  const boost = hole5.boostStrips[0];

  let preBoostPos = { x: boost.x + 5, y: boost.y + boost.height / 2 };
  let preBoostVel = { x: 2, y: 0 };

  const boostStep = stepBallPhysics(preBoostPos, preBoostVel, hole5, 1000, 2);
  assert(boostStep.boostHit, 'Stepping on boost strip must trigger boostHit');
  assert(boostStep.ballVelocity.x > 2, 'Velocity must increase in boost direction');
  console.log(`  ✓ Boost strip accelerated velocity from 2.0 to ${boostStep.ballVelocity.x.toFixed(2)} px/step`);
  console.log('  ✅ Boost strip mechanics verified.\n');

  console.log('================================================================');
  console.log('🎉 HAZARDS & BOOST STRIP TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

const hole1Clean = getGolfHole(1);

runHazardsTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
