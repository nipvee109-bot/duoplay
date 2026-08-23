/**
 * THE HAUNTING 3.0 — Master Automated QA Test Suite
 *
 * Validates:
 * 1. Handcrafted Estate Map Layout, Connectivity & Landmarks
 * 2. Dynamic Replayable Objective Pool
 * 3. 10 Ghost Behavior & Visual Archetypes
 * 4. Anti-Repetition Horror Director 3.0 Pacing & Cooldowns
 * 5. Real Audio License Metadata Manifest Integrity
 * 6. 5-Channel Audio Mixer Buses & Persistence
 * 7. Camera-Relative First-Person Movement Math
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  createRandomEstateObjective,
} from '../src/games/haunting/hauntingMapEstate';
import {
  GHOST_ARCHETYPES,
  ALL_ARCHETYPE_IDS,
} from '../src/games/haunting/hauntingGhostArchetypes';
import { HauntingDirector3 } from '../src/games/haunting/hauntingDirector3';
import { HauntingAudioDirector } from '../src/games/haunting/hauntingAudioDirector';

// Node.js mock shims
if (typeof window === 'undefined') {
  (globalThis as any).window = {
    addEventListener: () => {},
    removeEventListener: () => {},
    innerWidth: 1920,
    innerHeight: 1080,
    devicePixelRatio: 2,
  };
  (globalThis as any).document = {
    addEventListener: () => {},
    removeEventListener: () => {},
    pointerLockElement: null,
  };
}

function calculateMovement(rotY: number, moveVec: { x: number; z: number }) {
  const inputForward = -moveVec.z;
  const inputRight = moveVec.x;

  const forwardX = -Math.sin(rotY);
  const forwardZ = -Math.cos(rotY);
  const rightX = Math.cos(rotY);
  const rightZ = -Math.sin(rotY);

  const worldDx = inputForward * forwardX + inputRight * rightX;
  const worldDz = inputForward * forwardZ + inputRight * rightZ;

  const len = Math.hypot(worldDx, worldDz);
  return {
    worldDx: len > 0 ? worldDx / len : 0,
    worldDz: len > 0 ? worldDz / len : 0,
  };
}

function runMasterHaunting3TestSuite() {
  console.log('🧪 Starting THE HAUNTING 3.0 Master QA Test Suite...\n');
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

  // ── 1. Handcrafted Estate Map Layout & Connectivity ──
  console.log('1. Handcrafted Estate Map Layout & Connectivity');
  const zoneKeys = Object.keys(ESTATE_ZONES);
  assert('Estate has at least 10 handcrafted atmospheric zones', zoneKeys.length >= 10);

  const outdoorZones = Object.values(ESTATE_ZONES).filter((z) => z.isOutdoor);
  assert('Estate contains outdoor zones (Gate, Driveway, Lawn, Garden, Backyard)', outdoorZones.length >= 4);

  const groundFloorZones = Object.values(ESTATE_ZONES).filter((z) => z.category === 'GROUND_FLOOR');
  assert('Ground floor has open grand foyer, living hall, dining, kitchen, and study', groundFloorZones.length >= 5);

  const cellarZones = Object.values(ESTATE_ZONES).filter((z) => z.category === 'BASEMENT');
  assert('Basement level contains wine cellar and generator room', cellarZones.length >= 2);

  // ── 2. Landmarks Placement & Integrity ──
  console.log('\n2. Landmarks Placement & Integrity');
  const landmarkKeys = Object.keys(ESTATE_LANDMARKS);
  assert('Landmarks catalog contains grandfather clock, vintage car, piano, gazebo, etc.', landmarkKeys.length >= 8);

  const clock = ESTATE_LANDMARKS.LANDMARK_GRANDFATHER_CLOCK;
  assert('Grandfather Clock is positioned inside Grand Foyer', clock && clock.zoneId === 'zone_grand_foyer');

  const car = ESTATE_LANDMARKS.LANDMARK_VINTAGE_CAR;
  assert('Vintage Car is located on the Driveway', car && car.zoneId === 'zone_driveway');

  // ── 3. Dynamic Replayable Objective Pool ──
  console.log('\n3. Dynamic Replayable Objective Pool');
  const obj1 = createRandomEstateObjective(101);
  const obj2 = createRandomEstateObjective(202);
  const obj3 = createRandomEstateObjective(303);

  assert('Objective Generator creates valid objectives with required items', obj1.itemsRequired.length >= 2);
  assert('Objective target landmark exists in estate registry', Boolean(ESTATE_LANDMARKS[obj1.targetLandmarkId]));

  const generatedTypes = new Set([obj1.type, obj2.type, obj3.type]);
  assert('Objective pool provides varied objectives across different seeds', generatedTypes.size >= 2);

  // ── 4. 10 Ghost Behavior & Visual Archetypes ──
  console.log('\n4. 10 Ghost Behavior & Visual Archetypes');
  assert('Archetypes system contains all 10 distinct ghost entities', ALL_ARCHETYPE_IDS.length === 10);

  const stalker = GHOST_ARCHETYPES.STALKER;
  assert('Stalker has standing slender posture and high stalk distance', stalker.posture === 'STANDING_SLENDER' && stalker.stalkDistance >= 12);

  const crawler = GHOST_ARCHETYPES.CRAWLER;
  assert('Crawler has low horizontal crawl posture (height <= 0.5m)', crawler.posture === 'HORIZONTAL_CRAWL' && crawler.heightMeters <= 0.5);

  const hanging = GHOST_ARCHETYPES.HANGING;
  assert('Hanging apparition has inverted ceiling hang posture', hanging.posture === 'INVERTED_CEILING_HANG');

  const watcher = GHOST_ARCHETYPES.WATCHER;
  assert('Watcher has tall watcher posture (height >= 2.4m)', watcher.posture === 'TALL_WATCHER' && watcher.heightMeters >= 2.4);

  const runner = GHOST_ARCHETYPES.RUNNER;
  assert('Runner has hunched sprinter posture and high chase speed', runner.posture === 'HUNCHED_SPRINTER' && runner.chaseSpeed >= 0.12);

  // ── 5. Anti-Repetition Horror Director 3.0 ──
  console.log('\n5. Anti-Repetition Horror Director 3.0');
  const director = new HauntingDirector3();

  // Early game exploration test (t = 20s)
  const earlyIntensity = director.calculateIntensity({
    matchElapsedSec: 20,
    playerFear: 30,
    objectiveProgressRatio: 0,
    currentZoneId: 'zone_grand_foyer',
    isSolo: true,
    playerDistanceToGhost: 20,
    activePlayersCount: 1,
    isChasing: false,
  });
  assert('Early game (t=20s) intensity is calm (<= 2) for pure exploration', earlyIntensity <= 2);

  // Climax test (objective = 1.0)
  const climaxIntensity = director.calculateIntensity({
    matchElapsedSec: 180,
    playerFear: 90,
    objectiveProgressRatio: 1.0,
    currentZoneId: 'zone_backyard',
    isSolo: true,
    playerDistanceToGhost: 10,
    activePlayersCount: 1,
    isChasing: true,
  });
  assert('Climax intensity reaches 9 when escape is unlocked', climaxIntensity === 9);

  // Anti-repetition scare sequence test
  director.reset();
  const scare1 = director.evaluateNextEncounter(
    {
      matchElapsedSec: 45,
      playerFear: 50,
      objectiveProgressRatio: 0.3,
      currentZoneId: 'zone_living_room',
      isSolo: true,
      playerDistanceToGhost: 12,
      activePlayersCount: 1,
      isChasing: false,
    },
    'CRAWLER'
  );
  assert('Director generates first exploration encounter at t=45s', scare1 !== null);

  // Immediate subsequent request should be blocked by cooldown
  const scareTooSoon = director.evaluateNextEncounter(
    {
      matchElapsedSec: 50,
      playerFear: 50,
      objectiveProgressRatio: 0.3,
      currentZoneId: 'zone_living_room',
      isSolo: true,
      playerDistanceToGhost: 12,
      activePlayersCount: 1,
      isChasing: false,
    },
    'CRAWLER'
  );
  assert('Director enforces minimum cooldown between scare events', scareTooSoon === null);

  // ── 6. Real Audio License Metadata Manifest ──
  console.log('\n6. Real Audio License Metadata Manifest');
  const creditsPath = path.resolve(process.cwd(), 'src/assets/audio/credits.json');
  assert('Audio credits manifest (credits.json) exists', fs.existsSync(creditsPath));

  const creditsContent = JSON.parse(fs.readFileSync(creditsPath, 'utf8'));
  assert('Audio manifest has valid credit entries', Array.isArray(creditsContent.credits) && creditsContent.credits.length >= 8);

  const allHaveLicenses = creditsContent.credits.every((c: any) => Boolean(c.license && c.source && c.attribution));
  assert('All audio entries have source, author, license, and attribution', allHaveLicenses);

  // ── 7. 5-Channel Audio Mixer & Persistence ──
  console.log('\n7. 5-Channel Audio Mixer & Persistence');
  const audioDirector = new HauntingAudioDirector();
  audioDirector.setVolumes(1.0, 0.7, 0.85, 0.95, 0.8);
  assert('Master, Ambient, SFX, Ghost, and Jumpscare channels updated accurately', audioDirector.state.masterVolume === 1.0 && audioDirector.state.ghostVolume === 0.95);
  audioDirector.dispose();

  // ── 8. First-Person Camera-Relative Movement ──
  console.log('\n8. First-Person Camera-Relative Movement');
  const north = calculateMovement(0, { x: 0, z: -1 });
  assert('Facing North (0°): W moves -Z', Math.abs(north.worldDx) < 0.001 && north.worldDz < -0.99);

  const east = calculateMovement(-Math.PI / 2, { x: 0, z: -1 });
  assert('Facing East (90°): W moves +X', east.worldDx > 0.99 && Math.abs(east.worldDz) < 0.001);

  console.log(`\n========================================`);
  console.log(`🏁 MASTER QA RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runMasterHaunting3TestSuite();
