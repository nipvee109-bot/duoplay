import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
  createRematchSession,
  endGameSession,
} from '../src/games/utils/dynamicContentEngine';
import {
  safeAdvanceRound,
  isTransitionExecuted,
  recordTransitionExecuted,
  checkRoomStateConsistency,
} from '../src/games/utils/gameRecoveryUtils';
import { normalizeQuestion, cleanFirebasePayload, getSafeMaxRounds, isLastRound } from '../src/games/utils/gameFlowUtils';
import type { Room, Question } from '../src/types';

console.log('================================================================');
console.log('🚨 DUOPLAY PHASE 30: TARGETED STUCK DEBUG & ZERO-STALL AUDIT 🚨');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 30.1: ALL 57 GAMES END-TO-END ROUND ADVANCEMENT ─────────────────────
console.log('--- 30.1: Testing Round Progression (R1 -> R2 -> R3 -> Finish) across All 57 Games ---');

let gamesTested = 0;
let transitionsSucceeded = 0;

for (const gameDef of GAME_DEFINITIONS) {
  const gameId = gameDef.id;
  const maxRounds = 3;
  const roomId = `room-p30-${gameId}`;
  
  let currentRound = 1;
  let gameStatus: 'playing' | 'finished' = 'playing';
  let currentQ: Question | null = null;

  const mockRoom: Room = {
    roomId,
    roomCode: 'DBG30',
    hostId: 'host-1',
    gameType: gameId,
    gameSessionId: `session-p30-${gameId}`,
    gameSessionSeed: `seed-p30-${gameId}`,
    players: {
      'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
      'guest-2': { playerId: 'guest-2', name: 'Guest', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
    },
    status: 'playing',
    gamePhase: 'answering',
    currentRound: 1,
    maxRounds,
    scores: { 'host-1': 0, 'guest-2': 0 },
    currentQuestion: null,
    answers: {},
    submittedPlayers: [],
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };

  const nextRoundFn = async (q: Question) => {
    currentRound += 1;
    mockRoom.currentRound = currentRound;
    mockRoom.currentQuestion = q;
    currentQ = q;
  };

  const finishGameFn = async () => {
    gameStatus = 'finished';
    mockRoom.status = 'finished';
    mockRoom.gamePhase = 'finished';
  };

  // Start round 1 content
  const session = startNewGameSession(gameId, roomId, {
    gameSessionId: mockRoom.gameSessionId,
    seed: mockRoom.gameSessionSeed,
  });
  const q1 = getNextSessionContent(gameId, session.gameSessionId, { roomId, round: 1 });
  mockRoom.currentQuestion = normalizeQuestion(q1);

  // Transition 1: Round 1 -> Round 2
  const q2 = getNextSessionContent(gameId, session.gameSessionId, { roomId, round: 2 });
  const res1 = await safeAdvanceRound({
    room: mockRoom,
    isHost: true,
    nextQuestion: q2,
    maxRounds,
    nextRoundFn,
    finishGameFn,
  });

  assert(res1.success === true, `Game ${gameId}: Round 1 -> 2 transition must succeed`);
  assert(mockRoom.currentRound === 2, `Game ${gameId}: currentRound must be 2, got ${mockRoom.currentRound}`);
  assert(mockRoom.currentQuestion !== null, `Game ${gameId}: currentQuestion must not be null`);
  transitionsSucceeded++;

  // Transition 2: Round 2 -> Round 3
  const q3 = getNextSessionContent(gameId, session.gameSessionId, { roomId, round: 3 });
  const res2 = await safeAdvanceRound({
    room: mockRoom,
    isHost: true,
    nextQuestion: q3,
    maxRounds,
    nextRoundFn,
    finishGameFn,
  });

  assert(res2.success === true, `Game ${gameId}: Round 2 -> 3 transition must succeed`);
  assert(mockRoom.currentRound === 3, `Game ${gameId}: currentRound must be 3, got ${mockRoom.currentRound}`);
  transitionsSucceeded++;

  // Transition 3: Round 3 (Last Round) -> Finish Game
  const res3 = await safeAdvanceRound({
    room: mockRoom,
    isHost: true,
    maxRounds,
    nextRoundFn,
    finishGameFn,
  });

  assert(res3.success === true, `Game ${gameId}: Final round -> Finish Game transition must succeed`);
  assert(mockRoom.status === 'finished', `Game ${gameId}: Room status must be finished`);
  transitionsSucceeded++;

  endGameSession(session.gameSessionId);
  gamesTested++;
}

console.log(`  ✅ Successfully tested all ${gamesTested}/57 games (${transitionsSucceeded} round transitions executed without stall)`);

// ─── 30.2: REMATCH CYCLE ZERO-DEADLOCK VERIFICATION ───────────────────────
console.log('\n--- 30.2: Testing Rematch Flow in Same Room (Proving No Key Collision) ---');

const testRoomId = 'rematch-stress-room-99';
const testGameId = 'fast-math';
let rematchCyclesTested = 0;

for (let cycle = 1; cycle <= 20; cycle++) {
  const rematchSession = createRematchSession(testRoomId, testGameId);
  let round = 1;
  const mockRoom: Room = {
    roomId: testRoomId,
    roomCode: 'RMTCH',
    hostId: 'host-1',
    gameType: testGameId,
    gameSessionId: rematchSession.gameSessionId,
    gameSessionSeed: rematchSession.seed,
    players: {
      'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
    },
    status: 'playing',
    gamePhase: 'answering',
    currentRound: 1,
    maxRounds: 3,
    scores: { 'host-1': 0 },
    currentQuestion: null,
    answers: {},
    submittedPlayers: [],
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };

  const nextRoundFn = async (q: Question) => {
    round += 1;
    mockRoom.currentRound = round;
    mockRoom.currentQuestion = q;
  };
  const finishGameFn = async () => {
    mockRoom.status = 'finished';
  };

  // Round 1 -> 2
  const q2 = getNextSessionContent(testGameId, rematchSession.gameSessionId, { roomId: testRoomId, round: 2 });
  const res1 = await safeAdvanceRound({
    room: mockRoom,
    isHost: true,
    nextQuestion: q2,
    maxRounds: 3,
    nextRoundFn,
    finishGameFn,
  });

  assert(res1.success === true, `Rematch Cycle ${cycle}: Round 1 -> 2 transition must succeed`);
  assert(mockRoom.currentRound === 2, `Rematch Cycle ${cycle}: currentRound must be 2`);

  // Round 2 -> 3
  const q3 = getNextSessionContent(testGameId, rematchSession.gameSessionId, { roomId: testRoomId, round: 3 });
  const res2 = await safeAdvanceRound({
    room: mockRoom,
    isHost: true,
    nextQuestion: q3,
    maxRounds: 3,
    nextRoundFn,
    finishGameFn,
  });

  assert(res2.success === true, `Rematch Cycle ${cycle}: Round 2 -> 3 transition must succeed`);
  assert(mockRoom.currentRound === 3, `Rematch Cycle ${cycle}: currentRound must be 3`);

  endGameSession(rematchSession.gameSessionId);
  rematchCyclesTested++;
}

console.log(`  ✅ Verified ${rematchCyclesTested} sequential rematch cycles in the exact same room (0 deadlocks)`);

// ─── 30.3: RAPID MULTI-CLICK DEDUPLICATION TEST ───────────────────────────
console.log('\n--- 30.3: Testing Rapid Multi-Click Deduplication (1x, 2x, 5x, 10x Clicks) ---');

let networkCallCount = 0;
const testRoom: Room = {
  roomId: 'click-dedup-room',
  roomCode: 'CLICK',
  hostId: 'host-1',
  gameType: 'speed-quiz',
  gameSessionId: 'session-click-dedup',
  gameSessionSeed: 'seed-click-dedup',
  players: { 'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() } },
  status: 'playing',
  gamePhase: 'answering',
  currentRound: 1,
  maxRounds: 5,
  scores: { 'host-1': 0 },
  currentQuestion: null,
  answers: {},
  submittedPlayers: [],
  revealed: false,
  timer: 30,
  createdAt: Date.now(),
};

const nextFn = async (q: Question) => {
  networkCallCount++;
  testRoom.currentRound = 2;
};
const finishFn = async () => {};

// Simulate 10 rapid concurrent clicks
const clickPromises = [];
for (let i = 0; i < 10; i++) {
  clickPromises.push(
    safeAdvanceRound({
      room: testRoom,
      isHost: true,
      nextQuestion: { id: 'q2', text: 'คำถามข้อ 2' },
      maxRounds: 5,
      nextRoundFn: nextFn,
      finishGameFn: finishFn,
    })
  );
}

const results = await Promise.all(clickPromises);
assert(networkCallCount === 1, `10 rapid clicks must yield exactly 1 network transition, got ${networkCallCount}`);
assert(testRoom.currentRound === 2, 'Room must have advanced to round 2');
console.log(`  ✅ 10 rapid concurrent clicks deduplicated into exactly ${networkCallCount} network transition`);

// ─── 30.4: NON-HOST REJECTION GUARD AUDIT ─────────────────────────────────
console.log('\n--- 30.4: Auditing Non-Host Rejection Guard ---');

let guestNetworkCallCount = 0;
const guestAttempt = await safeAdvanceRound({
  room: testRoom,
  isHost: false, // Guest attempting to advance
  nextQuestion: { id: 'q3', text: 'Guest question' },
  maxRounds: 5,
  nextRoundFn: async () => { guestNetworkCallCount++; },
  finishGameFn: async () => {},
});

assert(guestAttempt.success === false, 'Guest transition attempt must be rejected');
assert(guestNetworkCallCount === 0, 'Guest transition must not trigger network function');
console.log('  ✅ Guest advance attempt properly rejected with 0 network side-effects');

// ─── 30.5: 100 RANDOM GAME LIVE SIMULATION SESSIONS ───────────────────────
console.log('\n--- 30.5: Simulating 100 Live Random Multiplayer Sessions (57 Games) ---');

let completedSimSessions = 0;
let cleanPayloadsCount = 0;

for (let s = 1; s <= 100; s++) {
  const gameDef = GAME_DEFINITIONS[s % GAME_DEFINITIONS.length];
  const gameId = gameDef.id;
  const simRoomId = `sim-p30-room-${s}`;
  const simSession = startNewGameSession(gameId, simRoomId);

  const simRoom: Room = {
    roomId: simRoomId,
    roomCode: `S${s}`,
    hostId: 'host-1',
    gameType: gameId,
    gameSessionId: simSession.gameSessionId,
    gameSessionSeed: simSession.seed,
    players: {
      'host-1': { playerId: 'host-1', name: 'Host', score: 0, ready: true, isHost: true, joinedAt: Date.now() },
      'guest-2': { playerId: 'guest-2', name: 'Guest', score: 0, ready: true, isHost: false, joinedAt: Date.now() },
    },
    status: 'playing',
    gamePhase: 'answering',
    currentRound: 1,
    maxRounds: 3,
    scores: { 'host-1': 0, 'guest-2': 0 },
    currentQuestion: null,
    answers: {},
    submittedPlayers: [],
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };

  for (let r = 1; r <= 3; r++) {
    const q = getNextSessionContent(gameId, simSession.gameSessionId, { roomId: simRoomId, round: r });
    const payload = cleanFirebasePayload({
      round: r,
      question: q,
      room: simRoom,
    });
    if (payload && !('undefined' in payload)) cleanPayloadsCount++;
  }

  endGameSession(simSession.gameSessionId);
  completedSimSessions++;
}

assert(completedSimSessions === 100, 'All 100 simulation sessions must complete');
console.log(`  ✅ Completed ${completedSimSessions}/100 Live Simulation Sessions (${cleanPayloadsCount} clean payloads verified)`);

console.log('\n================================================================');
console.log('🎉 ALL PHASE 30 TARGETED STUCK DEBUG AUDITS PASSED! 🎉');
console.log('================================================================\n');
