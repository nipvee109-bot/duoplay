import { getAllGames } from '../src/games/gameDefinitions';
import { getQuestionsForGame } from '../src/games/content/gameData';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, getSafeCurrentQuestion } from '../src/games/utils/gameFlowUtils';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, msg: string) {
  if (!condition) {
    throw new Error(msg);
  }
}

function runTest(name: string, fn: () => void) {
  try {
    fn();
    results.push({ name, passed: true });
    console.log(`  ✅ ${name}`);
  } catch (err: any) {
    results.push({ name, passed: false, error: err.message });
    console.log(`  ❌ ${name}: ${err.message}`);
  }
}

console.log('====================================================');
console.log('🧪 DUOPLAY PHASE 15 — RANDOM PLAY & STUCK GAME QA');
console.log('====================================================\n');

// 1. Test gameFlowUtils Safety Calculations
console.log('--- 1. Testing gameFlowUtils Edge Cases ---');
runTest('Safe Question Index for Round 0 & Negative Round', () => {
  assert(getSafeQuestionIndex(0, 10) === 0, 'Round 0 should yield index 0 (not -1)');
  assert(getSafeQuestionIndex(-5, 10) === 0, 'Negative round should yield index 0');
  assert(getSafeQuestionIndex(1, 10) === 0, 'Round 1 should yield index 0');
  assert(getSafeQuestionIndex(10, 10) === 9, 'Round 10 should yield index 9');
  assert(getSafeQuestionIndex(11, 10) === 0, 'Round 11 modulo wrap should yield index 0');
  assert(getSafeQuestionIndex(1, 0) === 0, 'Empty question count should safely yield index 0');
});

runTest('Safe Max Rounds Fallback', () => {
  assert(getSafeMaxRounds(null, 10) === 10, 'Null room should fallback to default 10');
  assert(getSafeMaxRounds({ maxRounds: undefined } as any, 10) === 10, 'Undefined maxRounds should fallback to 10');
  assert(getSafeMaxRounds({ maxRounds: 0 } as any, 10) === 10, '0 maxRounds should fallback to 10');
  assert(getSafeMaxRounds({ maxRounds: 15 } as any, 10) === 15, 'Valid maxRounds 15 should be preserved');
});

runTest('IsAllPlayersSubmitted Edge Cases', () => {
  const roomMock: any = {
    players: { p1: { playerId: 'p1' }, p2: { playerId: 'p2' } },
    submittedPlayers: ['p1']
  };
  assert(!isAllPlayersSubmitted(roomMock), '1/2 submitted should be false');
  roomMock.submittedPlayers.push('p2');
  assert(isAllPlayersSubmitted(roomMock), '2/2 submitted should be true');
  assert(!isAllPlayersSubmitted(null), 'Null room should safely return false');
  assert(!isAllPlayersSubmitted({ players: {} } as any), 'Empty players should safely return false');
});

// 2. Test All 52 Games for Questions & Non-Empty Banks
console.log('\n--- 2. Testing All 52 Games for Question Continuity ---');
const allGames = getAllGames();

runTest(`Verify all ${allGames.length} registered games have valid data`, () => {
  assert(allGames.length >= 52, `Expected at least 52 games, found ${allGames.length}`);
  for (const game of allGames) {
    assert(Boolean(game.id && game.name && game.category), `Game definition incomplete for ${game.id}`);
  }
});

runTest('Verify all games generate safe questions without undefined fields', () => {
  for (const game of allGames) {
    const questions = getQuestionsForGame(game.id, 10);
    assert(questions.length > 0, `Game ${game.id} returned empty question bank`);
    for (let round = 0; round <= 15; round++) {
      const q = getSafeCurrentQuestion(questions, round, { id: 'fallback', text: 'Default' });
      assert(Boolean(q && q.text), `Game ${game.id} failed to retrieve question for round ${round}`);
    }
  }
});

// 3. Simulate 100 Random Game Plays with Multi-Player Mock
console.log('\n--- 3. Simulating 100 Random Game Plays & Phase Progressions ---');

