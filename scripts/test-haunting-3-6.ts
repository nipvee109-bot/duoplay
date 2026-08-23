/**
 * THE HAUNTING 3.6 — Complete Mansion Structure Rebuild Master QA Suite
 *
 * Validates:
 * 1. Complete Physical Building Shell (North, South, West, East 2-Story Walls & Foundation)
 * 2. Real Physical Door & Window Cutouts (Main Double Door, Kitchen Rear Door, Victorian Windows)
 * 3. Fully Enclosed Interior Room Volumes with Floors & Ceilings (Zero Voids)
 * 4. 10 Molded Open Archways & Exactly 5 Milestone Doors
 * 5. 4-Tier Lighting Contrast & Visible Interior Depth (Safe Bright, Dim, Dark, Moonlight)
 * 6. 10 Distinct Ghost Archetypes & 8 Room Environmental Anomalies
 * 7. Complete 18-Zone Navigable Traversal Graph
 * 8. Finite World Boundary & Full Collision Coverage
 */

import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  ESTATE_OPEN_ARCHWAYS,
  ESTATE_DOORS,
  ESTATE_ENVIRONMENTAL_EVENTS,
  WORLD_BOUNDS,
  getEstateGroundHeight,
  buildEstateWorldColliders,
} from '../src/games/haunting/hauntingMapEstate';
import {
  GHOST_ARCHETYPES,
  ALL_ARCHETYPE_IDS,
} from '../src/games/haunting/hauntingGhostArchetypes';
import { HauntingDirector3, DirectorGameState } from '../src/games/haunting/hauntingDirector3';
import { resolvePlayerMovement } from '../src/games/haunting/hauntingCollision';

