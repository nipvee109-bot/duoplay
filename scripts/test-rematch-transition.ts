import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  createRematchSession,
  getNextSessionContent,
  endGameSession,
} from '../src/games/utils/dynamicContentEngine';
import { safeAdvanceRound } from '../src/games/utils/gameRecoveryUtils';
import { normalizeQuestion } from '../src/games/utils/gameFlowUtils';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('🔄 DUOPLAY TEST: REMATCH TRANSITION & REPEAT RESILIENCE TEST 🔄');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const roomId = 'rematch-continuous-test-room';
let totalRematchesTested = 0;

for (let r = 1; r <= 50; r++) {
  const gameDef = GAME_DEFINITIONS[r % GAME_DEFINITIONS.length];
  const gameId = gameDef.id;
  const rematch = createRematchSession(roomId, gameId);

  const room: Room = {
    roomId,
    roomCode: 'RMTCH',
    hostId: 'host-1',
    gameType: gameId,
    gameSessionId: rematch.gameSessionId,
    gameSessionSeed: rematch.seed,
    players: {
      'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
      'guest-2': { playerId: 'guest-2', name: 'Guest', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
    },
    status: 'playing',
    gamePhase: 'answering',
    currentRound: 1,
    maxRounds: 3,
    scores: { 'host-1': 0, 'guest-2': 0 },
    currentQuestion: normalizeQuestion(getNextSessionContent(gameId, rematch.gameSessionId, { roomId, round: 1 })),
    answers: {},
    submittedPlayers: [],
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };

  // Rematch Round 1 -> Round 2
  const q2 = getNextSessionContent(gameId, rematch.gameSessionId, { roomId, round: 2 });
  const res1 = await safeAdvanceRound({
    room,
    isHost: true,
    nextQuestion: q2,
    maxRounds: 3,
    nextRoundFn: async (q) => { room.currentRound = 2; room.currentQuestion = q; },
    finishGameFn: async () => {},
  });

  assert(res1.success === true, `Rematch ${r} (${gameId}): R1 -> R2 advance must succeed`);
  assert(room.currentRound === 2, `Rematch ${r} (${gameId}): currentRound must be 2`);

  // Rematch Round 2 -> Round 3
  const q3 = getNextSessionContent(gameId, rematch.gameSessionId, { roomId, round: 3 });
  const res2 = await safeAdvanceRound({
    room,
    isHost: true,
    nextQuestion: q3,
    maxRounds: 3,
    nextRoundFn: async (q) => { room.currentRound = 3; room.currentQuestion = q; },
    finishGameFn: async () => {},
  });

  assert(res2.success === true, `Rematch ${r} (${gameId}): R2 -> R3 advance must succeed`);
  assert(room.currentRound === 3, `Rematch ${r} (${gameId}): currentRound must be 3`);

  // Rematch Round 3 -> Finish
  const res3 = await safeAdvanceRound({
    room,
    isHost: true,
    maxRounds: 3,
    nextRoundFn: async () => {},
    finishGameFn: async () => { room.status = 'finished'; },
  });

  assert(res3.success === true, `Rematch ${r} (${gameId}): Finish Game must succeed`);
  assert(room.status === 'finished', `Rematch ${r} (${gameId}): room status must be finished`);

  endGameSession(rematch.gameSessionId);
  totalRematchesTested++;
}

console.log(`  ✅ Successfully executed ${totalRematchesTested} sequential rematch cycles across random games in the same room (0 deadlocks)`);

console.log('\n================================================================');
console.log('🎉 ALL REMATCH TRANSITION TESTS PASSED! 🎉');
console.log('================================================================\n');
