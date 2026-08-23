/**
 * DUOPLAY PHASE 74: MINI GOLF SCORING & LEADERBOARD TEST
 */

import {
  calculateDuoPlayRoomScores,
  calculateHoleResult,
  calculatePlayerTotalParDiff,
  computeLeaderboard,
  formatParDiff,
  getGolfScoreLabel,
} from '../../src/games/minigolf/miniGolfScoring';
import type { GolfPlayer } from '../../src/games/minigolf/miniGolfTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runScoringTest() {
  console.log('================================================================');
  console.log('📊 DUOPLAY PHASE 74: MINI GOLF SCORING & LEADERBOARD TEST 📊');
  console.log('================================================================\n');

  // 1. Golf Terminology Labels
  console.log('--- 1. Testing Golf Terminology Labels ---');
  assert(getGolfScoreLabel(1, 3) === 'Hole in One', '1 stroke on Par 3 is Hole in One');
  assert(getGolfScoreLabel(1, 4) === 'Hole in One', '1 stroke on Par 4 is Hole in One');
  assert(getGolfScoreLabel(2, 4) === 'Eagle', '2 strokes on Par 4 is Eagle (-2)');
  assert(getGolfScoreLabel(2, 3) === 'Birdie', '2 strokes on Par 3 is Birdie (-1)');
  assert(getGolfScoreLabel(3, 3) === 'Par', '3 strokes on Par 3 is Par (0)');
  assert(getGolfScoreLabel(4, 3) === 'Bogey', '4 strokes on Par 3 is Bogey (+1)');
  assert(getGolfScoreLabel(5, 3) === 'Double Bogey', '5 strokes on Par 3 is Double Bogey (+2)');
  assert(getGolfScoreLabel(6, 3) === 'Triple Bogey', '6 strokes on Par 3 is Triple Bogey (+3)');
  assert(getGolfScoreLabel(7, 3) === 'Over Par', '7 strokes on Par 3 is Over Par (+4)');
  console.log('  ✅ Golf terminology labels verified.\n');

  // 2. Cumulative Player Scorecard Calculation
  console.log('--- 2. Testing Cumulative Player Scorecard Calculation ---');
  const sampleScorecard: Record<number, number> = {
    1: 2, // H1 (Par 2): 2 (Par)
    2: 2, // H2 (Par 3): 2 (Birdie -1)
    3: 3, // H3 (Par 3): 3 (Par)
    4: 4, // H4 (Par 3): 4 (Bogey +1)
    5: 2, // H5 (Par 3): 2 (Birdie -1)
    6: 3, // H6 (Par 3): 3 (Par)
    7: 4, // H7 (Par 4): 4 (Par)
    8: 3, // H8 (Par 3): 3 (Par)
    9: 3, // H9 (Par 4): 3 (Birdie -1)
  };

  const { totalStrokes, totalParDiff } = calculatePlayerTotalParDiff(sampleScorecard);
  assert(totalStrokes === 26, `Expected 26 total strokes, got ${totalStrokes}`);
  assert(totalParDiff === -2, `Expected -2 total par diff, got ${totalParDiff}`);
  assert(formatParDiff(totalParDiff) === '-2', 'Formatted diff must be -2');
  console.log(`  ✓ Sample 9-hole scorecard: 26 strokes (-2 under par)`);
  console.log('  ✅ Scorecard calculation verified.\n');

  // 3. Leaderboard Ranking
  console.log('--- 3. Testing Leaderboard Ranking (Lowest Strokes Wins) ---');
  const mockPlayers: Record<string, GolfPlayer> = {
    p1: {
      playerId: 'p1',
      playerName: 'Alice',
      color: '#ffffff',
      ballPosition: { x: 0, y: 0 },
      ballVelocity: { x: 0, y: 0 },
      lastSafePosition: { x: 0, y: 0 },
      currentHoleStrokes: 3,
      totalStrokes: 24,
      holeScorecard: { 1: 2, 2: 2, 3: 2, 4: 3, 5: 2, 6: 3, 7: 4, 8: 3, 9: 3 }, // 24 strokes
      ballInHole: true,
      finishedHole: true,
      isMoving: false,
      inHazard: false,
    },
    p2: {
      playerId: 'p2',
      playerName: 'Bob',
      color: '#3b82f6',
      ballPosition: { x: 0, y: 0 },
      ballVelocity: { x: 0, y: 0 },
      lastSafePosition: { x: 0, y: 0 },
      currentHoleStrokes: 4,
      totalStrokes: 30,
      holeScorecard: { 1: 3, 2: 4, 3: 4, 4: 3, 5: 3, 6: 4, 7: 5, 8: 4, 9: 0 }, // 30 strokes
      ballInHole: true,
      finishedHole: true,
      isMoving: false,
      inHazard: false,
    },
    p3: {
      playerId: 'p3',
      playerName: 'Charlie',
      color: '#ef4444',
      ballPosition: { x: 0, y: 0 },
      ballVelocity: { x: 0, y: 0 },
      lastSafePosition: { x: 0, y: 0 },
      currentHoleStrokes: 3,
      totalStrokes: 27,
      holeScorecard: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 4, 8: 3, 9: 2 }, // 27 strokes
      ballInHole: true,
      finishedHole: true,
      isMoving: false,
      inHazard: false,
    },
  };

  const leaderboard = computeLeaderboard(mockPlayers);
  assert(leaderboard[0].playerId === 'p1', 'Alice with 24 strokes must be Rank 1');
  assert(leaderboard[0].rank === 1, 'Rank 1 must be 1');
  assert(leaderboard[1].playerId === 'p3', 'Charlie with 27 strokes must be Rank 2');
  assert(leaderboard[1].rank === 2, 'Rank 2 must be 2');
  assert(leaderboard[2].playerId === 'p2', 'Bob with 30 strokes must be Rank 3');
  assert(leaderboard[2].rank === 3, 'Rank 3 must be 3');
  console.log(`  ✓ Rank 1: ${leaderboard[0].playerName} (${leaderboard[0].totalStrokes} strokes)`);
  console.log(`  ✓ Rank 2: ${leaderboard[1].playerName} (${leaderboard[1].totalStrokes} strokes)`);
  console.log(`  ✓ Rank 3: ${leaderboard[2].playerName} (${leaderboard[2].totalStrokes} strokes)`);

  // 4. DuoPlay Room Scores Points Distribution
  const roomScores = calculateDuoPlayRoomScores(leaderboard);
  assert(roomScores['p1'] === 100, 'Rank 1 awarded 100 party score points');
  assert(roomScores['p3'] === 75, 'Rank 2 awarded 75 party score points');
  assert(roomScores['p2'] === 50, 'Rank 3 awarded 50 party score points');
  console.log('  ✅ Room scores party points correctly assigned.\n');

  console.log('================================================================');
  console.log('🎉 MINI GOLF SCORING & LEADERBOARD TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runScoringTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
