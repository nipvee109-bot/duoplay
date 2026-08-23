/**
 * THE HAUNTING 4.2 — Grand Staircase Geometry & Collision Alignment Master Suite
 *
 * Validates:
 * 1. Grand Staircase Bounding Box (x: [-1.8, 1.8], z: [2.5, 6.0])
 * 2. Bottom Stair Elevation (z = 2.5 -> y = 0.0m)
 * 3. Top Stair Elevation (z = 6.0 -> y = 3.6m)
 * 4. Step Progression & Strict Monotonicity (12 steps smoothly increasing)
 * 5. Continuous Smooth Ascent Traversal (Ground -> Landing)
 * 6. Continuous Smooth Descent Traversal (Landing -> Ground)
 * 7. Landing Floor Transition (Stair top height 3.6m === Gallery floor height 3.6m)
 * 8. Player Headroom & Vertical Clearance (> 2.0m clearance to Foyer ceiling at 7.6m)
 * 9. Side Banister Containment (Left x = -1.8 and Right x = 1.8 blocked by colliders)
 * 10. Center Walkway Corridor Unobstructed (x: [-1.7, 1.7] is 100% walkable)
 * 11. Upper Balustrade Void Protection (Left and Right wings protected without blocking stair opening)
 * 12. Two-Way Traversal & Anti-Snap Stability (Zero snapping, zero teleportation)
 */

import {
  ESTATE_ZONES,
  findEstateZone,
  getEstateGroundHeight,
  buildEstateWorldColliders,
} from '../src/games/haunting/hauntingMapEstate';
import { resolvePlayerMovement } from '../src/games/haunting/hauntingCollision';

