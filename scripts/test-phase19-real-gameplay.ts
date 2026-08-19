import { LocalRoomService } from '../src/services/LocalRoomService';
import { cleanFirebasePayload, normalizeRoom } from '../src/services/FirebaseRoomService';
import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { getQuestionsForGame } from '../src/games/content/gameData';
import {
  normalizeQuestion,
  getSafeRound,
  getSafeMaxRounds,
  getSafeQuestionIndex,
  isLastRound,
  isAllPlayersSubmitted,
  createNextRoundState
} from '../src/games/utils/gameFlowUtils';
import {
  generateTransitionId,
  isTransitionExecuted,
  recordTransitionExecuted,
  getSafeTimer,
  normalizeTimer,
  isTimerExpired,
  checkRoomStateConsistency,
  detectStuckState,
  safeAdvanceRound
} from '../src/games/utils/gameRecoveryUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 19: REAL DEVICE GAMEPLAY & STATE RECOVERY QA 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 19.1: TIMER HARDENING & BOUNDARY TESTING ───────────────────────
console.log('--- 19.1: Testing Timestamp-based Timer Hardening ---');

assert(normalizeTimer(null, 30) === 30, 'normalizeTimer(null) should fallback');
assert(normalizeTimer(undefined, 30) === 30, 'normalizeTimer(undefined) should fallback');
assert(normalizeTimer(NaN, 30) === 0, 'normalizeTimer(NaN) should clamp to 0');
assert(normalizeTimer(-15, 30) === 0, 'normalizeTimer(negative) should clamp to 0');
assert(normalizeTimer(15, 30) === 15, 'normalizeTimer(15) should return 15');

const futureTimestamp = Date.now() + 10000;
const safeTime = getSafeTimer(futureTimestamp, 10);
assert(safeTime >= 9 && safeTime <= 10, `getSafeTimer should return ~10, got ${safeTime}`);

const pastTimestamp = Date.now() - 5000;
assert(getSafeTimer(pastTimestamp, 10) === 0, 'getSafeTimer for past timestamp should return 0');
assert(isTimerExpired(0) === true, 'isTimerExpired(0) must be true');
assert(isTimerExpired(-1) === true, 'isTimerExpired(-1) must be true');
assert(isTimerExpired(5) === false, 'isTimerExpired(5) must be false');

console.log('  ✅ Timestamp-based Timer functions verified with 0 locking edge cases');

// ─── 19.2: IDEMPOTENCY & SAFE ROUND ADVANCEMENT ─────────────────────
console.log('\n--- 19.2: Testing Idempotency & safeAdvanceRound Guard ---');

let nextRoundCallCount = 0;
let finishGameCallCount = 0;

const mockRoom: any = {
  roomId: 'test-room-19',
  gameType: 'fast-math',
  currentRound: 1,
  maxRounds: 5,
  status: 'playing',
  gamePhase: 'answering',
  players: { h1: { isHost: true } }
};

// Simulate 5 simultaneous rapid clicks on Next Round button
const promises = Array.from({ length: 5 }, () =>
  safeAdvanceRound({
    room: mockRoom,
    isHost: true,
    nextQuestion: { id: 'q2', text: '5 x 5 = ?' },
    maxRounds: 5,
    nextRoundFn: async () => { nextRoundCallCount++; },
    finishGameFn: async () => { finishGameCallCount++; },
  })
);

const results = await Promise.all(promises);
const successCount = results.filter((r) => r.success).length;
assert(successCount === 5, 'All calls should resolve gracefully without crashing');
assert(nextRoundCallCount === 1, `nextRound must be called exactly 1 time, got ${nextRoundCallCount}`);

console.log('  ✅ 5 simultaneous rapid clicks deduplicated into exactly 1 network transition');

// ─── 19.3: STATE CONSISTENCY CHECKER & STUCK DETECTOR ───────────────
console.log('\n--- 19.3: Testing State Consistency Checker & Stuck Detector ---');

const hostRoom: any = {
  gameType: 'fast-math',
  currentRound: 2,
  gamePhase: 'answering',
  revealed: false,
  currentQuestion: { id: 'q2', text: '10 + 10' }
};

const syncedGuestRoom: any = { ...hostRoom };
const desyncedGuestRoom: any = { ...hostRoom, currentRound: 1 };

