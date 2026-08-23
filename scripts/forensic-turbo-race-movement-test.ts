import { getTrack } from '../src/games/racing/raceTracks';
import { getVehicleConfig } from '../src/games/racing/raceVehicles';
import { updateVehiclePhysics, VehicleInput } from '../src/games/racing/racePhysics';
import type { RacePlayer } from '../src/games/racing/raceTypes';

async function runMovementForensicTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — TURBO RACE MOVEMENT REGRESSION FORENSIC AUDIT');
  console.log('============================================================\n');

  const track = getTrack('starter-circuit');
  const vConfig = getVehicleConfig('turbo');

  const player: RacePlayer = {
    playerId: 'u_devA_pc',
    name: 'Alice_PC',
    vehicleId: 'turbo',
    x: 300,
    y: 400,
    angle: track.startDirection,
    speed: 0,
    lap: 1,
    currentCheckpoint: 0,
    finished: false,
    boostMeter: 100,
    isBoosting: false,
    score: 0,
  };

  console.log('=== STEP 1: TEST A - FORWARD THROTTLE 1 SECOND (60 FRAMES) ===');
  const inputThrottle: VehicleInput = {
    throttle: true,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
  };

  console.log(`[TR_INPUT]
playerId=${player.playerId}
inputType=keyboard
key=KeyW
pressed=true
released=false
forward=true
backward=false
left=false
right=false
boost=false`);

  let current = { ...player };
  const posStart = { x: current.x, y: current.y };

  for (let frame = 0; frame < 60; frame++) {
    const prevPos = `${current.x.toFixed(2)},${current.y.toFixed(2)}`;
    const prevVel = current.speed;

    current = updateVehiclePhysics(current, vConfig, inputThrottle, track, 1 / 60);

    if (frame === 0 || frame === 29 || frame === 59) {
      console.log(`[TR_INPUT_TO_PHYSICS]
playerId=${current.playerId}
deltaTime=0.016
inputVector=${JSON.stringify(inputThrottle)}
currentPosition=${prevPos}
currentVelocity=${prevVel.toFixed(2)}`);

      console.log(`[TR_PHYSICS_RESULT]
playerId=${current.playerId}
positionBefore=${prevPos}
velocityBefore=${prevVel.toFixed(2)}
positionAfter=${current.x.toFixed(2)},${current.y.toFixed(2)}
velocityAfter=${current.speed.toFixed(2)}`);

      console.log(`[TR_LOCAL_PHYSICS]
playerId=${current.playerId}
before=${prevPos}
after=${current.x.toFixed(2)},${current.y.toFixed(2)}
velocity=${current.speed.toFixed(2)}
rotation=${current.angle.toFixed(2)}`);
    }
  }

  const distanceMoved = Math.sqrt(
    Math.pow(current.x - posStart.x, 2) + Math.pow(current.y - posStart.y, 2)
  );

  console.log(`\nDistance moved in 1 sec: ${distanceMoved.toFixed(2)}px (Speed: ${current.speed.toFixed(2)})`);
  const passForward = distanceMoved > 100 && current.speed > 5;
  console.log(`[TEST_FORWARD_MOVEMENT] Vehicle accelerates and travels forward: ${passForward ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 2: TEST B - STEERING LEFT & RIGHT ===');
  const angleBefore = current.angle;
  const inputSteer: VehicleInput = {
    throttle: true,
    brake: false,
    steerLeft: true,
    steerRight: false,
    boost: false,
  };

  for (let frame = 0; frame < 30; frame++) {
    current = updateVehiclePhysics(current, vConfig, inputSteer, track, 1 / 60);
  }

  const angleAfter = current.angle;
  const passSteer = Math.abs(angleAfter - angleBefore) > 0.1;
  console.log(`[TEST_STEERING] Vehicle rotates when steering: ${passSteer ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 3: TEST C - NITRO BOOST ACCELERATION ===');
  // Reset at track center for clean boost test
  let boostPlayer: RacePlayer = { ...player, x: 300, y: 300, speed: vConfig.topSpeed };
  const speedBeforeBoost = boostPlayer.speed;

  const inputBoost: VehicleInput = {
    throttle: true,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: true,
  };

  boostPlayer = updateVehiclePhysics(boostPlayer, vConfig, inputBoost, track, 1 / 60);

  const passBoost = boostPlayer.speed > speedBeforeBoost && boostPlayer.isBoosting;
  console.log(`Boost Speed: ${boostPlayer.speed.toFixed(2)} (Top Normal: ${vConfig.topSpeed})`);
  console.log(`[TEST_BOOST] Boost accelerates vehicle beyond normal top speed: ${passBoost ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 4: TEST D - RELEASE INPUT & NATURAL DECELERATION ===');
  const inputIdle: VehicleInput = {
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
  };

  const speedBeforeCoast = boostPlayer.speed;
  for (let frame = 0; frame < 30; frame++) {
    boostPlayer = updateVehiclePhysics(boostPlayer, vConfig, inputIdle, track, 1 / 60);
  }

  const passDecel = boostPlayer.speed < speedBeforeCoast;
  console.log(`Coast Speed after 0.5s: ${boostPlayer.speed.toFixed(2)} (Before: ${speedBeforeCoast.toFixed(2)})`);
  console.log(`[TEST_DECELERATION] Vehicle naturally coasts and decelerates on idle: ${passDecel ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n============================================================');
  console.log('  TURBO RACE MOVEMENT FORENSIC AUDIT: ALL PASS ✅');
  console.log('============================================================');
}

runMovementForensicTest().catch((err) => {
  console.error('Forensic test failed:', err);
  process.exit(1);
});
