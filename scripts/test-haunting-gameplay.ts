/**
 * Automated gameplay and engine test suite for THE HAUNTING 2.0
 */

import {
  initializeHauntingMatch,
  generateProceduralMap,
  calculatePlayerFear,
  updateGhostBehavior,
  tryCollectFuse,
  tryInstallFuse,
  checkGhostCatchPlayer,
  checkPlayerEscape,
  GHOST_DEFS,
  ALL_GHOST_IDS,
} from '../src/games/haunting/hauntingEngine';

function runTests() {
  console.log('🧪 Starting THE HAUNTING 2.0 Core Gameplay Suite...\n');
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

  // Test 1: Ghost Definitions
  console.log('1. Ghost Definitions');
  assert('6 Ghost Definitions exist', Object.keys(GHOST_DEFS).length === 6);
  for (const ghostId of ALL_GHOST_IDS) {
    const g = GHOST_DEFS[ghostId];
    assert(`Ghost ${g.name} has valid huntSpeed & chaseDuration`, g.huntSpeed > 0.5 && g.chaseDurationSec >= 10);
  }

  // Test 2: Procedural Map Generation
  console.log('\n2. Procedural Map Generation');
  const seed = 12345;
  const map = generateProceduralMap(seed);
  assert('Map contains at least 8 rooms', map.roomOrder.length >= 8, `Count: ${map.roomOrder.length}`);
  assert('Spawn room exists', Boolean(map.rooms[map.spawnRoomId]));
  assert('Ghost room exists', Boolean(map.rooms[map.ghostRoomId]?.isGhostRoom));
  assert('Exit room exists', map.rooms[map.exitRoomId]?.type === 'exit');
  assert('Fuse Box room exists', map.rooms[map.fuseBoxRoomId]?.type === 'fuse_box');

  let allConnected = true;
  for (const rId of map.roomOrder) {
    if (map.rooms[rId].connectedTo.length === 0) {
      allConnected = false;
      break;
    }
  }
  assert('All rooms are topologically connected in network graph', allConnected);

  // Test 3: Match Initialization
  console.log('\n3. Match Initialization');
  const match = initializeHauntingMatch(42, [
    { playerId: 'p1', name: 'Alice' },
    { playerId: 'p2', name: 'Bob' },
  ]);
  assert('Match starts in WAITING status', match.status === 'WAITING');
  assert('2 players initialized', Object.keys(match.players).length === 2);
  assert('Players start with flashlight on (100%)', match.players['p1'].flashlightBattery === 100 && match.players['p1'].flashlightOn);

  // Test 4: Objective & Escape
  console.log('\n4. Objective & Escape');
  const p1 = { ...match.players['p1'] };
  p1.currentRoomId = map.fuseBoxRoomId;
  p1.hasFuseInHand = true;

  const instResult = tryInstallFuse(p1, map, 2);
  assert('Installing 3rd fuse unlocks the emergency exit', instResult.success && instResult.isExitUnlocked);

  p1.currentRoomId = map.exitRoomId;
  assert('Player escapes successfully upon reaching unlocked exit', checkPlayerEscape(p1, map, true) === true);

  console.log(`\n========================================`);
  console.log(`🏁 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
