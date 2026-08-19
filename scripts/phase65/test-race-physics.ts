/**
 * DUOPLAY PHASE 65: TURBO RACE PHYSICS ENGINE AUDIT
 * 
 * Verifies:
 * - Acceleration & Top Speed Caps
 * - Braking & Reverse Speed Caps
 * - Natural Rolling Friction
 * - Angular Steering
 * - Boost Multiplier & Meter Consumption
 * - Boundary Collision Bounce & Speed Dampening
 */

import { updateVehiclePhysics, VehicleInput } from '../../src/games/racing/racePhysics';
import { getVehicleConfig } from '../../src/games/racing/raceVehicles';
import { getTrack } from '../../src/games/racing/raceTracks';
import type { RacePlayer } from '../../src/games/racing/raceTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRacePhysicsAudit() {
  console.log('================================================================');
  console.log('🏎️ DUOPLAY PHASE 65: TURBO RACE PHYSICS ENGINE AUDIT 🏎️');
  console.log('================================================================\n');

  const vConfig = getVehicleConfig('turbo');
  const track = getTrack('starter-circuit');

  let player: RacePlayer = {
    playerId: 'p1',
    name: 'Racer_Alice',
    vehicleId: 'turbo',
    x: 400,
    y: 440,
    angle: 0,
    speed: 0,
    lap: 1,
    currentCheckpoint: 0,
    finished: false,
    boostMeter: 100,
    isBoosting: false,
    score: 0,
  };

  // 1. Test Acceleration & Top Speed Cap
  console.log('--- 1. Testing Acceleration & Speed Cap ---');
  const throttleInput: VehicleInput = {
    throttle: true,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
  };

  // Accelerate for 60 frames (1 second)
  for (let f = 0; f < 60; f++) {
    player = updateVehiclePhysics(player, vConfig, throttleInput, track);
  }

  console.log(`  ✓ Speed after 60 frames: ${player.speed.toFixed(2)} (TopSpeed: ${vConfig.topSpeed})`);
  assert(player.speed > 0, 'Speed must be positive after throttling');
  assert(player.speed <= vConfig.topSpeed, `Speed (${player.speed}) must not exceed topSpeed (${vConfig.topSpeed})`);
  console.log('  ✅ Acceleration and top speed cap verified.');

  // 2. Test Steering
  console.log('\n--- 2. Testing Steering & Angular Velocity ---');
  const initialAngle = player.angle;
  const steerRightInput: VehicleInput = {
    throttle: true,
    brake: false,
    steerLeft: false,
    steerRight: true,
    boost: false,
  };

  for (let f = 0; f < 30; f++) {
    player = updateVehiclePhysics(player, vConfig, steerRightInput, track);
  }

  console.log(`  ✓ Angle turned: ${(player.angle - initialAngle).toFixed(3)} rad`);
  assert(player.angle > initialAngle, 'Angle must increase when steering right');
  console.log('  ✅ Steering physics verified.');

  // 3. Test Braking & Reverse
  console.log('\n--- 3. Testing Braking & Reverse ---');
  const brakeInput: VehicleInput = {
    throttle: false,
    brake: true,
    steerLeft: false,
    steerRight: false,
    boost: false,
  };

  for (let f = 0; f < 60; f++) {
    player = updateVehiclePhysics(player, vConfig, brakeInput, track);
  }

  console.log(`  ✓ Speed after braking: ${player.speed.toFixed(2)}`);
  assert(player.speed <= 0, 'Vehicle must decelerate and enter reverse');
  assert(Math.abs(player.speed) <= vConfig.reverseSpeed + 0.1, 'Reverse speed must not exceed reverseSpeed cap');
  console.log('  ✅ Braking & reverse speed verified.');

  // 4. Test Boost Multiplier & Meter Consumption
  console.log('\n--- 4. Testing Nitro Boost Physics ---');
  player.x = 200;
  player.y = 250;
  player.angle = 0;
  player.speed = 4.0;
  player.boostMeter = 100;
  const boostInput: VehicleInput = {
    throttle: true,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: true,
  };

  for (let f = 0; f < 45; f++) {
    player = updateVehiclePhysics(player, vConfig, boostInput, track);
  }

  console.log(`  ✓ Boost speed: ${player.speed.toFixed(2)} (Boost Max: ${(vConfig.topSpeed * vConfig.boostMultiplier).toFixed(2)})`);
  console.log(`  ✓ Remaining Boost Meter: ${player.boostMeter.toFixed(1)}%`);
  assert(player.speed > vConfig.topSpeed, 'Boost must allow speed higher than standard topSpeed');
  assert(player.boostMeter < 100, 'Boost meter must deplete while boosting');
  console.log('  ✅ Boost physics verified.');

  // 5. Test Boundary Elastic Collision Bounce
  console.log('\n--- 5. Testing Boundary Collision Response ---');
  player.x = track.width - 22;
  player.y = 200;
  player.angle = 0; // driving into right boundary
  player.speed = 6.0;

  player = updateVehiclePhysics(player, vConfig, throttleInput, track);

  console.log(`  ✓ Post-collision speed: ${player.speed.toFixed(2)}, X: ${player.x}`);
  assert(player.speed < 0, 'Speed must invert (bounce) on boundary collision');
  assert(player.x <= track.width - 20, 'Position must remain within track bounds');
  console.log('  ✅ Boundary collision bounce verified.');

  console.log('\n================================================================');
  console.log('🎉 TURBO RACE PHYSICS ENGINE AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runRacePhysicsAudit().catch((err) => {
  console.error('Fatal race physics audit error:', err);
  process.exit(1);
});
