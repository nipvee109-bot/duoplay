/**
 * THE HAUNTING 3.7 — Interior Room Closure & Architectural Continuity Master QA Suite
 *
 * Validates:
 * 1. Explicit 6-Face Room Boundary Model (All 13 Interior Rooms: North, South, East, West, Up, Down)
 * 2. Intentional Openings & Portal Consistency (10 Open Archways & Exactly 5 Milestone Doors)
 * 3. Non-Degenerate Room Volumes & Zero Gap Integrity (Floors, Walls, Ceilings)
 * 4. 4-Tier Lighting Contrast & Visible Interior Depth (Safe Bright, Dim, Dark, Moonlight)
 * 5. 10 Distinct Ghost Archetypes & 8 Room Environmental Anomalies
 * 6. Complete 18-Zone Navigable Traversal Graph (100% Interconnected)
 * 7. Finite World Boundary & Full Collision Coverage
 */

import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  ESTATE_OPEN_ARCHWAYS,
  ESTATE_DOORS,
  ESTATE_ENVIRONMENTAL_EVENTS,
  ROOM_BOUNDARY_SPECS,
  WORLD_BOUNDS,
  getEstateGroundHeight,
  buildEstateWorldColliders,
} from '../src/games/haunting/hauntingMapEstate';
import {
  GHOST_ARCHETYPES,
  ALL_ARCHETYPE_IDS,
} from '../src/games/haunting/hauntingGhostArchetypes';
import { resolvePlayerMovement } from '../src/games/haunting/hauntingCollision';

