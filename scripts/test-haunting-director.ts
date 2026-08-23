/**
 * Automated Verification & Test Suite for THE HAUNTING 2.0
 * Dynamic Horror Audio Director, Build-up Scenarios, Jumpscare Engine & Free-Roam Logic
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

import {
  HORROR_SCENARIOS,
  HorrorDirectorManager,
  HorrorScenarioId,
} from '../src/games/haunting/hauntingScenarios';

function runDirectorTestSuite() {
  console.log('🧪 Starting THE HAUNTING 2.0 Audio Director & Jumpscare Engine Test Suite...\n');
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

  // 1. Horror Scenarios Definition Audit
  console.log('1. Horror Scenarios Definition & Structure');
  const scenarioIds = Object.keys(HORROR_SCENARIOS) as HorrorScenarioId[];
  assert('At least 10 distinct horror scenarios defined', scenarioIds.length >= 10, `Count: ${scenarioIds.length}`);

  for (const sId of scenarioIds) {
    const s = HORROR_SCENARIOS[sId];
    assert(`Scenario ${s.name} has valid steps and cooldown > 20s`, s.steps.length >= 3 && s.minCooldownMs >= 20000);
  }

  // Verify specific required scenarios exist
  assert('Scenario 01 Footsteps fakeout exists', Boolean(HORROR_SCENARIOS['SCENARIO_01_FOOTSTEPS']));
  assert('Scenario 02 Door creak exists', Boolean(HORROR_SCENARIOS['SCENARIO_02_DOOR']));
  assert('Scenario 03 Mirror reflection exists', Boolean(HORROR_SCENARIOS['SCENARIO_03_MIRROR']));
  assert('Scenario 04 Behind You exists', Boolean(HORROR_SCENARIOS['SCENARIO_04_BEHIND_YOU']));
  assert('Scenario 05 Window knock exists', Boolean(HORROR_SCENARIOS['SCENARIO_05_WINDOW']));
  assert('Scenario 06 Closet trap exists', Boolean(HORROR_SCENARIOS['SCENARIO_06_CLOSET']));
  assert('Scenario 07 Friend fakeout exists', Boolean(HORROR_SCENARIOS['SCENARIO_07_FRIEND_FAKEOUT']));
  assert('Scenario 08 Name whisper exists', Boolean(HORROR_SCENARIOS['SCENARIO_08_NAME_WHISPER']));
  assert('Scenario 09 False safe room exists', Boolean(HORROR_SCENARIOS['SCENARIO_09_FALSE_SAFE']));
  assert('Scenario 10 Chase start exists', Boolean(HORROR_SCENARIOS['SCENARIO_10_CHASE_START']));

  // 2. Jumpscare Cooldown & Anti-Spam Manager
  console.log('\n2. Jumpscare Cooldown & Anti-Spam Matrix');
  const director = new HorrorDirectorManager(10000); // 10s min global

  const context = {
    playerFear: 50,
    ghostDistance: 12,
    isSolo: false,
    isChasing: false,
    playerCount: 3,
  };

  const selected1 = director.selectNextScenario(context);
  assert('Director successfully selects a scenario matching context', selected1 !== null);

  if (selected1) {
    director.runScenario(selected1, {
      onStep: () => {},
      onComplete: () => {},
    });

    assert('Director is flagged as running a scenario', director.isRunningScenario === true);
    assert('Director prevents concurrent scenario execution', director.selectNextScenario(context) === null);

    director.cancelActiveScenario();
    assert('Cancelling active scenario resets running flag', director.isRunningScenario === false);
  }

  // 3. Free-Roam Map & Objective Fuses
  console.log('\n3. Free-Roam Map & 3-Fuse Objective System');
  const map = generateProceduralMap(888);
  assert('Map contains designated Fuse Box Room', Boolean(map.rooms[map.fuseBoxRoomId]));
  assert('Map contains designated Exit Room', Boolean(map.rooms[map.exitRoomId]));

  const fuseRooms = Object.values(map.rooms).filter((r) => r.hasFuse);
  assert('Map places exactly 3 fuses across rooms', fuseRooms.length === 3, `Count: ${fuseRooms.length}`);

  // 4. Solo vs Multiplayer Match Initialization
  console.log('\n4. Solo vs Multiplayer Support');
  const soloMatch = initializeHauntingMatch(101, [{ playerId: 'solo_p1', name: 'Fik Solo' }]);
  assert('Solo match supports 1 player', Object.keys(soloMatch.players).length === 1);
  assert('Solo player has 2 self-revive chances', soloMatch.players['solo_p1'].reviveChancesRemaining === 2);

  const coopMatch = initializeHauntingMatch(102, [
    { playerId: 'p1', name: 'Player 1' },
    { playerId: 'p2', name: 'Player 2' },
    { playerId: 'p3', name: 'Player 3' },
    { playerId: 'p4', name: 'Player 4' },
    { playerId: 'p5', name: 'Player 5' },
    { playerId: 'p6', name: 'Player 6' },
  ]);
  assert('Co-op match supports up to 6 players', Object.keys(coopMatch.players).length === 6);
  assert('Co-op players rely on teammate revives (0 self-revive chances)', coopMatch.players['p1'].reviveChancesRemaining === 0);

  // 5. Player Fear & Tension Calculation
  console.log('\n5. Dynamic Fear & Tension Metrics');
  const testPlayer = { ...soloMatch.players['solo_p1'] };
  const ghost = soloMatch.ghost;

  // Distant ghost in lit room
  const litRoom = { ...map.rooms[map.spawnRoomId], lightOn: true };
  ghost.posX = 50;
  ghost.posZ = 50;
  testPlayer.posX = 10;
  testPlayer.posZ = 10;
  const calmFear = calculatePlayerFear(testPlayer, ghost, litRoom, false, 0);
  assert('Fear is low when ghost is far away and lights are on', calmFear <= 25, `Fear: ${calmFear}`);

  // Close ghost in dark room
  const darkRoom = { ...map.rooms[map.spawnRoomId], lightOn: false };
  testPlayer.flashlightOn = false;
  ghost.posX = 12;
  ghost.posZ = 10;
  const highFear = calculatePlayerFear(testPlayer, ghost, darkRoom, false, 0);
  assert('Fear spikes when ghost is near (< 5m) in the dark without flashlight', highFear > calmFear, `Fear: ${highFear}`);

  // Active Chase
  ghost.isHunting = true;
  ghost.targetPlayerId = testPlayer.playerId;
  const chaseFear = calculatePlayerFear(testPlayer, ghost, darkRoom, true, 0);
  assert('Fear hits 100% maximum during active chase', chaseFear === 100);

  // 6. Ghost AI State Machine Progression
  console.log('\n6. Ghost AI State Machine (Patrol -> Stalk -> Chase -> Cooldown)');
  testPlayer.posX = 80;
  testPlayer.posZ = 80;
  let gState = { ...soloMatch.ghost, behavior: 'IDLE_PATROL' as const, anger: 0, stateTimerMs: 0, posX: 10, posZ: 10 };
  const playersMap = { [testPlayer.playerId]: testPlayer };

  // Update in patrol
  const res1 = updateGhostBehavior(gState, playersMap, 1000, true);
  assert('Ghost stays in patrol when target is far', res1.updatedGhost.behavior === 'IDLE_PATROL');

  // Move player close -> triggers STALKING
  testPlayer.posX = res1.updatedGhost.posX + 8;
  testPlayer.posZ = res1.updatedGhost.posZ;
  const res2 = updateGhostBehavior(res1.updatedGhost, playersMap, 1000, true);
  assert('Ghost transitions to STALKING when player enters vicinity', res2.updatedGhost.behavior === 'STALKING');

  // Long stalk or high anger -> triggers CHASING
  res2.updatedGhost.anger = 90;
  const res3 = updateGhostBehavior(res2.updatedGhost, playersMap, 1000, true);
  assert('Ghost triggers full CHASING when anger peaks', res3.updatedGhost.behavior === 'CHASING' && res3.triggeredChase === true);

  // 7. Objective Completion & Escape
  console.log('\n7. Fuse Objective Progression & Exit Door Escape');
  const fuseRoom = fuseRooms[0];
  testPlayer.currentRoomId = fuseRoom.id;
  testPlayer.hasFuseInHand = false;

  const collectRes = tryCollectFuse(testPlayer, map);
  assert('Player collects fuse from fuse room', collectRes.success === true && collectRes.updatedRoomId === fuseRoom.id);

  testPlayer.hasFuseInHand = true;
  testPlayer.currentRoomId = map.fuseBoxRoomId;

  // Install 1st fuse
  const inst1 = tryInstallFuse(testPlayer, map, 0);
  assert('1st Fuse installed (1/3), exit remains locked', inst1.success && inst1.newInstalledCount === 1 && !inst1.isExitUnlocked);

  // Install 3rd fuse
  const inst3 = tryInstallFuse(testPlayer, map, 2);
  assert('3rd Fuse installed (3/3), exit door unlocks!', inst3.success && inst3.newInstalledCount === 3 && inst3.isExitUnlocked);

  // Escape through exit
  testPlayer.currentRoomId = map.exitRoomId;
  assert('Player escapes successfully when reaching Exit with door unlocked', checkPlayerEscape(testPlayer, map, true) === true);

  // 8. Catch & Downed Collision
  console.log('\n8. Ghost Catch & Downed Mechanics');
  const closeHuntingGhost = { ...ghost, isHunting: true, posX: 10, posZ: 10 };
  const caughtPlayer = { ...testPlayer, posX: 10.5, posZ: 10.5, isAlive: true, isDowned: false };
  assert('Ghost catches player in lethal radius during chase', checkGhostCatchPlayer(closeHuntingGhost, caughtPlayer, 1.3) === true);

  console.log(`\n========================================`);
  console.log(`🏁 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runDirectorTestSuite();