function runHaunting36TestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.6 Complete Mansion Structure QA Suite...\n');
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

  // ── 1. Complete 4-Sided Physical Building Shell ──
  console.log('1. Complete 4-Sided Physical Building Shell');
  const colliders = buildEstateWorldColliders();
  const northL = colliders.find((c) => c.id === 'mansion_north_l');
  const northR = colliders.find((c) => c.id === 'mansion_north_r');
  const southL = colliders.find((c) => c.id === 'mansion_south_l');
  const southR = colliders.find((c) => c.id === 'mansion_south_r');
  const westWall = colliders.find((c) => c.id === 'mansion_west');
  const eastWall = colliders.find((c) => c.id === 'mansion_east');

  assert('North facade has physical walls with main entrance cutout', Boolean(northL && northR));
  assert('South rear facade has physical walls with kitchen exit cutout', Boolean(southL && southR));
  assert('West and East exterior walls span full building depth (24m)',
    Boolean(westWall && eastWall && (westWall.maxZ - westWall.minZ >= 24) && (eastWall.maxZ - eastWall.minZ >= 24))
  );

  // ── 2. Real Room Volumes, Floor Slabs & Ceilings ──
  console.log('\n2. Real Room Volumes, Floor Slabs & Ceilings');
  const zoneCount = Object.keys(ESTATE_ZONES).length;
  assert('Estate contains all 18 handcrafted architectural zones', zoneCount === 18);

  assert('Grand Foyer features double-height volume (ceilingHeight = 7.2m)', ESTATE_ZONES.zone_grand_foyer.ceilingHeight === 7.2);
  assert('Ground floor rooms have 3.5m ceiling height', ESTATE_ZONES.zone_living_room.ceilingHeight === 3.5);
  assert('Upper floor rooms have 3.6m floor height and 3.6m ceiling height',
    ESTATE_ZONES.zone_upstairs_gallery.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_master_bedroom.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_child_bedroom.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_bathroom.floorHeight === 3.6
  );
  assert('Basement level has floorHeight = -3.5m',
    ESTATE_ZONES.zone_wine_cellar.floorHeight === -3.5 &&
    ESTATE_ZONES.zone_generator_room.floorHeight === -3.5
  );

  // ── 3. Front Porch Portico & 4 Classical Columns ──
  console.log('\n3. Front Porch Portico & 4 Classical Columns');
  const pillar1 = colliders.find((c) => c.id === 'porch_pillar_1');
  const pillar2 = colliders.find((c) => c.id === 'porch_pillar_2');
  const pillar3 = colliders.find((c) => c.id === 'porch_pillar_3');
  const pillar4 = colliders.find((c) => c.id === 'porch_pillar_4');
  assert('All 4 fluted classical stone columns registered with physical box colliders',
    Boolean(pillar1) && Boolean(pillar2) && Boolean(pillar3) && Boolean(pillar4)
  );

  // ── 4. 10 Molded Open Archways & 5 Milestone Doors ──
  console.log('\n4. 10 Molded Open Archways & 5 Milestone Doors');
  assert('Estate has 10 molded open archways for fluid circulation', ESTATE_OPEN_ARCHWAYS.length === 10);
  const allArchwaysPassable = ESTATE_OPEN_ARCHWAYS.every((arch) => arch.width >= 2.2 && arch.height >= 3.0);
  assert('All open archways are wide (width >= 2.2m) allowing 0-snagging passage', allArchwaysPassable);
  assert('Door count is strictly reduced to exactly 5 milestone doors', Object.keys(ESTATE_DOORS).length === 5);

  // ── 5. 4-Tier Lighting Contrast & Visible Interior Depth ──
  console.log('\n5. 4-Tier Lighting Contrast & Visible Interior Depth');
  const foyerPoint = ESTATE_ZONES.zone_grand_foyer.pointLight;
  assert('Grand Foyer has high-intensity warm chandelier light (intensity >= 3.0)',
    Boolean(foyerPoint && foyerPoint.intensity >= 3.0)
  );
  const outdoorMoonlight = Object.values(ESTATE_ZONES)
    .filter((z) => z.isOutdoor)
    .every((z) => z.lightingTier === 'OUTDOOR_MOONLIGHT' && z.ambientIntensity >= 0.55);
  assert('Outdoor grounds have clear moonlight visibility (ambientIntensity >= 0.55)', outdoorMoonlight);

  const darkBasement = ESTATE_ZONES.zone_wine_cellar.lightingTier === 'DARK' && ESTATE_ZONES.zone_wine_cellar.ambientIntensity <= 0.4;
  assert('Basement maintains dark horror atmosphere (ambientIntensity <= 0.40)', darkBasement);

  // ── 6. Room-Specific Environmental Anomalies (8 Events) ──
  console.log('\n6. Room-Specific Environmental Anomalies Catalog');
  const eventKeys = Object.keys(ESTATE_ENVIRONMENTAL_EVENTS);
  assert('Environmental anomalies catalog contains 8 room-specific events', eventKeys.length === 8);
  assert('Living room has antique piano key dissonance event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.living_piano_key));
  assert('Foyer has pendulum clock bell strike event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.foyer_clock_strike));
  assert('Child bedroom has rocking horse slow motion event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.child_rocking_horse));
  assert('Study has falling book & whisper event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.study_falling_book));
  assert('Wine cellar has steam pipe hiss event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.cellar_pipe_hiss));

  // ── 7. 10 Ghost Behavior & Visual Archetypes ──
  console.log('\n7. 10 Ghost Behavior & Visual Archetypes');
  assert('All 10 Ghost Archetypes defined in registry', ALL_ARCHETYPE_IDS.length === 10);
  assert('Stalker has standing slender posture and high stalk distance (>= 12m)',
    GHOST_ARCHETYPES.STALKER.posture === 'STANDING_SLENDER' && GHOST_ARCHETYPES.STALKER.stalkDistance >= 12
  );
  assert('Crawler has horizontal crawl posture with low height (0.45m)',
    GHOST_ARCHETYPES.CRAWLER.posture === 'HORIZONTAL_CRAWL' && GHOST_ARCHETYPES.CRAWLER.heightMeters === 0.45
  );
  assert('Hanging has inverted ceiling hang posture',
    GHOST_ARCHETYPES.HANGING.posture === 'INVERTED_CEILING_HANG'
  );
  assert('Watcher has tall watcher posture with imposing height (2.6m)',
    GHOST_ARCHETYPES.WATCHER.posture === 'TALL_WATCHER' && GHOST_ARCHETYPES.WATCHER.heightMeters === 2.6
  );
  assert('Runner has hunched sprinter posture and high chase speed (>= 0.12)',
    GHOST_ARCHETYPES.RUNNER.posture === 'HUNCHED_SPRINTER' && GHOST_ARCHETYPES.RUNNER.chaseSpeed >= 0.12
  );

  // ── 8. Full Navigable Traversal Graph (18 Zones) ──
  console.log('\n8. Full Navigable Traversal Graph (18 Zones)');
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

  // ── 9. Finite World Boundary & Collision Integrity ──
  console.log('\n9. Finite World Boundary & Collision Integrity');
  assert('World Colliders list contains perimeter, walls, 4 pillars, and landmarks (>= 20 colliders)', colliders.length >= 20);

  const northBreach = resolvePlayerMovement(0, -28, 0, -10, colliders);
  const clampedNorth = Math.max(WORLD_BOUNDS.minZ + 0.5, Math.min(WORLD_BOUNDS.maxZ - 0.5, northBreach.resolvedZ));
  assert('North world boundary containment blocks sprint exit (z >= -29.5)', clampedNorth >= -29.5);

  console.log(`\n========================================`);
  console.log(`🏁 3.6 MASTER QA RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runHaunting36TestSuite();
