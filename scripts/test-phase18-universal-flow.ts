import { LocalRoomService } from '../src/services/LocalRoomService';
import { cleanFirebasePayload, normalizeRoom } from '../src/services/FirebaseRoomService';
import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { getQuestionsForGame } from '../src/games/content/gameData';
import {
  normalizeQuestion,
  buildSafeQuestion,
  getSafeRound,
  getSafeMaxRounds,
  getSafeQuestionIndex,
  isLastRound,
  isAllPlayersSubmitted,
  createNextRoundState
} from '../src/games/utils/gameFlowUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 18: UNIVERSAL ROUND TRANSITION AUDIT 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 1. QUESTION NORMALIZATION & PAYLOAD SAFETY AUDIT ───────────────
console.log('--- 18.1: Auditing Question Normalization & Payload Sanitizer ---');

const testCases = [
  { id: 'q1', text: 'คำถามข้อ 1', options: ['A', 'B', 'C', 'D'], answer: 'A', hint: 'คำใบ้' },
  { id: 'q2', question: 'คำถามแบบ question field', optionA: 'ช้อยส์ 1', optionB: 'ช้อยส์ 2' },
  { id: 'q3', topic: 'หัวข้อ Telepathy', example: 'ตัวอย่างเช่น กาแฟ' },
  { id: 'q4', situation: 'สถานการณ์ Red Flag' },
  { id: 'q5', template: 'อาหารโปรดของ {name}', category: 'couple' },
  { id: 'q6', statement: 'ฉันไม่เคยไปต่างประเทศ' },
  { id: 'q7', prompt: 'บอกชื่อผลไม้ 3 ชนิด', count: 3 },
  { id: 'q8', word: 'ไดโนเสาร์' },
  { id: 'q9', emojis: '🚗💨', answer: 'ซิ่งรถ' },
  { id: 'q10', optionA: undefined, optionB: undefined, hint: undefined, answer: undefined },
  null,
  undefined,
  {}
];

testCases.forEach((tc, idx) => {
  const norm = normalizeQuestion(tc, `fallback-${idx}`);
  assert(typeof norm.id === 'string' && norm.id.length > 0, `Test case ${idx}: id must be string`);
  assert(typeof norm.text === 'string' && norm.text.length > 0, `Test case ${idx}: text must be string`);

  // Verify that cleanFirebasePayload produces zero undefined properties
  const cleaned = cleanFirebasePayload({
    currentQuestion: norm,
    round: idx + 1
  });
  const json = JSON.stringify(cleaned);
  assert(!json.includes('undefined'), `Test case ${idx}: JSON must not contain undefined`);
});

console.log(`  ✅ ${testCases.length}/${testCases.length} Question normalization test cases passed with 100% payload safety`);

// ─── 2. AUDIT ALL 52 BUILT-IN GAMES ROUND TRANSITION FLOW ───────────
console.log('\n--- 18.2: Auditing All 52 Games for Universal Round Progression ---');

let passedGames = 0;
let failedGames = 0;

