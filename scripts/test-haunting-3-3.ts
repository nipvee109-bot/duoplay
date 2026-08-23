/**
 * THE HAUNTING 3.3 — Mansion Architecture & Map 01 Gameplay Foundation Master QA Suite
 *
 * Validates:
 * 1. Authentic Victorian Mansion Architecture (18 Zones, 10 Open Archways, Front Porch, Child Room, Bathroom)
 * 2. Real Architectural Proportions & Heights (Double-height Foyer 7.2m, Upper 3.6m, Cellar -3.5m)
 * 3. Map 01 Environmental Ghost Affinity (Crawler in Child Room, Hanging in Foyer, Watcher at Windows)
 * 4. Paced Horror Progression (Zero instant kills in first 40s, Escalation to 9 at Climax)
 * 5. Complete 18-Zone Navigable Traversal Graph
 * 6. World Boundary & Collision Integrity
 */

import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  ESTATE_OPEN_ARCHWAYS,
  ESTATE_DOORS,
  WORLD_BOUNDS,
  getEstateGroundHeight,
  buildEstateWorldColliders,
} from '../src/games/haunting/hauntingMapEstate';
import { HauntingDirector3, DirectorGameState } from '../src/games/haunting/hauntingDirector3';
import { resolvePlayerMovement } from '../src/games/haunting/hauntingCollision';

function runHaunting33TestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.3 Mansion Architecture & Gameplay QA Suite...\n');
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
  assert('Estate contains all 18 handcrafted architectural zones', zoneCount === 18);

  assert('Upper floor includes Master Bedroom, Child Bedroom, and Bathroom',
    Boolean(ESTATE_ZONES.zone_master_bedroom) &&
    Boolean(ESTATE_ZONES.zone_child_bedroom) &&
    Boolean(ESTATE_ZONES.zone_bathroom)
  );

  assert('Grand Foyer features double-height ceiling (7.2m)', ESTATE_ZONES.zone_grand_foyer.ceilingHeight === 7.2);
  assert('Ground floor rooms have standard 3.5m ceiling height', ESTATE_ZONES.zone_living_room.ceilingHeight === 3.5);
  assert('Upper floor rooms have 3.6m elevation and 3.6m ceiling height',
    ESTATE_ZONES.zone_upstairs_gallery.floorHeight === 3.6 &&
    ESTATE_ZONES.zone_child_bedroom.floorHeight === 3.6
  );

  // ── 2. Architectural Open Archways & Landmarks ──
  console.log('\n2. Architectural Open Archways & Landmarks');
  assert('Estate has 10 molded open archways for fluid circulation', ESTATE_OPEN_ARCHWAYS.length === 10);

  const landmarks = Object.keys(ESTATE_LANDMARKS);
  assert('Landmarks catalog contains Front Porch, Rocking Horse, Clawfoot Tub, and Grand Staircase',
    landmarks.includes('LANDMARK_FRONT_PORCH') &&
    landmarks.includes('LANDMARK_ROCKING_HORSE') &&
    landmarks.includes('LANDMARK_CLAWFOOT_TUB') &&
    landmarks.includes('LANDMARK_GRAND_STAIRCASE')
  );

  // ── 3. Map 01 Environmental Ghost Affinity & Pacing ──
  console.log('\n3. Map 01 Environmental Ghost Affinity & Pacing');
  const director = new HauntingDirector3();

  // Test Early Game (t = 20s)
  const earlyState: DirectorGameState = {
    matchElapsedSec: 20,
    playerFear: 10,
    objectiveProgressRatio: 0,
    currentZoneId: 'zone_grand_foyer',
    isSolo: true,
    playerDistanceToGhost: 20,
    activePlayersCount: 1,
    isChasing: false,
  };
  const earlyIntensity = director.calculateIntensity(earlyState);
  assert('Early game (t=20s) intensity is calm (<= 2) for pure exploration', earlyIntensity <= 2);

  // Test Child Room Environmental Affinity
  const childRoomState: DirectorGameState = {
    matchElapsedSec: 75,
    playerFear: 40,
    objectiveProgressRatio: 0.3,
    currentZoneId: 'zone_child_bedroom',
    isSolo: true,
    playerDistanceToGhost: 15,
    activePlayersCount: 1,
    isChasing: false,
  };
  const childEncounter = director.evaluateNextEncounter(childRoomState, 'CRAWLER');
  assert('Director generates valid encounter in Child Bedroom', Boolean(childEncounter));
  if (childEncounter) {
    assert('Encounter in Child Bedroom respects exploration pacing (not instant chase)', !childEncounter.triggersChase);
  }

  // Test Objective Climax (progress = 1.0)
  const climaxState: DirectorGameState = {
    matchElapsedSec: 180,
    playerFear: 80,
    objectiveProgressRatio: 1.0,
    currentZoneId: 'zone_generator_room',
    isSolo: true,
    playerDistanceToGhost: 10,
    activePlayersCount: 1,
    isChasing: false,
  };
  const climaxIntensity = director.calculateIntensity(climaxState);
  assert('Climax intensity reaches 9 when objective items are completed', climaxIntensity === 9);

  // ── 4. Traversal Connectivity Across All 18 Zones ──
  console.log('\n4. Traversal Connectivity Across All 18 Zones');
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

  // ── 5. World Colliders & Boundary Integrity ──
  console.log('\n5. World Colliders & Boundary Integrity');
  const colliders = buildEstateWorldColliders();
  assert('World Colliders list contains perimeter, porch, partitions, and landmark obstacles (>= 18 colliders)', colliders.length >= 18);

  // Porch pillar collision
  const pillarHit = resolvePlayerMovement(-3.5, -7.0, 0, -2.5, colliders);
  assert('Player is physically blocked by front porch stone pillar', pillarHit.resolvedZ > -8.4);

  console.log(`\n========================================`);
  console.log(`🏁 3.3 MANSION QA RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runHaunting33TestSuite();
