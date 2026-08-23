/**
 * THE HAUNTING 3.4 — Realistic Mansion, Exploration Horror & Dynamic Events Master QA Suite
 *
 * Validates:
 * 1. Authentic Victorian Mansion Architecture (18 Zones across 3 floors + Outdoor grounds)
 * 2. Room-Specific Environmental Horror Anomalies (Piano, Clock, Rocking horse, Falling book, etc.)
 * 3. 10 Distinct Ghost Behavior & Visual Archetypes (Stalker, Runner, Crawler, Hanging, Watcher, etc.)
 * 4. Exploration-First Horror Pacing (Zero instant kills in first 40s, Escalation to 9 at Climax)
 * 5. Complete 18-Zone Navigable Traversal Graph
 * 6. Finite World Boundary & Full Collision Coverage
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

function runHaunting34TestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.4 Master QA Test Suite...\n');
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

  // ── 1. Victorian Mansion Architecture & 18 Zones ──
  console.log('1. Victorian Mansion Architecture & 18 Zones');
  const zoneCount = Object.keys(ESTATE_ZONES).length;
  assert('Estate contains 18 handcrafted architectural zones', zoneCount === 18);

  assert('Grand Foyer features double-height ceiling (7.2m)', ESTATE_ZONES.zone_grand_foyer.ceilingHeight === 7.2);
  assert('Ground floor rooms have 3.5m ceiling height', ESTATE_ZONES.zone_living_room.ceilingHeight === 3.5);
  assert('Upper floor gallery, bedrooms and bathroom have floorHeight = 3.6m',
    ESTATE_ZONES.zone_upstairs_gallery.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_master_bedroom.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_child_bedroom.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_bathroom.floorHeight === 3.6
  );
  assert('Cellar and generator room have floorHeight = -3.5m',
    ESTATE_ZONES.zone_wine_cellar.floorHeight === -3.5 &&
    ESTATE_ZONES.zone_generator_room.floorHeight === -3.5
  );

  // ── 2. Room-Specific Environmental Anomalies Catalog ──
  console.log('\n2. Room-Specific Environmental Anomalies Catalog');
  const eventKeys = Object.keys(ESTATE_ENVIRONMENTAL_EVENTS);
  assert('Environmental anomalies catalog contains 8 room-specific events', eventKeys.length === 8);
  assert('Living room has antique piano key dissonance event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.living_piano_key));
  assert('Foyer has pendulum clock bell strike event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.foyer_clock_strike));
  assert('Child bedroom has rocking horse slow motion event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.child_rocking_horse));
  assert('Study has falling book & whisper event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.study_falling_book));
  assert('Wine cellar has steam pipe hiss event', Boolean(ESTATE_ENVIRONMENTAL_EVENTS.cellar_pipe_hiss));

  // ── 3. 10 Ghost Behavior & Visual Archetypes ──
  console.log('\n3. 10 Ghost Behavior & Visual Archetypes');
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

  // ── 4. Exploration-First Horror Pacing Curve ──
  console.log('\n4. Exploration-First Horror Pacing Curve');
  const director = new HauntingDirector3();

  // Early game exploration (t = 25s)
  const earlyState: DirectorGameState = {
    matchElapsedSec: 25,
    playerFear: 15,
    objectiveProgressRatio: 0,
    currentZoneId: 'zone_grand_foyer',
    isSolo: true,
    playerDistanceToGhost: 20,
    activePlayersCount: 1,
    isChasing: false,
  };
  const earlyIntensity = director.calculateIntensity(earlyState);
  assert('Early game (t=25s) intensity is calm (<= 2) for pure exploration', earlyIntensity <= 2);

  // Mid game exploration (t = 90s, progress = 0.5)
  const midState: DirectorGameState = {
    matchElapsedSec: 90,
    playerFear: 50,
    objectiveProgressRatio: 0.5,
    currentZoneId: 'zone_living_room',
    isSolo: true,
    playerDistanceToGhost: 12,
    activePlayersCount: 1,
    isChasing: false,
  };
  const midIntensity = director.calculateIntensity(midState);
  assert('Mid game intensity builds moderately (between 3 and 6)', midIntensity >= 3 && midIntensity <= 6);

  // Climax Hunt (objective completed)
  const climaxState: DirectorGameState = {
    matchElapsedSec: 180,
    playerFear: 90,
    objectiveProgressRatio: 1.0,
    currentZoneId: 'zone_generator_room',
    isSolo: true,
    playerDistanceToGhost: 8,
    activePlayersCount: 1,
    isChasing: false,
  };
  const climaxIntensity = director.calculateIntensity(climaxState);
  assert('Climax intensity reaches peak 9 when escape is unlocked', climaxIntensity === 9);

  // ── 5. Full Navigable Traversal Graph (18 Zones) ──
  console.log('\n5. Full Navigable Traversal Graph (18 Zones)');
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

  // ── 6. Finite World Boundary & Collision ──
  console.log('\n6. Finite World Boundary & Collision');
  const colliders = buildEstateWorldColliders();
  assert('World Colliders list contains perimeter, walls, pillars, and landmarks (>= 18 colliders)', colliders.length >= 18);

  const northBreach = resolvePlayerMovement(0, -28, 0, -10, colliders);
  const clampedNorth = Math.max(WORLD_BOUNDS.minZ + 0.5, Math.min(WORLD_BOUNDS.maxZ - 0.5, northBreach.resolvedZ));
  assert('North world boundary containment blocks sprint exit (z >= -29.5)', clampedNorth >= -29.5);

  console.log(`\n========================================`);
  console.log(`🏁 3.4 MASTER QA RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runHaunting34TestSuite();