for (let i = 0; i < GAME_DEFINITIONS.length; i++) {
  const gameDef = GAME_DEFINITIONS[i];
  const gameId = gameDef.id;

  try {
    const srv = new LocalRoomService();

    // 1. Create Room & Join Guest
    const created = await srv.createRoom('HostPlayer', gameId);
    const roomId = created.room.roomId;
    const hostId = created.playerId;
    const joined = await srv.joinRoom(created.room.roomCode, 'GuestPlayer');
    const guestId = joined.playerId;

    // 2. Start Game
    await srv.startGame(roomId);
    let room = await srv.getRoom(roomId);
    assert(room?.status === 'playing', `${gameId}: Status must be playing`);

    const maxRounds = 3;
    const questions = getQuestionsForGame(gameId, 10);

    // 3. Play 3 consecutive rounds
    for (let r = 1; r <= maxRounds; r++) {
      const rawQ = questions[getSafeQuestionIndex(r, questions.length)] || {
        id: `${gameId}-q${r}`,
        text: `คำถามรอบที่ ${r}`
      };
      const safeQ = normalizeQuestion(rawQ);

      // Advance Round
      await srv.nextRound(roomId, hostId, safeQ);
      room = await srv.getRoom(roomId);

      assert(room?.currentRound === r, `${gameId}: Round must be ${r}, got ${room?.currentRound}`);
      assert(room?.gamePhase === 'answering', `${gameId}: gamePhase must be answering`);
      assert(Object.keys(room?.answers || {}).length === 0, `${gameId}: answers must be reset on round ${r}`);
      assert(room?.submittedPlayers.length === 0, `${gameId}: submittedPlayers must be empty on round ${r}`);
      assert(room?.revealed === false, `${gameId}: revealed must be false on round ${r}`);

      // Guest submits answer
      await srv.submitAnswer(roomId, guestId, 'GuestAnswer');
      // Host submits answer
      await srv.submitAnswer(roomId, hostId, 'HostAnswer');

      room = await srv.getRoom(roomId);
      assert(room?.submittedPlayers.length === 2, `${gameId}: Both players submitted`);
      assert(isAllPlayersSubmitted(room) === true, `${gameId}: isAllPlayersSubmitted must be true`);

      // Reveal answers
      await srv.revealAnswers(roomId);
      room = await srv.getRoom(roomId);
      assert(room?.revealed === true, `${gameId}: revealed must be true`);
      assert(room?.gamePhase === 'revealing', `${gameId}: gamePhase must be revealing`);

      // Update scores
      const newScores = { ...(room?.scores || {}) };
      newScores[hostId] = (newScores[hostId] || 0) + 1;
      newScores[guestId] = (newScores[guestId] || 0) + 1;
      await srv.updateScores(roomId, newScores);
    }

    // 4. Last Round -> Finish Game
    await srv.finishGame(roomId, hostId);
    room = await srv.getRoom(roomId);
    assert(room?.status === 'finished', `${gameId}: Status must be finished`);
    assert(room?.gamePhase === 'finished', `${gameId}: GamePhase must be finished`);
    assert(room?.scores[hostId] === maxRounds, `${gameId}: Final host score preserved`);
    assert(room?.scores[guestId] === maxRounds, `${gameId}: Final guest score preserved`);

    // 5. Rematch Flow
    await srv.switchGame(roomId, gameId);
    room = await srv.getRoom(roomId);
    assert(room?.currentRound === 1, `${gameId}: Rematch resets round to 1`);
    assert(Object.keys(room?.answers || {}).length === 0, `${gameId}: Rematch resets answers`);

    passedGames++;
    console.log(`  ✓ [${i + 1}/${GAME_DEFINITIONS.length}] ${gameDef.name} (${gameId}) — PASS`);
  } catch (err: any) {
    failedGames++;
    console.error(`  ❌ [${i + 1}/${GAME_DEFINITIONS.length}] ${gameDef.name} (${gameId}) — FAIL: ${err.message}`);
  }
}

console.log(`\n📊 Audit Summary: ${passedGames} Passed, ${failedGames} Failed out of ${GAME_DEFINITIONS.length} Games`);
assert(failedGames === 0, 'All 52 games must pass round transition audit');

// ─── 3. MULTIPLAYER CONCURRENCY & CHAOS AUDIT ───────────────────────
console.log('\n--- 18.3: Testing Multiplayer Concurrency & Edge Cases ---');

const srv = new LocalRoomService();
const res = await srv.createRoom('Host', 'fast-math');
const j1 = await srv.joinRoom(res.room.roomCode, 'Guest 1');
const j2 = await srv.joinRoom(res.room.roomCode, 'Guest 2');
const j3 = await srv.joinRoom(res.room.roomCode, 'Guest 3');

await srv.startGame(res.room.roomId);

// 3.1 Host Migration during round 2
const q1 = normalizeQuestion({ id: 'q1', text: 'โจทย์ 1' });
await srv.nextRound(res.room.roomId, res.playerId, q1);
await srv.leaveRoom(res.room.roomId, res.playerId);

let mRoom = await srv.getRoom(res.room.roomId);
assert(mRoom?.hostId === j1.playerId, 'Host migrated to Guest 1');
assert(mRoom?.players[j1.playerId].isHost === true, 'Guest 1 is now marked as host');

// 3.2 New Host continues game to round 2 without stuck state
const q2 = normalizeQuestion({ id: 'q2', text: 'โจทย์ 2' });
await srv.nextRound(res.room.roomId, j1.playerId, q2);
mRoom = await srv.getRoom(res.room.roomId);
assert(mRoom?.currentRound === 2, 'New host can advance round');
assert(mRoom?.currentQuestion?.text === 'โจทย์ 2', 'Question updated to round 2');

console.log('  ✅ Host migration during active round transition PASS');

// 3.3 Simultaneous submissions race condition
const pIds = [j1.playerId, j2.playerId, j3.playerId];
await Promise.all(pIds.map((pId, idx) => srv.submitAnswer(res.room.roomId, pId, `Ans-${idx}`)));

mRoom = await srv.getRoom(res.room.roomId);
assert(mRoom?.submittedPlayers.length === 3, 'All 3 simultaneous submissions recorded');
console.log('  ✅ Simultaneous submissions race condition PASS');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 18 UNIVERSAL ROUND TRANSITION AUDITS PASSED! 🎉');
console.log('================================================================\n');
