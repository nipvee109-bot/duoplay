import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  safeAdvanceRound,
} from '../src/games/utils/gameRecoveryUtils';
import { startNewGameSession, getNextSessionContent, endGameSession } from '../src/games/utils/dynamicContentEngine';
import { normalizeQuestion } from '../src/games/utils/gameFlowUtils';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('🛡️ DUOPLAY TEST: HOST / GUEST AUTHORITY & MIGRATION TEST 🛡️');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// Test 1: Guest is strictly blocked from advancing round
console.log('--- Test 1: Guest Block Verification across 57 Games ---');
for (const gameDef of GAME_DEFINITIONS) {
  const gameId = gameDef.id;
  const mockRoom: Room = {
    roomId: `hg-room-${gameId}`,
    roomCode: 'HG001',
    hostId: 'host-player-1',
    gameType: gameId,
    gameSessionId: `hg-sess-${gameId}`,
    gameSessionSeed: `hg-seed-${gameId}`,
    players: {
      'host-player-1': { playerId: 'host-player-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
      'guest-player-2': { playerId: 'guest-player-2', name: 'Guest 1', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
      'guest-player-3': { playerId: 'guest-player-3', name: 'Guest 2', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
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

  let nextRoundInvoked = false;
  const res = await safeAdvanceRound({
    room: mockRoom,
    isHost: false, // Guest
    nextQuestion: { id: 'q-guest', text: 'Blocked Q' },
    maxRounds: 5,
    nextRoundFn: async () => { nextRoundInvoked = true; },
    finishGameFn: async () => {},
  });

  assert(res.success === false, `Game ${gameId}: Guest round advance must be rejected`);
  assert(nextRoundInvoked === false, `Game ${gameId}: Guest round advance must not invoke network call`);
}
console.log('  ✅ Verified Guest advance blocked for all 57 games');

// Test 2: Host Migration Recovery (Host disconnects, Guest becomes new Host)
console.log('\n--- Test 2: Host Migration Recovery ---');
const roomWithMigration: Room = {
  roomId: 'migration-room-1',
  roomCode: 'MIGR8',
  hostId: 'host-player-1',
  gameType: 'fast-math',
  gameSessionId: 'migration-session-1',
  gameSessionSeed: 'migration-seed-1',
  players: {
    'host-player-1': { playerId: 'host-player-1', name: 'Host Old', score: 10, ready: true, isHost: true, joinedAt: Date.now() },
    'guest-player-2': { playerId: 'guest-player-2', name: 'Guest New Host', score: 8, ready: true, isHost: false, joinedAt: Date.now() },
  },
  status: 'playing',
  gamePhase: 'answering',
  currentRound: 2,
  maxRounds: 5,
  scores: { 'host-player-1': 10, 'guest-player-2': 8 },
  currentQuestion: { id: 'q-2', text: '12 + 15 = ?' },
  answers: {},
  submittedPlayers: [],
  revealed: false,
  timer: 30,
  createdAt: Date.now(),
};

// Simulate Host disconnect & migration: guest-player-2 becomes new host
delete roomWithMigration.players['host-player-1'];
roomWithMigration.hostId = 'guest-player-2';
roomWithMigration.players['guest-player-2'].isHost = true;

let migrationRoundAdvancementSuccess = false;
const session = startNewGameSession('fast-math', roomWithMigration.roomId, {
  gameSessionId: roomWithMigration.gameSessionId,
  seed: roomWithMigration.gameSessionSeed,
});
const q3 = getNextSessionContent('fast-math', session.gameSessionId, { roomId: roomWithMigration.roomId, round: 3 });

const resMigration = await safeAdvanceRound({
  room: roomWithMigration,
  isHost: true, // Now host
  nextQuestion: q3,
  maxRounds: 5,
  nextRoundFn: async (q) => {
    roomWithMigration.currentRound = 3;
    roomWithMigration.currentQuestion = q;
    migrationRoundAdvancementSuccess = true;
  },
  finishGameFn: async () => {},
});

assert(resMigration.success === true, 'Migrated host must be able to advance round');
assert(migrationRoundAdvancementSuccess === true, 'Migrated host round advance must succeed');
assert(roomWithMigration.currentRound === 3, 'Room round must advance to 3');
endGameSession(session.gameSessionId);

console.log('  ✅ Verified Host migration flow: new host seamlessly advances round without deadlock');

console.log('\n================================================================');
console.log('🎉 HOST / GUEST AUTHORITY & MIGRATION TESTS PASSED! 🎉');
console.log('================================================================\n');
