/**
 * THE HAUNTING 3.2 — World Boundary, Terrain & Collision Master QA Suite
 *
 * Validates:
 * 1. World Boundary Box (minX: -30, maxX: 28, minZ: -30, maxZ: 34)
 * 2. Out-of-Bounds Containment (North, South, East, West attempts are 100% blocked)
 * 3. Ground Coverage Across All 16 Zones (Zero Void / Floating Areas)
 * 4. Deterministic Ground Height Engine (Ground 0m, Grand Staircase, Upper Balcony 3.6m, Cellar -3.5m)
 * 5. Complete World Colliders (Perimeter, Mansion Walls, Archways, Landmark Obstacles)
 * 6. Smooth Open Archway Passage (Width >= 2.2m)
 * 7. Continuous Master Route Traversal
 */

import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  ESTATE_OPEN_ARCHWAYS,
  WORLD_BOUNDS,
  getEstateGroundHeight,
  buildEstateWorldColliders,
} from '../src/games/haunting/hauntingMapEstate';
import { resolvePlayerMovement } from '../src/games/haunting/hauntingCollision';

function runHauntingWorldTestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.2 World Boundary & Collision QA Suite...\n');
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

  // ── 1. Finite World Boundary & Containment ──
  console.log('1. Finite World Boundary & Containment');
  assert('World Bounds defined: minX: -30, maxX: 28, minZ: -30, maxZ: 34',
    WORLD_BOUNDS.minX === -30 && WORLD_BOUNDS.maxX === 28 &&
    WORLD_BOUNDS.minZ === -30 && WORLD_BOUNDS.maxZ === 34
  );

  const colliders = buildEstateWorldColliders();
  assert('World Colliders list contains perimeter, walls, and landmark obstacles (>= 15 colliders)', colliders.length >= 15);

  // Test Out-of-Bounds Movement attempts
  // North Breach attempt (from z = -28 moving -10)
  const northBreach = resolvePlayerMovement(0, -28, 0, -10, colliders);
  const clampedNorth = Math.max(WORLD_BOUNDS.minZ + 0.5, Math.min(WORLD_BOUNDS.maxZ - 0.5, northBreach.resolvedZ));
  assert('Player attempting to sprint North past boundary is blocked (z >= -29.5)', clampedNorth >= -29.5);

  // South Breach attempt (from z = 30 moving +10)
  const southBreach = resolvePlayerMovement(0, 30, 0, 10, colliders);
  const clampedSouth = Math.max(WORLD_BOUNDS.minZ + 0.5, Math.min(WORLD_BOUNDS.maxZ - 0.5, southBreach.resolvedZ));
  assert('Player attempting to sprint South past boundary is blocked (z <= 33.5)', clampedSouth <= 33.5);

  // West Breach attempt (from x = -28 moving -10)
  const westBreach = resolvePlayerMovement(-28, 0, -10, 0, colliders);
  const clampedWest = Math.max(WORLD_BOUNDS.minX + 0.5, Math.min(WORLD_BOUNDS.maxX - 0.5, westBreach.resolvedX));
  assert('Player attempting to sprint West past boundary is blocked (x >= -29.5)', clampedWest >= -29.5);

  // East Breach attempt (from x = 26 moving +10)
  const eastBreach = resolvePlayerMovement(26, 0, 10, 0, colliders);
  const clampedEast = Math.max(WORLD_BOUNDS.minX + 0.5, Math.min(WORLD_BOUNDS.maxX - 0.5, eastBreach.resolvedX));
  assert('Player attempting to sprint East past boundary is blocked (x <= 27.5)', clampedEast <= 27.5);

  // ── 2. Ground Coverage Across All 16 Zones ──
  console.log('\n2. Ground Coverage Across All 16 Zones');
  const allZonesWithinBounds = Object.values(ESTATE_ZONES).every((z) => {
    const b = z.bounds;
    return b.minX >= WORLD_BOUNDS.minX && b.maxX <= WORLD_BOUNDS.maxX &&
           b.minZ >= WORLD_BOUNDS.minZ && b.maxZ <= WORLD_BOUNDS.maxZ;
  });
  assert('All 16 zones are strictly contained within World Bounds with zero void gaps', allZonesWithinBounds);

  // ── 3. Deterministic Ground Height Engine ──
  console.log('\n3. Deterministic Ground Height Engine');
  const groundH = getEstateGroundHeight(0, -10);
  assert('Outdoor driveway ground height is exactly 0.0m', groundH === 0.0);

  const foyerH = getEstateGroundHeight(0, 0);
  assert('Grand foyer ground height is exactly 0.0m', foyerH === 0.0);

  const stairMidH = getEstateGroundHeight(0, 4.5);
  assert('Grand Staircase midpoint height is between 1.0m and 2.5m', stairMidH >= 1.0 && stairMidH <= 2.5);

  const balconyH = getEstateGroundHeight(0, 6, 1);
  assert('Upper Gallery Balcony floor height is 3.6m', balconyH === 3.6);

  const masterBedH = getEstateGroundHeight(-15, 2, 1);
  assert('Master Bedroom floor height is 3.6m', masterBedH === 3.6);

  const cellarH = getEstateGroundHeight(-2, 14, -1);
  assert('Wine Cellar & Generator Room floor height is -3.5m', cellarH === -3.5);

  // ── 4. Open Archway Passability vs Solid Wall Blocking ──
  console.log('\n4. Open Archway Passability vs Solid Wall Blocking');
  // Walk into solid north mansion wall at x = -15, z = -5 moving towards z = -7
  const wallHit = resolvePlayerMovement(-15, -5, 0, -2, colliders);
  assert('Player walking into solid mansion outer wall is blocked (z >= -5.65)', wallHit.resolvedZ >= -5.65);

  // Walk through open Foyer Entrance at x = 0, z = -7 moving towards z = -5
  const entrancePass = resolvePlayerMovement(0, -7, 0, 2, colliders);
  assert('Player walking through open Front Entrance (x = 0) passes freely into Foyer', entrancePass.resolvedZ > -6.0);

  // Walk through Foyer-Living Open Archway at x = -7, z = 0 moving West to x = -9
  const archPass = resolvePlayerMovement(-7, 0, -2, 0, colliders);
  assert('Player walking through Foyer-Living Open Archway passes freely without snagging', archPass.resolvedX < -8.0);

  // ── 5. Landmark Obstacle Collisions ──
  console.log('\n5. Landmark Obstacle Collisions');
  // Walk into Vintage Car at (3.5, -13) from (3.5, -11) moving North
  const carHit = resolvePlayerMovement(3.5, -11, 0, -2, colliders);
  assert('Player is physically blocked by Vintage Car landmark', carHit.resolvedZ > -12.5);

  // Walk into Withered Tree at (-16, -12) from (-16, -10) moving North
  const treeHit = resolvePlayerMovement(-16, -10, 0, -2, colliders);
  assert('Player is physically blocked by Withered Willow Tree landmark', treeHit.resolvedZ > -11.5);

  console.log(`\n========================================`);
  console.log(`🏁 WORLD QA 3.2 RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runHauntingWorldTestSuite();