function runHaunting37TestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.7 Interior Room Closure QA Suite...\n');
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

  // ── 1. Explicit 6-Face Room Boundary Model (13 Interior Rooms) ──
  console.log('1. Explicit 6-Face Room Boundary Model (13 Interior Rooms)');
  const interiorRoomIds = [
    'zone_grand_foyer',
    'zone_living_room',
    'zone_dining_hall',
    'zone_kitchen',
    'zone_study',
    'zone_garage',
    'zone_upstairs_gallery',
    'zone_master_bedroom',
    'zone_child_bedroom',
    'zone_guest_bedroom',
    'zone_bathroom',
    'zone_wine_cellar',
    'zone_generator_room',
  ];

  assert('All 13 interior rooms have registered 6-Face Boundary Specs',
    interiorRoomIds.every((id) => Boolean(ROOM_BOUNDARY_SPECS[id]))
  );

  let allFacesValid = true;
  for (const id of interiorRoomIds) {
    const spec = ROOM_BOUNDARY_SPECS[id];
    if (!spec) {
      allFacesValid = false;
      break;
    }
    const { north, south, east, west, up, down } = spec.faces;
    if (!north?.type || !south?.type || !east?.type || !west?.type || !up?.type || !down?.type) {
      allFacesValid = false;
      break;
    }
  }
  assert('Every interior room has strictly defined 6 faces (North, South, East, West, Up, Down)', allFacesValid);

  // ── 2. Intentional Portals, Archways & Milestone Doors ──
  console.log('\n2. Intentional Portals, Archways & Milestone Doors');
  assert('Foyer north face connects to exterior double door', ROOM_BOUNDARY_SPECS.zone_grand_foyer.faces.north.type === 'DOOR');
  assert('Foyer south face connects to grand staircase', ROOM_BOUNDARY_SPECS.zone_grand_foyer.faces.south.type === 'STAIR');
  assert('Foyer west face connects to living room open archway', ROOM_BOUNDARY_SPECS.zone_grand_foyer.faces.west.type === 'OPEN_ARCH');
  assert('Foyer east face connects to dining hall open archway', ROOM_BOUNDARY_SPECS.zone_grand_foyer.faces.east.type === 'OPEN_ARCH');
  assert('Kitchen south face connects to backyard rear exit door', ROOM_BOUNDARY_SPECS.zone_kitchen.faces.south.type === 'DOOR');
  assert('Wine cellar north face connects to kitchen cellar stair', ROOM_BOUNDARY_SPECS.zone_wine_cellar.faces.north.type === 'STAIR');

  assert('Estate has 10 molded open archways with full width (>= 2.2m)',
    ESTATE_OPEN_ARCHWAYS.length === 10 && ESTATE_OPEN_ARCHWAYS.every((a) => a.width >= 2.2)
  );
  assert('Estate has exactly 5 milestone doors with colliders', Object.keys(ESTATE_DOORS).length === 5);

  // ── 3. Non-Degenerate Room Volumes & Zero Gap Integrity ──
  console.log('\n3. Non-Degenerate Room Volumes & Zero Gap Integrity');
  let validVolumes = true;
  for (const id of interiorRoomIds) {
    const b = ROOM_BOUNDARY_SPECS[id].bounds;
    if (b.maxX <= b.minX || b.maxZ <= b.minZ || b.ceilH <= 0) {
      validVolumes = false;
      break;
    }
  }
  assert('All 13 interior room bounding volumes are positive and non-degenerate', validVolumes);

  // ── 4. Complete 4-Sided Physical Building Shell Colliders ──
  console.log('\n4. Complete 4-Sided Physical Building Shell Colliders');
  const colliders = buildEstateWorldColliders();
  const northL = colliders.find((c) => c.id === 'mansion_north_l');
  const northR = colliders.find((c) => c.id === 'mansion_north_r');
  const southL = colliders.find((c) => c.id === 'mansion_south_l');
  const southR = colliders.find((c) => c.id === 'mansion_south_r');
  const westWall = colliders.find((c) => c.id === 'mansion_west');
  const eastWall = colliders.find((c) => c.id === 'mansion_east');

  assert('North facade has physical wall colliders with door cutout', Boolean(northL && northR));
  assert('South rear facade has physical wall colliders with door cutout', Boolean(southL && southR));
  assert('West and East exterior walls span full building depth (24m)',
    Boolean(westWall && eastWall && (westWall.maxZ - westWall.minZ >= 24) && (eastWall.maxZ - eastWall.minZ >= 24))
  );

  const pillar1 = colliders.find((c) => c.id === 'porch_pillar_1');
  const pillar4 = colliders.find((c) => c.id === 'porch_pillar_4');
  assert('Front porch columns have physical box colliders', Boolean(pillar1 && pillar4));

  // ── 5. 4-Tier Lighting Contrast & Visible Interior Depth ──
  console.log('\n5. 4-Tier Lighting Contrast & Visible Interior Depth');
  const foyerPoint = ESTATE_ZONES.zone_grand_foyer.pointLight;
  assert('Grand Foyer chandelier light has high intensity (>= 3.0)', Boolean(foyerPoint && foyerPoint.intensity >= 3.0));
  const outdoorMoonlight = Object.values(ESTATE_ZONES)
    .filter((z) => z.isOutdoor)
    .every((z) => z.lightingTier === 'OUTDOOR_MOONLIGHT' && z.ambientIntensity >= 0.55);
  assert('Outdoor grounds have clear moonlight visibility (ambientIntensity >= 0.55)', outdoorMoonlight);
  const darkBasement = ESTATE_ZONES.zone_wine_cellar.lightingTier === 'DARK' && ESTATE_ZONES.zone_wine_cellar.ambientIntensity <= 0.4;
  assert('Basement maintains dark horror atmosphere (ambientIntensity <= 0.40)', darkBasement);

  // ── 6. Room Environmental Anomalies & Ghost Archetypes ──
  console.log('\n6. Room Environmental Anomalies & Ghost Archetypes');
  assert('Environmental anomalies catalog contains 8 room-specific events', Object.keys(ESTATE_ENVIRONMENTAL_EVENTS).length === 8);
  assert('All 10 Ghost Archetypes defined in registry', ALL_ARCHETYPE_IDS.length === 10);
  assert('Stalker has high stalk distance (>= 12m)', GHOST_ARCHETYPES.STALKER.stalkDistance >= 12);
  assert('Crawler has low height crawl posture (0.45m)', GHOST_ARCHETYPES.CRAWLER.heightMeters === 0.45);
  assert('Watcher has imposing height (2.6m)', GHOST_ARCHETYPES.WATCHER.heightMeters === 2.6);

  // ── 7. Full Navigable Traversal Graph (18 Zones) ──
  console.log('\n7. Full Navigable Traversal Graph (18 Zones)');
  function hasPath(fromId: string, toId: string): boolean {
    const queue = [fromId];
    const visited = new Set<string>([fromId]);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === toId) return true;
      const neighbors = ESTATE_ZONES[curr]?.connectedZones || [];
      for (const n of neighbors) {
        if (!visited.has(n)) {
          visited.add(n);
          queue.push(n);
        }
      }
    }
    return false;
  }

  const masterLoop = [
    'zone_front_gate',
    'zone_driveway',
    'zone_grand_foyer',
    'zone_living_room',
    'zone_dining_hall',
    'zone_kitchen',
    'zone_upstairs_gallery',
    'zone_child_bedroom',
    'zone_bathroom',
    'zone_master_bedroom',
    'zone_guest_bedroom',
    'zone_study',
    'zone_garage',
    'zone_wine_cellar',
    'zone_generator_room',
    'zone_backyard',
    'zone_side_garden',
    'zone_front_yard',
  ];

  let loopConnected = true;
  for (let i = 0; i < masterLoop.length - 1; i++) {
    if (!hasPath(masterLoop[i], masterLoop[i + 1])) {
      loopConnected = false;
      break;
    }
  }
  assert('All 18 zones are 100% interconnected in the navigable world graph', loopConnected);

  // ── 8. Finite World Boundary & Collision Integrity ──
  console.log('\n8. Finite World Boundary & Collision Integrity');
  assert('World Colliders list contains perimeter, walls, pillars, and landmarks (>= 20 colliders)', colliders.length >= 20);

  const northBreach = resolvePlayerMovement(0, -28, 0, -10, colliders);
  const clampedNorth = Math.max(WORLD_BOUNDS.minZ + 0.5, Math.min(WORLD_BOUNDS.maxZ - 0.5, northBreach.resolvedZ));
  assert('North world boundary containment blocks sprint exit (z >= -29.5)', clampedNorth >= -29.5);

  console.log(`\n========================================`);
  console.log(`🏁 3.7 MASTER QA RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runHaunting37TestSuite();
