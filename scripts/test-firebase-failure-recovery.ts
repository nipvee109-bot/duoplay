import { safeAdvanceRound, repairCorruptedRoomState } from '../src/games/utils/gameRecoveryUtils';
import { cleanFirebasePayload, normalizeQuestion } from '../src/games/utils/gameFlowUtils';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('⚡ DUOPLAY TEST: FIREBASE FAILURE & SELF-HEALING RECOVERY TEST ⚡');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Test Network Hiccup Recovery (1st attempt fails, 2nd succeeds)
console.log('--- Test 1: Network Hiccup Transient Retry Recovery ---');
const room1: Room = {
  roomId: 'fb-fail-room-1',
  roomCode: 'FAIL1',
  hostId: 'host-1',
  gameType: 'fast-math',
  gameSessionId: 'sess-fb-1',
  gameSessionSeed: 'seed-fb-1',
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

let attempts = 0;
const res1 = await safeAdvanceRound({
  room: room1,
  isHost: true,
  nextQuestion: { id: 'q2', text: '10 + 20' },
  maxRounds: 5,
  nextRoundFn: async (q) => {
    attempts++;
    if (attempts === 1) {
      throw new Error('Firebase network timeout (transient)');
    }
    room1.currentRound = 2;
    room1.currentQuestion = q;
  },
  finishGameFn: async () => {},
});

assert(res1.success === true, 'Safe transition must recover from transient network error on retry');
assert(attempts === 2, `Expected 2 attempts, got ${attempts}`);
assert(room1.currentRound === 2, 'Room round must advance after retry');
console.log('  ✅ Transient network failure successfully caught and recovered via retry');

// 2. Test Hard Failure with Graceful Error Return (No Crash, Lock Released)
console.log('\n--- Test 2: Hard Network Failure Lock Release & Error Return ---');
const room2: Room = {
  roomId: 'fb-fail-room-2',
  roomCode: 'FAIL2',
  hostId: 'host-1',
  gameType: 'fast-math',
  gameSessionId: 'sess-fb-2',
  gameSessionSeed: 'seed-fb-2',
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

const res2 = await safeAdvanceRound({
  room: room2,
  isHost: true,
  nextQuestion: { id: 'q2', text: '10 + 20' },
  maxRounds: 5,
  nextRoundFn: async () => {
    throw new Error('Firebase connection closed permanently');
  },
  finishGameFn: async () => {},
});

assert(res2.success === false, 'Hard network failure must return success: false');
assert(res2.error !== undefined, 'Hard failure must return informative error message');

// Verify that room lock was released and host can retry immediately
let retrySuccess = false;
const resRetry = await safeAdvanceRound({
  room: room2,
  isHost: true,
  nextQuestion: { id: 'q2', text: '10 + 20' },
  maxRounds: 5,
  nextRoundFn: async (q) => {
    room2.currentRound = 2;
    room2.currentQuestion = q;
    retrySuccess = true;
  },
  finishGameFn: async () => {},
});

assert(resRetry.success === true, 'Subsequent retry must not be locked out by previous failure');
assert(retrySuccess === true, 'Retry must succeed and advance round');
console.log('  ✅ Hard failure gracefully handled, lock cleanly released, retry succeeded');

// 3. Test Corrupted State Self-Healing
console.log('\n--- Test 3: Corrupted State Self-Healing ---');
const corruptedRoom: any = {
  roomId: 'corrupted-room-9',
  roomCode: null,
  hostId: undefined,
  gameType: 'fast-math',
  currentRound: 'invalid-round',
  maxRounds: NaN,
  timer: null,
  scores: null,
  players: null,
  answers: undefined,
  submittedPlayers: 'not-an-array',
};

const repaired = repairCorruptedRoomState(corruptedRoom);
assert(typeof repaired.currentRound === 'number' && repaired.currentRound >= 1, 'Repaired round must be a valid number');
assert(typeof repaired.maxRounds === 'number' && repaired.maxRounds >= 1, 'Repaired maxRounds must be a valid number');
assert(typeof repaired.players === 'object' && repaired.players !== null, 'Repaired players must be an object');
assert(Array.isArray(repaired.submittedPlayers), 'Repaired submittedPlayers must be an array');
console.log('  ✅ Corrupted state repaired to valid schema with 0 crashes');

console.log('\n================================================================');
console.log('🎉 ALL FIREBASE FAILURE & RECOVERY TESTS PASSED! 🎉');
console.log('================================================================\n');