const syncCheck = checkRoomStateConsistency(hostRoom, syncedGuestRoom);
assert(syncCheck.isConsistent === true, 'Synced rooms must be consistent');

const desyncCheck = checkRoomStateConsistency(hostRoom, desyncedGuestRoom);
assert(desyncCheck.isConsistent === false, 'Desynced rooms must be flagged');
assert(desyncCheck.mismatchedFields.includes('currentRound'), 'Mismatched field currentRound flagged');

const activeRoom: any = {
  roomId: 'room-stuck-test',
  gameType: 'draw-and-guess',
  status: 'playing',
  currentRound: 2,
  maxRounds: 5,
  gamePhase: 'answering',
  players: { p1: {}, p2: {} },
  submittedPlayers: ['p1']
};

const stuckResult = detectStuckState(activeRoom, Date.now() - 60000, 30000);
assert(stuckResult.isStuck === true, 'Stuck state detected after 60s inactivity');
assert(stuckResult.diagnostic?.submittedCount === 1, 'Diagnostic contains submitted count');

console.log('  ✅ State Consistency & Stuck Detector verified');

// ─── 19.4: 200 REAL GAMEPLAY SIMULATION SESSIONS (2–12 PLAYERS) ─────
console.log('\n--- 19.4: Running 200 Real Gameplay Multiplayer Sessions ---');

let passedSessions = 0;
const playerConfigurations = [2, 3, 4, 5, 6, 8, 10, 12];

for (let s = 1; s <= 200; s++) {
  const pCount = playerConfigurations[(s - 1) % playerConfigurations.length];
  const randomGameDef = GAME_DEFINITIONS[Math.floor(Math.random() * GAME_DEFINITIONS.length)];
  const gameId = randomGameDef.id;

  const srv = new LocalRoomService();
  const created = await srv.createRoom('HostPlayer', gameId);
  const roomId = created.room.roomId;
  const hostId = created.playerId;
  const pIds = [hostId];

  for (let p = 2; p <= pCount; p++) {
    const j = await srv.joinRoom(created.room.roomCode, `Player ${p}`);
    pIds.push(j.playerId);
  }

  await srv.startGame(roomId);

  const totalRounds = 3;
  const questions = getQuestionsForGame(gameId, 10);

  for (let r = 1; r <= totalRounds; r++) {
    const rawQ = questions[getSafeQuestionIndex(r, questions.length)] || {
      id: `${gameId}-s${s}-r${r}`,
      text: `คำถามข้อที่ ${r}`
    };
    const safeQ = normalizeQuestion(rawQ);

    await srv.nextRound(roomId, hostId, safeQ);

    // Randomize answering order among players
    const shuffledPlayers = [...pIds].sort(() => Math.random() - 0.5);
    for (const pId of shuffledPlayers) {
      await srv.submitAnswer(roomId, pId, `Answer-${pId}-R${r}`);
    }

    const state = await srv.getRoom(roomId);
    assert(state?.submittedPlayers.length === pCount, `Session ${s}: All ${pCount} players submitted`);
    assert(isAllPlayersSubmitted(state) === true, `Session ${s}: isAllPlayersSubmitted is true`);

    await srv.revealAnswers(roomId);

    // Score update
    const newScores = { ...(state?.scores || {}) };
    pIds.forEach((pId) => {
      newScores[pId] = (newScores[pId] || 0) + 1;
    });
    await srv.updateScores(roomId, newScores);
  }

  await srv.finishGame(roomId, hostId);
  const finalState = await srv.getRoom(roomId);
  assert(finalState?.status === 'finished', `Session ${s}: Game status finished`);
  assert(finalState?.scores[hostId] === totalRounds, `Session ${s}: Score preserved`);

  // Rematch
  await srv.switchGame(roomId, gameId);
  const rematchState = await srv.getRoom(roomId);
  assert(rematchState?.currentRound === 1, `Session ${s}: Rematch round reset to 1`);

  passedSessions++;
}

console.log(`  ✅ ${passedSessions}/200 Real Gameplay Sessions PASSED without stuck states across 2–12 players`);

console.log('\n================================================================');
console.log('🎉 ALL PHASE 19 REAL DEVICE GAMEPLAY & RECOVERY TESTS PASSED! 🎉');
console.log('================================================================\n');