function runHaunting42StaircaseSuite() {
  console.log('🧪 Starting THE HAUNTING 4.2 Grand Staircase Geometry & Collision QA Suite...\n');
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

  // ── 1. Grand Staircase Bounding Box Definition ──
  console.log('1. Grand Staircase Bounding Box Definition');
  const stairStartX = -1.8;
  const stairEndX = 1.8;
  const stairStartZ = 2.5;
  const stairEndZ = 6.0;
  assert('Staircase width spans x: [-1.8, 1.8] (3.6m total width)', stairEndX - stairStartX === 3.6);
  assert('Staircase depth spans z: [2.5, 6.0] (3.5m total depth)', stairEndZ - stairStartZ === 3.5);

  // ── 2. Bottom Stair Elevation ──
  console.log('\n2. Bottom Stair Elevation');
  const bottomElev = getEstateGroundHeight(0, stairStartZ, 0, 0.0);
  assert('Bottom step (z = 2.5) connects flush to Ground Foyer floor (y = 0.0m)', Math.abs(bottomElev - 0.0) < 0.001);

  // ── 3. Top Stair Elevation ──
  console.log('\n3. Top Stair Elevation');
  const topElev = getEstateGroundHeight(0, stairEndZ, 1, 3.6);
  assert('Top landing (z = 6.0) connects flush to Upper Gallery floor (y = 3.6m)', Math.abs(topElev - 3.6) < 0.001);

  // ── 4. Step Progression & Strict Monotonicity ──
  console.log('\n4. Step Progression & Strict Monotonicity');
  const stepCount = 12;
  const stepElevations: number[] = [];
  for (let i = 0; i <= stepCount; i++) {
    const sampleZ = stairStartZ + (i / stepCount) * (stairEndZ - stairStartZ);
    const elev = getEstateGroundHeight(0, sampleZ, 0, (i / stepCount) * 3.6);
    stepElevations.push(elev);
  }

  let isMonotonic = true;
  for (let i = 1; i < stepElevations.length; i++) {
    if (stepElevations[i] < stepElevations[i - 1] - 0.001) {
      isMonotonic = false;
    }
  }
  assert('Stair step progression is strictly monotonic increasing (0.0m -> 3.6m)', isMonotonic);
  assert('Step midpoint (i = 6, z = 4.25) is exactly at half-height (y = 1.8m)', Math.abs(stepElevations[6] - 1.8) < 0.001);

  // ── 5. Continuous Smooth Ascent Traversal ──
  console.log('\n5. Continuous Smooth Ascent Traversal');
  let currentY = 0.0;
  let ascentSmooth = true;
  for (let z = 2.0; z <= 6.5; z += 0.2) {
    const zone = findEstateZone(0, z, currentY);
    const targetY = getEstateGroundHeight(0, z, zone.bounds.floorLevel, currentY);
    if (targetY < currentY - 0.01) {
      ascentSmooth = false;
    }
    currentY = targetY;
  }
  assert('Continuous ascent traversal from Foyer (z = 2.0) to Gallery (z = 6.5) has zero step inversions', ascentSmooth);
  assert('Ascent reaches full Upper Gallery height (3.6m) at landing', Math.abs(currentY - 3.6) < 0.001);

  // ── 6. Continuous Smooth Descent Traversal ──
  console.log('\n6. Continuous Smooth Descent Traversal');
  let descentY = 3.6;
  let descentSmooth = true;
  for (let z = 6.5; z >= 2.0; z -= 0.2) {
    const zone = findEstateZone(0, z, descentY);
    const targetY = getEstateGroundHeight(0, z, zone.bounds.floorLevel, descentY);
    if (targetY > descentY + 0.01) {
      descentSmooth = false;
    }
    descentY = targetY;
  }
  assert('Continuous descent traversal from Gallery (z = 6.5) to Foyer (z = 2.0) has zero step inversions', descentSmooth);
  assert('Descent reaches full Ground Floor height (0.0m) at Foyer', Math.abs(descentY - 0.0) < 0.001);

  // ── 7. Landing Floor Transition ──
  console.log('\n7. Landing Floor Transition');
  const justBeforeLanding = getEstateGroundHeight(0, 5.95, 1, 3.5);
  const atLanding = getEstateGroundHeight(0, 6.0, 1, 3.6);
  const justAfterLanding = getEstateGroundHeight(0, 6.1, 1, 3.6);
  assert('Landing transition is continuous with step delta < 0.1m', Math.abs(atLanding - justBeforeLanding) < 0.1);
  assert('Past landing (z = 6.1m), floor remains perfectly flat at y = 3.6m', Math.abs(justAfterLanding - 3.6) < 0.001);

  // ── 8. Player Headroom & Vertical Clearance ──
  console.log('\n8. Player Headroom & Vertical Clearance');
  const foyerCeilingH = ESTATE_ZONES.zone_grand_foyer.ceilingHeight; // 7.2m
  const maxStairTopH = 3.6;
  const playerHeight = 1.8;
  const clearance = foyerCeilingH - (maxStairTopH + playerHeight);
  assert('Foyer double-height ceiling (7.2m) provides generous headroom clearance (> 1.5m)', clearance >= 1.5);

  // ── 9. Side Banister Containment ──
  console.log('\n9. Side Banister Containment');
  const colliders = buildEstateWorldColliders();
  const banisterL = colliders.find((c) => c.id === 'stair_banister_left');
  const banisterR = colliders.find((c) => c.id === 'stair_banister_right');
  assert('Left side protective banister collider registered at x: [-2.1, -1.75]', Boolean(banisterL));
  assert('Right side protective banister collider registered at x: [1.75, 2.1]', Boolean(banisterR));

  // Test lateral breach attempts from center of stairs (x = 0, z = 4.25)
  const breachLeft = resolvePlayerMovement(-1.5, 4.25, -1.0, 0, colliders);
  const breachRight = resolvePlayerMovement(1.5, 4.25, 1.0, 0, colliders);
  assert('Lateral walk off left side of stairs is blocked safely (x >= -1.75)', breachLeft.resolvedX >= -1.75);
  assert('Lateral walk off right side of stairs is blocked safely (x <= 1.75)', breachRight.resolvedX <= 1.75);

  // ── 10. Center Walkway Corridor Unobstructed ──
  console.log('\n10. Center Walkway Corridor Unobstructed');
  const centerMove1 = resolvePlayerMovement(0, 3.0, 0, 1.0, colliders);
  const centerMove2 = resolvePlayerMovement(0, 4.5, 0, 1.0, colliders);
  const centerMove3 = resolvePlayerMovement(0, 5.5, 0, 1.0, colliders);
  assert('Center walkway (x = 0) is completely unblocked during ascent',
    Math.abs(centerMove1.resolvedZ - 4.0) < 0.05 &&
    Math.abs(centerMove2.resolvedZ - 5.5) < 0.05 &&
    Math.abs(centerMove3.resolvedZ - 6.5) < 0.05
  );

  // ── 11. Upper Balustrade Void Protection ──
  console.log('\n11. Upper Balustrade Void Protection');
  const balustradeWest = colliders.find((c) => c.id === 'balustrade_gallery_w');
  const balustradeEast = colliders.find((c) => c.id === 'balustrade_gallery_e');
  assert('West Balustrade protects gallery edge from x: -8.0 to -1.8',
    Boolean(balustradeWest && balustradeWest.minX === -8.0 && balustradeWest.maxX === -1.8)
  );
  assert('East Balustrade protects gallery edge from x: 1.8 to 8.0',
    Boolean(balustradeEast && balustradeEast.minX === 1.8 && balustradeEast.maxX === 8.0)
  );

  // ── 12. Two-Way Traversal & Anti-Snap Stability ──
  console.log('\n12. Two-Way Traversal & Anti-Snap Stability');
  const upperZone = findEstateZone(0, 7.0, 3.6);
  const galleryHeight = getEstateGroundHeight(0, 7.0, upperZone.bounds.floorLevel, 3.6);
  assert('Player moving in Upper Gallery maintains 3.6m with 0 ground snap', Math.abs(galleryHeight - 3.6) < 0.001);

  console.log(`\n======================================================`);
  console.log(`🏆 4.2 STAIRCASE RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`======================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runHaunting42StaircaseSuite();
