import { safeAdvanceRound, repairCorruptedRoomState } from '../src/games/utils/gameRecoveryUtils';
import { rateLimitService } from '../src/services/rateLimitService';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('🛡️ DUOPLAY PHASE 33: MULTIPLAYER ABUSE RESISTANCE TEST 🛡️');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Rapid Action & Rate Limiting Test
console.log('--- 1. Rate Limiting Floods ---');
assert(rateLimitService.checkChatLimit('player1') === true, 'First chat message must pass');
assert(rateLimitService.checkChatLimit('player1') === false, 'Immediate second chat message must be blocked by rate limit');

assert(rateLimitService.checkRoomCreateLimit('player1') === true, 'First room create must pass');
assert(rateLimitService.checkRoomCreateLimit('player1') === false, 'Immediate second room create must be blocked by rate limit');
console.log('  ✅ Verified chat & room create rate limits flood protection');

// 2. Multi-Click & Duplicate Submission Test
console.log('\n--- 2. Multi-Click & Duplicate Transition Abuse ---');
const room: Room = {
  roomId: 'abuse-room-1',
  roomCode: 'ABUS1',
  hostId: 'host-1',
  gameType: 'fast-math',
  gameSessionId: 'abuse-sess-1',
  gameSessionSeed: 'abuse-seed-1',
  players: {
    'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
    'guest-2': { playerId: 'guest-2', name: 'Guest', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
  },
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
const transitionPromises = [];
for (let i = 0; i < 20; i++) {
  transitionPromises.push(
    safeAdvanceRound({
      room,
      isHost: true,
      nextQuestion: { id: 'q-abuse-2', text: 'Abuse Test Q' },
      maxRounds: 5,
      nextRoundFn: async (q) => {
        executions++;
        room.currentRound = 2;
        room.currentQuestion = q;
      },
      finishGameFn: async () => {},
    })
  );
}

await Promise.all(transitionPromises);
assert(executions === 1, `Expected exactly 1 transition from 20 concurrent clicks, got ${executions}`);
console.log(`  ✅ 20 concurrent spam clicks safely deduplicated to exactly ${executions} execution`);

// 3. Guest Unauthorized Host Impersonation
console.log('\n--- 3. Guest Unauthorized Transition Attempt ---');
let guestHacked = false;
const guestRes = await safeAdvanceRound({
  room,
  isHost: false, // Unauthorized guest
  nextQuestion: { id: 'q-hack', text: 'Hack' },
  maxRounds: 5,
  nextRoundFn: async () => { guestHacked = true; },
  finishGameFn: async () => {},
});

assert(guestRes.success === false, 'Guest advance must fail');
assert(guestHacked === false, 'Guest must not execute nextRound callback');
console.log('  ✅ Guest host impersonation successfully blocked');

// 4. Corrupted State / Garbage Payload Recovery
console.log('\n--- 4. Malformed / Injected Garbage State Recovery ---');
const malformedRoom: any = {
  roomId: 'malformed-1',
  roomCode: 12345, // Invalid type
  hostId: null,
  currentRound: -99,
  maxRounds: 'ten',
  players: 'string_instead_of_object',
};

const fixed = repairCorruptedRoomState(malformedRoom);
assert(typeof fixed.roomId === 'string', 'Fixed room must have string roomId');
assert(typeof fixed.currentRound === 'number' && fixed.currentRound >= 1, 'Fixed round must be >= 1');
assert(typeof fixed.maxRounds === 'number' && fixed.maxRounds >= 1, 'Fixed maxRounds must be valid number');
assert(typeof fixed.players === 'object' && fixed.players !== null, 'Fixed players must be object');
console.log('  ✅ Malformed room state successfully self-healed');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 33 MULTIPLAYER ABUSE TESTS PASSED! 🎉');
console.log('================================================================\n');
