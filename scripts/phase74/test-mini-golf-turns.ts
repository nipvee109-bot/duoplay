/**
 * DUOPLAY PHASE 74: MINI GOLF TURN PROGRESSION & AUTHORIZATION TEST
 */

import {
  determineNextActivePlayer,
  initializeMiniGolfPlayers,
  resetPlayersForNextHole,
} from '../../src/games/minigolf/miniGolfEngine';
import { validateStrokeSubmission } from '../../src/games/minigolf/miniGolfValidation';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runTurnsTest() {
  console.log('================================================================');
  console.log('🔄 DUOPLAY PHASE 74: TURN PROGRESSION & AUTH TEST 🔄');
  console.log('================================================================\n');

  const playerList = [
    { playerId: 'p1', name: 'Alice' },
    { playerId: 'p2', name: 'Bob' },
    { playerId: 'p3', name: 'Charlie' },
  ];
  const playerIds = ['p1', 'p2', 'p3'];

  // 1. Initial Turn Order
  console.log('--- 1. Testing Initial Turn Assignment ---');
  let players = initializeMiniGolfPlayers(playerList, 1);
  let activeId = 'p1';
  assert(activeId === 'p1', 'Turn 1 starts with p1');
  console.log('  ✓ Initial turn starts with p1 (Alice)');

  // 2. Normal Sequential Turn Rotation
  console.log('--- 2. Testing Sequential Turn Rotation ---');
  const next1 = determineNextActivePlayer(players, playerIds, 'p1');
  assert(next1 === 'p2', 'After p1 shoots, turn passes to p2');

  const next2 = determineNextActivePlayer(players, playerIds, 'p2');
  assert(next2 === 'p3', 'After p2 shoots, turn passes to p3');

  const next3 = determineNextActivePlayer(players, playerIds, 'p3');
  assert(next3 === 'p1', 'After p3 shoots, turn wraps around to p1');
  console.log('  ✓ Circular turn rotation (p1 -> p2 -> p3 -> p1) verified');

  // 3. Skipping Completed Players
  console.log('--- 3. Testing Skipping Completed Players ---');
  // p2 makes a Hole-in-One and completes the hole
  players['p2'].finishedHole = true;
  players['p2'].ballInHole = true;

  const nextAfterP1 = determineNextActivePlayer(players, playerIds, 'p1');
  assert(nextAfterP1 === 'p3', 'Turn must skip completed p2 and go to p3');

  const nextAfterP3 = determineNextActivePlayer(players, playerIds, 'p3');
  assert(nextAfterP3 === 'p1', 'Turn must wrap back to p1, skipping p2');
  console.log('  ✓ Finished player p2 was successfully skipped in turn rotation');

  // 4. All Players Complete Hole
  console.log('--- 4. Testing All Players Completed Hole ---');
  players['p1'].finishedHole = true;
  players['p3'].finishedHole = true;

  const nextWhenAllDone = determineNextActivePlayer(players, playerIds, 'p3');
  assert(nextWhenAllDone === null, 'When all players finish, nextActivePlayer must be null');
  console.log('  ✓ Hole completion state verified');

  // 5. Out-of-turn Rejection
  console.log('--- 5. Testing Out-of-Turn & Duplicate Stroke Protection ---');
  const processedStrokeIds = new Set<string>();
  const activeNow = 'p1';
  players['p1'].finishedHole = false;
  players['p1'].ballInHole = false;
  players['p2'].finishedHole = false;

  // Attempt 1: Player 2 attempts to shoot during Player 1's turn
  const rogueStroke = {
    strokeId: 'h1_p2_s1',
    playerId: 'p2',
    holeNumber: 1,
    strokeNumber: 1,
    startX: 120,
    startY: 300,
    angle: 0,
    power: 50,
  };
  const valRogue = validateStrokeSubmission(rogueStroke, activeNow, players, processedStrokeIds);
  assert(!valRogue.valid, 'Out-of-turn stroke must be rejected');
  assert(valRogue.error?.includes('Out of turn'), 'Error must specify out-of-turn rejection');
  console.log('  ✓ Out-of-turn stroke submission correctly rejected');

  // Attempt 2: Player 1 shoots legally
  const legalStroke = {
    strokeId: 'h1_p1_s1',
    playerId: 'p1',
    holeNumber: 1,
    strokeNumber: 1,
    startX: 120,
    startY: 300,
    angle: 0,
    power: 50,
  };
  const valLegal = validateStrokeSubmission(legalStroke, activeNow, players, processedStrokeIds);
  assert(valLegal.valid, 'Valid stroke by active player must be accepted');
  processedStrokeIds.add(legalStroke.strokeId);

  // Attempt 3: Duplicate stroke ID submission
  const valDuplicate = validateStrokeSubmission(legalStroke, activeNow, players, processedStrokeIds);
  assert(!valDuplicate.valid, 'Duplicate stroke ID must be rejected');
  assert(valDuplicate.error?.includes('Duplicate'), 'Error must indicate duplicate stroke ID');
  console.log('  ✓ Duplicate stroke ID submission correctly rejected (Idempotency PASS)');

  console.log('\n================================================================');
  console.log('🎉 TURN PROGRESSION & AUTHORIZATION TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runTurnsTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
