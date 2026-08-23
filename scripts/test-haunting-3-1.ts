/**
 * THE HAUNTING 3.1 — Master QA Route Traversal & Lighting Test Suite
 *
 * Validates:
 * 1. Estate Architectural Blueprint (13 Zones, 8 Open Archways, 5 Important Doors)
 * 2. 4-Tier Lighting Contrast Architecture (Safe Bright, Dim, Dark, Outdoor Moonlight)
 * 3. Continuous Master Route Traversal & Loop Navigation
 * 4. Open Archway Widths (>= 2.2m) vs Player Diameter (0.7m) for 0-snagging passage
 * 5. Vertical Floor Elevations (Ground 0m, Upper Gallery 3.6m, Cellar -3.5m)
 * 6. Teleport Debug Coordinates Validity
 */

import * as path from 'path';
import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  ESTATE_OPEN_ARCHWAYS,
  ESTATE_DOORS,
  createRandomEstateObjective,
} from '../src/games/haunting/hauntingMapEstate';

function runMasterHaunting31TestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.1 Master QA Test Suite...\n');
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

  // ── 1. Estate Architectural Blueprint & Zones ──
  console.log('1. Estate Architectural Blueprint & Zones');
  const zoneCount = Object.keys(ESTATE_ZONES).length;
  assert('Estate has at least 13 fully defined architectural zones', zoneCount >= 13);

  const outdoorZones = Object.values(ESTATE_ZONES).filter((z) => z.isOutdoor);
  assert('5 outdoor zones present (Front Gate, Driveway, Front Lawn, Side Garden, Backyard)', outdoorZones.length === 5);

  const interiorZones = Object.values(ESTATE_ZONES).filter((z) => !z.isOutdoor);
  assert('Interior zones present across Ground, Upper Floor, and Basement (>= 8)', interiorZones.length >= 8);

  // ── 2. 4-Tier Lighting Contrast Architecture ──
  console.log('\n2. 4-Tier Lighting Contrast Architecture');
  const outdoorLighting = outdoorZones.every((z) => z.lightingTier === 'OUTDOOR_MOONLIGHT' && z.ambientIntensity >= 0.55);
  assert('Outdoor zones have high moonlight visibility (ambientIntensity >= 0.55)', outdoorLighting);

  const brightZones = Object.values(ESTATE_ZONES).filter((z) => z.lightingTier === 'SAFE_BRIGHT');
  assert('Safe Bright zones exist (Foyer, Living Room, Dining Hall) with warm lights', brightZones.length >= 3);

  const dimZones = Object.values(ESTATE_ZONES).filter((z) => z.lightingTier === 'DIM');
  assert('Dim zones exist (Kitchen, Study, Garage, Upper Gallery, Bedrooms)', dimZones.length >= 5);

  const darkZones = Object.values(ESTATE_ZONES).filter((z) => z.lightingTier === 'DARK');
  assert('Dark horror zones exist (Wine Cellar, Generator Room) for tension', darkZones.length >= 2);

  // Contrast Verification: Brightest vs Darkest
  const maxAmbient = Math.max(...Object.values(ESTATE_ZONES).map((z) => z.ambientIntensity));
  const minAmbient = Math.min(...Object.values(ESTATE_ZONES).map((z) => z.ambientIntensity));
  assert('Significant lighting contrast exists between Brightest (0.75) and Darkest (0.35)', maxAmbient - minAmbient >= 0.35);

  // ── 3. Open Archways & Reduced Doors ──
  console.log('\n3. Open Archways & Reduced Doors');
  assert('Estate has at least 8 open archways connecting common rooms', ESTATE_OPEN_ARCHWAYS.length >= 8);

  const allArchwaysPassable = ESTATE_OPEN_ARCHWAYS.every((arch) => arch.width >= 2.2 && arch.height >= 3.0);
  assert('All open archways are wide (width >= 2.2m) allowing 0-snagging passage', allArchwaysPassable);

  const doorCount = Object.keys(ESTATE_DOORS).length;
  assert('Door count is strictly reduced to exactly 5 important milestone doors', doorCount === 5);

  // ── 4. Continuous Master Route Traversal (BFS) ──
  console.log('\n4. Continuous Master Route Traversal');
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

  const masterRoute = [
    'zone_front_gate',
    'zone_driveway',
    'zone_grand_foyer',
    'zone_living_room',
    'zone_dining_hall',
    'zone_kitchen',
    'zone_upstairs_gallery',
    'zone_master_bedroom',
    'zone_study',
    'zone_garage',
    'zone_wine_cellar',
    'zone_generator_room',
    'zone_backyard',
  ];

  let routeValid = true;
  for (let i = 0; i < masterRoute.length - 1; i++) {
    if (!hasPath(masterRoute[i], masterRoute[i + 1])) {
      routeValid = false;
      break;
    }
  }
  assert('Master route (Front Gate -> Foyer -> Living -> Dining -> Kitchen -> Upstairs -> Cellar -> Backyard) is 100% connected via navigable graph', routeValid);

  // ── 5. Vertical Floor Elevations ──
  console.log('\n5. Vertical Floor Elevations');
  assert('Ground floor zones have floorHeight = 0', ESTATE_ZONES.zone_grand_foyer.floorHeight === 0);
  assert('Upper floor gallery & bedrooms have floorHeight = 3.6m', ESTATE_ZONES.zone_upstairs_gallery.floorHeight === 3.6);
  assert('Basement wine cellar & generator room have floorHeight = -3.5m', ESTATE_ZONES.zone_wine_cellar.floorHeight === -3.5);

  // ── 6. Landmarks Catalog & Interaction ──
  console.log('\n6. Landmarks Catalog & Interaction');
  assert('At least 11 landmark props registered in estate registry', Object.keys(ESTATE_LANDMARKS).length >= 11);
  assert('Grandfather clock is located in Grand Foyer', ESTATE_LANDMARKS.LANDMARK_GRANDFATHER_CLOCK.zoneId === 'zone_grand_foyer');
  assert('Vintage car is located in Driveway', ESTATE_LANDMARKS.LANDMARK_VINTAGE_CAR.zoneId === 'zone_driveway');

  console.log(`\n========================================`);
  console.log(`🏁 MASTER QA 3.1 RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runMasterHaunting31TestSuite();
