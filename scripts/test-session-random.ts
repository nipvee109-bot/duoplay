import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  startNewGameSession,
  getNextSessionContent,
  endGameSession,
  createRematchSession,
  generateMathQuestion,
  createGameSessionSeed,
} from '../src/games/utils/dynamicContentEngine';
import { cleanFirebasePayload } from '../src/games/utils/gameFlowUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 25: NEW GAME SESSION RANDOMIZATION QA 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 25.1: CRYPTOGRAPHIC SEED UNIQUENESS AUDIT ───────────────────────
console.log('--- 25.1: Auditing Cryptographic Session Seed Generation ---');

const seeds = new Set<string>();
for (let i = 0; i < 100; i++) {
  const seed = createGameSessionSeed();
  assert(Boolean(seed && seed.length >= 8), `Seed #${i} must be non-empty`);
  assert(!seeds.has(seed), `Seed #${i} must be unique`);
  seeds.add(seed);
}
console.log('  ✅ 100/100 Unique cryptographic seeds generated with 0 collisions');

// ─── 25.2: SAME GAME RESTART VARIATION AUDIT (10 Consecutive Sessions) 
console.log('\n--- 25.2: Auditing 10 Consecutive Restarts of the Same Game ---');

const sampleGames = [
  'fast-math',
  'guess-my-answer',
  'this-or-that',
  'would-you-rather',
  'most-likely-to',
  'word-chain',
  'memory-match',
  'five-second',
  'draw-and-guess',
];

sampleGames.forEach((gameId) => {
  const testRoomId = `room-test-restart-${gameId}`;
  const round1Questions = new Set<string>();
  const sessionSequences: string[] = [];

  for (let s = 1; s <= 10; s++) {
    const session = startNewGameSession(gameId, testRoomId);
    assert(Boolean(session.gameSessionId), `${gameId} Session ${s}: Must have gameSessionId`);
    assert(Boolean(session.seed), `${gameId} Session ${s}: Must have seed`);

    const round1 = getNextSessionContent(gameId, session.gameSessionId, { roomId: testRoomId, round: 1 });
    assert(Boolean(round1 && round1.text), `${gameId} Session ${s}: Round 1 must exist`);

    round1Questions.add(round1.id || round1.text);

    const sequence: string[] = [round1.id];
    for (let r = 2; r <= 5; r++) {
      const q = getNextSessionContent(gameId, session.gameSessionId, { roomId: testRoomId, round: r });
      sequence.push(q.id);
    }
    sessionSequences.push(sequence.join('->'));

    endGameSession(session.gameSessionId, testRoomId);
  }

  const uniqueRound1Count = round1Questions.size;
  const uniqueSequencesCount = new Set(sessionSequences).size;

  assert(uniqueRound1Count >= 3, `${gameId}: Expected Round 1 variation across 10 sessions, got ${uniqueRound1Count}`);
  assert(uniqueSequencesCount >= 8, `${gameId}: Expected distinct sequences across 10 sessions, got ${uniqueSequencesCount}`);

  console.log(`  ✓ [${gameId}] 10 sessions: ${uniqueRound1Count} unique Round 1 questions, ${uniqueSequencesCount} unique sequences`);
});

console.log('  ✅ Verified same game restart produces fresh Round 1 and distinct sequences across all archetypes');

// ─── 25.3: MATH GAME 500+ COMBINATIONS & CROSS-SESSION VARIATION ───────
console.log('\n--- 25.3: Auditing Math Game 500+ Combinations & Cross-Session Variation ---');

const mathExpressions = new Set<string>();
for (let s = 1; s <= 50; s++) {
  const seed = `session_math_seed_${s}_${Date.now()}`;
  for (let r = 1; r <= 10; r++) {
    const q = generateMathQuestion(r, undefined, seed);
    mathExpressions.add(q.text);
  }
}

assert(mathExpressions.size >= 400, `Expected at least 400 unique math expressions across sessions, got ${mathExpressions.size}`);
console.log(`  ✅ Generated ${mathExpressions.size} unique procedural math equations across 50 simulated sessions`);

// ─── 25.4: REMATCH FLOW NEW SESSION CREATION AUDIT ───────────────────
console.log('\n--- 25.4: Auditing Rematch Session Recreation ---');

const rematchRoom = 'rematch-room-alpha';
const session1 = startNewGameSession('fast-math', rematchRoom);
const s1q1 = getNextSessionContent('fast-math', session1.gameSessionId, { roomId: rematchRoom, round: 1 });
endGameSession(session1.gameSessionId, rematchRoom);

const rematchSession = createRematchSession(rematchRoom, 'fast-math');
assert(rematchSession.gameSessionId !== session1.gameSessionId, 'Rematch must generate new gameSessionId');
assert(rematchSession.seed !== session1.seed, 'Rematch must generate new seed');

const s2q1 = getNextSessionContent('fast-math', rematchSession.gameSessionId, { roomId: rematchRoom, round: 1 });
assert(Boolean(s2q1 && s2q1.text), 'Rematch session must have valid Round 1');

console.log('  ✅ Rematch successfully created independent gameSessionId and fresh random seed');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 25 SESSION RANDOMIZATION TESTS PASSED! 🎉');
console.log('================================================================\n');
