import { safeAdvanceRound, isTransitionExecuted } from '../src/games/utils/gameRecoveryUtils';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('🔒 DUOPLAY TEST: SESSION-SCOPED IDEMPOTENCY & MULTI-CLICK TEST 🔒');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const room: Room = {
  roomId: 'idempotency-test-room',
  roomCode: 'IDEMP',
  hostId: 'host-1',
  gameType: 'speed-quiz',
  gameSessionId: 'sess-idemp-1',
  gameSessionSeed: 'seed-idemp-1',
  players: { 'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() } },
  status: 'playing',
  gamePhase: 'answering',
  currentRound: 1,
  maxRounds: 5,
  scores: {},
  currentQuestion: null,
  answers: {},
  submittedPlayers: [],
  revealed: false,
  timer: 30,
  createdAt: Date.now(),
};

let executions = 0;
const nextFn = async (q: Question) => {
  executions++;
  room.currentRound = 2;
  room.currentQuestion = q;
};

// 1. Concurrent rapid 10 clicks
console.log('--- Test 1: 10 Rapid Concurrent Next Round Clicks ---');
const clickPromises = [];
for (let i = 0; i < 10; i++) {
  clickPromises.push(
    safeAdvanceRound({
      room,
      isHost: true,
      nextQuestion: { id: 'q-2', text: 'Question 2' },
      maxRounds: 5,
      nextRoundFn: nextFn,
      finishGameFn: async () => {},
    })
  );
}

await Promise.all(clickPromises);
assert(executions === 1, `Expected exactly 1 execution from 10 rapid clicks, got ${executions}`);
console.log(`  ✅ 10 rapid concurrent clicks deduplicated to exactly ${executions} execution`);

// 2. Sequential duplicate calls with the same round
console.log('\n--- Test 2: Sequential Duplicate Next Round Calls in Same Round ---');
const roomForDup: Room = {
  ...room,
  currentRound: 1, // Attempt duplicate transition for Round 1
};

const resDuplicate = await safeAdvanceRound({
  room: roomForDup,
  isHost: true,
  nextQuestion: { id: 'q-2-dup', text: 'Duplicate Q' },
  maxRounds: 5,
  nextRoundFn: nextFn,
  finishGameFn: async () => {},
});

assert(resDuplicate.success === true, 'Duplicate call should return safe success without re-executing');
assert(executions === 1, `Executions must remain 1, got ${executions}`);
console.log('  ✅ Sequential duplicate call successfully deduplicated');

console.log('\n================================================================');
console.log('🎉 ALL TRANSITION IDEMPOTENCY TESTS PASSED! 🎉');
console.log('================================================================\n');