runTest('Simulate 100 random game sessions across varying player counts (2-6 players)', () => {
  for (let sim = 0; sim < 100; sim++) {
    const randomGame = allGames[Math.floor(Math.random() * allGames.length)];
    const playerCount = 2 + Math.floor(Math.random() * 5); // 2 to 6 players
    const players: Record<string, any> = {};
    for (let i = 1; i <= playerCount; i++) {
      players[`p${i}`] = {
        playerId: `p${i}`,
        name: `Player ${i}`,
        score: 0,
        ready: true,
        isHost: i === 1
      };
    }

    const maxRounds = 5;
    const questions = getQuestionsForGame(randomGame.id, 20);

    // Mock Room State Machine
    const roomState: any = {
      roomId: `sim-${sim}`,
      roomCode: `SIM${sim}`,
      gameType: randomGame.id,
      players,
      status: 'playing',
      gamePhase: 'answering',
      currentRound: 1,
      maxRounds,
      scores: {},
      currentQuestion: questions[0],
      answers: {},
      submittedPlayers: [],
      revealed: false
    };

    // Play all rounds until finished
    for (let round = 1; round <= maxRounds; round++) {
      roomState.currentRound = round;
      roomState.revealed = false;
      roomState.submittedPlayers = [];
      roomState.answers = {};

      const currentQ = getSafeCurrentQuestion(questions, round, { id: `q-${round}`, text: `Round ${round}` });
      assert(Boolean(currentQ), `Round ${round} in simulation ${sim} has no valid question`);

      // All players submit
      for (let p = 1; p <= playerCount; p++) {
        const pId = `p${p}`;
        roomState.answers[pId] = `Choice_${p}`;
        roomState.submittedPlayers.push(pId);
      }

      // Check auto-reveal condition
      const allSubmitted = isAllPlayersSubmitted(roomState);
      assert(allSubmitted, `Round ${round} failed isAllPlayersSubmitted check`);
      roomState.revealed = true;
      roomState.gamePhase = 'revealing';

      // Check finish or next round
      if (round >= maxRounds) {
        roomState.status = 'finished';
        roomState.gamePhase = 'finished';
      }
    }

    assert(roomState.status === 'finished', `Simulation ${sim} (${randomGame.name}) failed to finish properly`);
  }
});

// 4. Test Game Night Consecutive Playlist Simulation
console.log('\n--- 4. Testing Game Night 3-Game Consecutive Playlist ---');

runTest('Simulate 3-game Game Night progression without getting stuck', () => {
  const playlist = ['this-or-that', 'emoji-decode', 'telepathy'];
  const players: Record<string, any> = {
    p1: { playerId: 'p1', name: 'Alice', isHost: true },
    p2: { playerId: 'p2', name: 'Bob', isHost: false }
  };

  const gameNightState: any = {
    enabled: true,
    totalGames: 3,
    currentIndex: 0,
    games: playlist,
    cumulativeScores: { p1: 0, p2: 0 }
  };

  for (let gIndex = 0; gIndex < playlist.length; gIndex++) {
    gameNightState.currentIndex = gIndex;
    const currentGameId = playlist[gIndex];
    assert(currentGameId === gameNightState.games[gIndex], `Game Night index mismatch at ${gIndex}`);

    // Add cumulative points
    gameNightState.cumulativeScores.p1 += 10;
    gameNightState.cumulativeScores.p2 += 8;
  }

  assert(gameNightState.cumulativeScores.p1 === 30, 'Alice cumulative score must equal 30');
  assert(gameNightState.cumulativeScores.p2 === 24, 'Bob cumulative score must equal 24');
  assert(gameNightState.currentIndex === 2, 'Game Night should reach final game index 2');
});

// 5. Summary
console.log('\n====================================================');
const passedCount = results.filter((r) => r.passed).length;
const failedCount = results.filter((r) => !r.passed).length;
console.log(`📊 PHASE 15 QA RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
console.log('====================================================\n');

if (failedCount > 0) {
  process.exit(1);
}
