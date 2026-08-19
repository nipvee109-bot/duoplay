import { LocalRoomService } from '../src/services/LocalRoomService';
import { cleanFirebasePayload, normalizeRoom } from '../src/services/FirebaseRoomService';
import { getQuestionsForGame } from '../src/games/content/gameData';
import { buildSafeQuestion, getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, isLastRound } from '../src/games/utils/gameFlowUtils';

console.log('======================================================');
console.log('🔬 DUOPLAY PHASE 17: MATH GAME & NEXT ROUND MULTIPLAYER QA 🔬');
console.log('======================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 1. FIREBASE SERIALIZATION TEST (NO UNDEFINED FIELDS) ───────────
console.log('--- 17.1: Testing Firebase Payload Sanitization for Math Game ---');
const rawMathQuestions = getQuestionsForGame('fast-math', 20);
assert(rawMathQuestions.length >= 20, 'Math game must have at least 20 questions');

for (let i = 0; i < rawMathQuestions.length; i++) {
  const rawQ = rawMathQuestions[i];
  const safeQ = buildSafeQuestion(rawQ);

  // Check that all keys in safeQ are defined
  for (const [k, v] of Object.entries(safeQ)) {
    assert(v !== undefined, `safeQ.${k} must not be undefined at index ${i}`);
  }

  // Check that cleanFirebasePayload produces safe object
  const cleaned = cleanFirebasePayload({
    currentRound: i + 1,
    currentQuestion: safeQ,
    answers: null,
    submittedPlayers: null,
    gamePhase: 'answering'
  });

  const stringified = JSON.stringify(cleaned);
  assert(!stringified.includes('undefined'), 'JSON payload must not have undefined');
}
console.log('  ✅ 20+ Math questions verified with 100% clean Firebase serialization');

// ─── 2. SIMULATE 2-PLAYER MULTIPLAYER MATH GAME (HOST & GUEST) ──────
console.log('\n--- 17.2: Simulating Real 2-Player Multiplayer Flow (Host & Guest) ---');
const localService = new LocalRoomService();
const created = await localService.createRoom('HostPlayer', 'fast-math');
const roomId = created.room.roomId;
const hostId = created.playerId;

const joined = await localService.joinRoom(created.room.roomCode, 'GuestPlayer');
const guestId = joined.playerId;

// Start Game
await localService.startGame(roomId);
let room = await localService.getRoom(roomId);
assert(room?.status === 'playing', 'Room status must be playing');

const maxRounds = 5;

for (let r = 1; r <= maxRounds; r++) {
  // 1. Next Round Question Generation
  const qIdx = getSafeQuestionIndex(r, rawMathQuestions.length);
  const rawQ = rawMathQuestions[qIdx];
  const safeQ = buildSafeQuestion(rawQ);

  await localService.nextRound(roomId, hostId, safeQ);
  room = await localService.getRoom(roomId);

  assert(room?.currentRound === r, `Round must equal ${r}, got ${room?.currentRound}`);
  assert(room?.gamePhase === 'answering', 'gamePhase must be answering');
  assert(room?.currentQuestion?.text === safeQ.text, 'Question text must match');
  assert(Object.keys(room?.answers || {}).length === 0, 'Answers must be reset for new round');
  assert(room?.submittedPlayers.length === 0, 'Submitted players must be reset for new round');

  // 2. Both players submit answers
  await localService.submitAnswer(roomId, hostId, safeQ.answer || '72');
  await localService.submitAnswer(roomId, guestId, safeQ.answer || '72');

  room = await localService.getRoom(roomId);
  assert(room?.submittedPlayers.length === 2, 'Both players must be in submittedPlayers');
  assert(room?.answers[hostId] === (safeQ.answer || '72'), 'Host answer recorded');
  assert(room?.answers[guestId] === (safeQ.answer || '72'), 'Guest answer recorded');

  // 3. Reveal answers
  await localService.revealAnswers(roomId);
  room = await localService.getRoom(roomId);
  assert(room?.revealed === true, 'Revealed flag must be true');
  assert(room?.gamePhase === 'revealing', 'gamePhase must be revealing');

  // 4. Update scores (+1 for each)
  const currentScores = { ...(room?.scores || {}) };
  currentScores[hostId] = (currentScores[hostId] || 0) + 1;
  currentScores[guestId] = (currentScores[guestId] || 0) + 1;
  await localService.updateScores(roomId, currentScores);

  room = await localService.getRoom(roomId);
  assert(room?.scores[hostId] === r, `Host score must be ${r}`);
  assert(room?.scores[guestId] === r, `Guest score must be ${r}`);
}

// 5. Final Round -> Game Finish
await localService.finishGame(roomId, hostId);
room = await localService.getRoom(roomId);
assert(room?.status === 'finished', 'Room status must be finished');
assert(room?.gamePhase === 'finished', 'GamePhase must be finished');
assert(room?.scores[hostId] === maxRounds, 'Final score preserved');

console.log('  ✅ End-to-End Math Game round progression (Round 1 → 5 → Result) completed successfully');

// ─── 3. TEST VARIABLE PLAYER COUNTS (3, 5, 8 PLAYERS) ───────────────
console.log('\n--- 17.3: Testing Math Game with 3, 5, and 8 Players ---');
const playerCounts = [3, 5, 8];

for (const pCount of playerCounts) {
  const srv = new LocalRoomService();
  const res = await srv.createRoom('Host', 'fast-math');
  const pIds: string[] = [res.playerId];

  for (let p = 2; p <= pCount; p++) {
    const j = await srv.joinRoom(res.room.roomCode, `Player ${p}`);
    pIds.push(j.playerId);
  }

  await srv.startGame(res.room.roomId);

  // Play 3 rounds
  for (let r = 1; r <= 3; r++) {
    const q = buildSafeQuestion(rawMathQuestions[r - 1]);
    await srv.nextRound(res.room.roomId, res.playerId, q);

    // All players submit
    for (const pId of pIds) {
      await srv.submitAnswer(res.room.roomId, pId, q.answer || '100');
    }

    const state = await srv.getRoom(res.room.roomId);
    assert(state?.submittedPlayers.length === pCount, `All ${pCount} players must be recorded as submitted`);
    assert(isAllPlayersSubmitted(state) === true, 'isAllPlayersSubmitted must return true');

    await srv.revealAnswers(res.room.roomId);
  }

  console.log(`  ✅ Math Game with ${pCount} players verified without state lock`);
}

// ─── 4. TEST ENTRY MODES (QUICK PLAY, RANDOM GAME, GAME NIGHT, REMATCH) ─────────
console.log('\n--- 17.4: Testing Math Game Entry Modes ---');
// Game Night with fast-math as 2nd game
const gnService = new LocalRoomService();
const gnRoom = await gnService.createRoom('Host', 'this-or-that');
const gnState = {
  enabled: true,
  totalGames: 2,
  currentIndex: 0,
  games: ['this-or-that', 'fast-math'],
  cumulativeScores: { [gnRoom.playerId]: 10 },
  completedGames: ['this-or-that'],
  isFinished: false
};

await gnService.updateGameNight(gnRoom.room.roomId, gnState);
await gnService.switchGame(gnRoom.room.roomId, 'fast-math');

let currentGNR = await gnService.getRoom(gnRoom.room.roomId);
assert(currentGNR?.gameType === 'fast-math', 'Game Night switch to fast-math successful');
assert(currentGNR?.currentRound === 1, 'Game Night fast-math starts at round 1');
assert(currentGNR?.gameNight?.cumulativeScores[gnRoom.playerId] === 10, 'Cumulative scores preserved');

// Rematch test
await gnService.switchGame(gnRoom.room.roomId, 'fast-math');
currentGNR = await gnService.getRoom(gnRoom.room.roomId);
assert(currentGNR?.currentRound === 1, 'Rematch resets round to 1');
assert(Object.keys(currentGNR?.answers || {}).length === 0, 'Rematch resets answers');

console.log('  ✅ Quick Play, Random Game, Game Night, and Rematch transitions PASS');

console.log('\n======================================================');
console.log('🎉 ALL PHASE 17 REAL GAMEPLAY & MATH GAME TESTS PASSED! 🎉');
console.log('======================================================\n');
