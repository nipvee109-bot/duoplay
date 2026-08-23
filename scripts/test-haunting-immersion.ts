/**
 * Automated Verification & Test Suite for THE HAUNTING 2.1
 * Immersion, Collision, Doors, Fullscreen & Horror Visual Overhaul
 */

import {
  generateProceduralMap,
  initializeHauntingMatch,
} from '../src/games/haunting/hauntingEngine';

import {
  initializeMapDoors,
  toggleDoorState,
  updateDoorAnimations,
} from '../src/games/haunting/hauntingDoorSystem';

import {
  buildMapColliders,
  resolvePlayerMovement,
  detectAimInteraction,
  PLAYER_COLLIDER_RADIUS,
} from '../src/games/haunting/hauntingCollision';

function runImmersionTestSuite() {
  console.log('🧪 Starting THE HAUNTING 2.1 Immersion & Physics QA Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean, details?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name} ${details ? `(${details})` : ''}`);
      failed++;
    }
  }

  const map = generateProceduralMap(42);
  const doors = initializeMapDoors(map);
  const colliders = buildMapColliders(map, doors);

  // 1. World Colliders Integrity
  console.log('1. World Colliders Generation');
  assert('Colliders list generated', colliders.length > 20, `Count: ${colliders.length}`);
  const wallColliders = colliders.filter((c) => c.type === 'wall');
  const doorColliders = colliders.filter((c) => c.type === 'door');
  assert('Wall colliders exist for all rooms', wallColliders.length >= map.roomOrder.length * 4);
  assert('Door colliders generated for connected doorways', doorColliders.length > 0, `Count: ${doorColliders.length}`);

  // 2. Player Collision & Wall NoClip Prevention
  console.log('\n2. Player Collision & Wall NoClip Prevention');
  // Attempt to walk directly into the North boundary wall (minZ = 0)
  const initialX = 15;
  const initialZ = 0.5;
  const moveIntoWallZ = -1.0; // Moving into north wall (Z < 0)

  const res1 = resolvePlayerMovement(initialX, initialZ, 0, moveIntoWallZ, colliders);
  assert(
    'Player is physically blocked by north wall (Z clamped >= 0.35)',
    res1.resolvedZ >= PLAYER_COLLIDER_RADIUS && res1.isColliding === true,
    `Resolved Z: ${res1.resolvedZ}`
  );

  // 3. Smooth Wall Sliding
  console.log('\n3. Smooth Wall Sliding Resolution');
  // Moving diagonally (dx = 0.5, dz = -0.5 into north wall)
  const res2 = resolvePlayerMovement(initialX, initialZ, 0.5, moveIntoWallZ, colliders);
  assert(
    'Diagonal movement into wall slides smoothly along X axis while Z clamps',
    res2.resolvedX > initialX && res2.resolvedZ >= PLAYER_COLLIDER_RADIUS,
    `Resolved X: ${res2.resolvedX}, Z: ${res2.resolvedZ}`
  );

  // 4. Door States, Collisions & Hinge Animations
  console.log('\n4. Interactive Door System & Collision Toggling');
  const doorList = Object.values(doors);
  const testDoor = doorList.find((d) => !d.isExitDoor) || doorList[0];
  assert('Normal interior door found for testing', Boolean(testDoor));

  // Closed Door Collision Check
  const doorMidX = testDoor.doorwayCenter.x;
  const doorMidZ = testDoor.doorwayCenter.z;
  const beforeDoorZ = doorMidZ - (testDoor.orientation === 'NORTH_SOUTH' ? 0.8 : 0);
  const beforeDoorX = doorMidX - (testDoor.orientation === 'WEST_EAST' ? 0.8 : 0);

  const closedDoorMove = resolvePlayerMovement(
    beforeDoorX,
    beforeDoorZ,
    testDoor.orientation === 'WEST_EAST' ? 1.6 : 0,
    testDoor.orientation === 'NORTH_SOUTH' ? 1.6 : 0,
    colliders
  );
  assert(
    'Closed door blocks player movement (isColliding = true)',
    closedDoorMove.isColliding === true
  );

  // Toggle Door State -> OPEN
  const toggleOpen = toggleDoorState(testDoor.id, doors, false);
  assert('Door toggles from CLOSED to OPENING', toggleOpen.success && toggleOpen.action === 'OPENED');

  // Animate Door Hinge
  let animCount = 0;
  for (let i = 0; i < 20; i++) {
    updateDoorAnimations(doors, 50); // 50ms per step
    animCount++;
  }
  assert('Door completes hinge rotation to OPEN (~1.5 rad)', doors[testDoor.id].state === 'OPEN' && doors[testDoor.id].currentAngle > 1.2);

  // Open Door Collision Check (Passable)
  const openColliders = buildMapColliders(map, doors);
  const openDoorMove = resolvePlayerMovement(
    beforeDoorX,
    beforeDoorZ,
    testDoor.orientation === 'WEST_EAST' ? 1.6 : 0,
    testDoor.orientation === 'NORTH_SOUTH' ? 1.6 : 0,
    openColliders
  );
  assert(
    'Open door is passable and allows player through without collision',
    openDoorMove.isColliding === false
  );

  // 5. Raycast Interaction Aiming
  console.log('\n5. Raycast Crosshair Interaction Aiming');
  // Player standing 1.5m in front of door, looking directly at it
  const playerLookingAtDoor = {
    x: beforeDoorX,
    y: 1.6,
    z: beforeDoorZ,
  };
  const rotYToDoor = testDoor.orientation === 'NORTH_SOUTH' ? Math.PI : -Math.PI / 2;

  const aimHit = detectAimInteraction(
    playerLookingAtDoor,
    rotYToDoor,
    0,
    doors,
    map,
    [],
    2.5
  );
  assert(
    'Raycast accurately detects door when aiming directly at it within 2.5m',
    aimHit !== null && aimHit.type === 'DOOR' && aimHit.targetId === testDoor.id,
    `AimHit: ${JSON.stringify(aimHit)}`
  );

  // Player looking away (rotY = PI offset)
  const aimMiss = detectAimInteraction(
    playerLookingAtDoor,
    rotYToDoor + Math.PI,
    0,
    doors,
    map,
    [],
    2.5
  );
  assert('Raycast returns null when player looks away from door', aimMiss === null);

  // 6. Exit Door Locked State
  console.log('\n6. Exit Door Lock Mechanics');
  const exitDoor = Object.values(doors).find((d) => d.isExitDoor);
  if (exitDoor) {
    const tryLocked = toggleDoorState(exitDoor.id, doors, false);
    assert('Exit door cannot be opened while emergency exit is locked', tryLocked.success === false && tryLocked.action === 'LOCKED');

    const tryUnlocked = toggleDoorState(exitDoor.id, doors, true);
    assert('Exit door opens successfully once emergency exit is unlocked', tryUnlocked.success === true && tryUnlocked.action === 'OPENED');
  }

  console.log(`\n========================================`);
  console.log(`🏁 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runImmersionTestSuite();
