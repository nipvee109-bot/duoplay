/**
 * DUOPLAY PHASE 74: MINI GOLF REMATCH & RESET TEST
 */

import { GOLF_BALANCE } from '../../src/games/minigolf/miniGolfBalance';
import { getGolfHole } from '../../src/games/minigolf/miniGolfCourses';
import {
  initializeMiniGolfPlayers,
  resetPlayersForNextHole,
} from '../../src/games/minigolf/miniGolfEngine';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRematchTest() {
  console.log('================================================================');
  console.log('🔄 DUOPLAY PHASE 74: REMATCH & RESET FIDELITY TEST 🔄');
  console.log('================================================================\n');

  const playerList = [
    { playerId: 'p1', name: 'Alice' },
    { playerId: 'p2', name: 'Bob' },
  ];

  // 1. Simulate match playthrough through 9 holes
  console.log('--- 1. Simulating Completed 9-Hole Match ---');
  let players = initializeMiniGolfPlayers(playerList, 1);

  // Fill scorecards for 9 holes
  for (let h = 1; h <= 9; h++) {
    players['p1'].holeScorecard[h] = 3;
    players['p2'].holeScorecard[h] = 4;
  }
  players['p1'].totalStrokes = 27;
  players['p2'].totalStrokes = 36;
  players['p1'].finishedHole = true;
  players['p2'].finishedHole = true;

  assert(Object.keys(players['p1'].holeScorecard).length === 9, 'Match has 9 completed holes');
  console.log('  ✓ Match finished with 9 holes on record.');

  // 2. Execute Rematch Reset
  console.log('--- 2. Executing Match Rematch (Play Again) Reset ---');
  // Reset players back to Hole 1 clean state
  players = initializeMiniGolfPlayers(playerList, 1);

  const hole1 = getGolfHole(1);

  // Assert complete state reset
  assert(players['p1'].totalStrokes === 0, 'Total strokes must reset to 0');
  assert(players['p2'].totalStrokes === 0, 'Total strokes must reset to 0');
  assert(players['p1'].currentHoleStrokes === 0, 'Hole strokes must reset to 0');
  assert(players['p2'].currentHoleStrokes === 0, 'Hole strokes must reset to 0');
  assert(Object.keys(players['p1'].holeScorecard).length === 0, 'Scorecard must be empty');
  assert(Object.keys(players['p2'].holeScorecard).length === 0, 'Scorecard must be empty');
  assert(!players['p1'].ballInHole && !players['p2'].ballInHole, 'ballInHole must reset to false');
  assert(!players['p1'].finishedHole && !players['p2'].finishedHole, 'finishedHole must reset to false');
  assert(
    players['p1'].ballPosition.x === hole1.teePosition.x &&
    players['p1'].ballPosition.y === hole1.teePosition.y,
    'Ball must reset to Hole 1 Tee position'
  );

  console.log('  ✓ Rematch state: total strokes, hole scorecards, ball positions, finished states cleanly reset.');
  console.log('  ✅ Rematch reset verified.\n');

  console.log('================================================================');
  console.log('🎉 MINI GOLF REMATCH & RESET TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runRematchTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
