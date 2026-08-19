import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  startNewGameSession,
  getNextSessionContent,
  endGameSession,
  createRematchSession,
} from '../src/games/utils/dynamicContentEngine';
import { cleanFirebasePayload, normalizeQuestion } from '../src/games/utils/gameFlowUtils';
import { repairCorruptedRoomState } from '../src/games/utils/gameRecoveryUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 25: 1,000 SESSION RANDOMIZATION STRESS QA 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const TOTAL_STRESS_SESSIONS = 1000;
console.log(`--- Executing ${TOTAL_STRESS_SESSIONS} Live Game Sessions & Rematch Cycles ---`);

const generatedSessionIds = new Set<string>();
const generatedSeeds = new Set<string>();
let completedRoundsCount = 0;
let sanitizedPayloadCount = 0;

for (let s = 1; s <= TOTAL_STRESS_SESSIONS; s++) {
  const gameDef = GAME_DEFINITIONS[s % GAME_DEFINITIONS.length];
  const roomId = `stress-room-${s % 50}`;
  const playerCount = 2 + (s % 7); // 2 to 8 players

  // 1. Start Session
  const session = startNewGameSession(gameDef.id, roomId);
  assert(!generatedSessionIds.has(session.gameSessionId), `Duplicate session ID on session ${s}`);
  generatedSessionIds.add(session.gameSessionId);
  generatedSeeds.add(session.seed);

  // 2. Play 5 to 10 rounds
  const roundsToPlay = 3 + (s % 5);
  const seenQuestionIdsInSession = new Set<string>();

  for (let r = 1; r <= roundsToPlay; r++) {
    const q = getNextSessionContent(gameDef.id, session.gameSessionId, {
      roomId,
      round: r,
      playerCount,
    });

    assert(Boolean(q && q.id && q.text), `Session ${s} Round ${r}: Question must not be undefined`);

    // Clean Firebase serialization check
    const cleaned = cleanFirebasePayload(q);
    const serialized = JSON.stringify(cleaned);
    assert(serialized.indexOf('undefined') === -1, `Session ${s} Round ${r}: Undefined in payload`);
    assert(serialized.indexOf('NaN') === -1, `Session ${s} Round ${r}: NaN in payload`);

    // Check anti-repeat inside session
    assert(!seenQuestionIdsInSession.has(q.id), `Session ${s} Round ${r}: Question ${q.id} duplicated inside session`);
    seenQuestionIdsInSession.add(q.id);

    completedRoundsCount++;
    sanitizedPayloadCount++;
  }

  // 3. Conclude Session
  endGameSession(session.gameSessionId, roomId);

  // 4. Test Rematch Cycle every 5th session
  if (s % 5 === 0) {
    const rematch = createRematchSession(roomId, gameDef.id);
    assert(rematch.gameSessionId !== session.gameSessionId, `Session ${s}: Rematch must yield new ID`);
    const rq1 = getNextSessionContent(gameDef.id, rematch.gameSessionId, { roomId, round: 1 });
    assert(Boolean(rq1 && rq1.text), `Session ${s}: Rematch Round 1 valid`);
    endGameSession(rematch.gameSessionId, roomId);
  }

  if (s % 200 === 0 || s === TOTAL_STRESS_SESSIONS) {
    console.log(`  ✓ Completed ${s}/${TOTAL_STRESS_SESSIONS} game sessions (${completedRoundsCount} rounds verified)`);
  }
}

assert(generatedSessionIds.size === TOTAL_STRESS_SESSIONS, 'All 1,000 session IDs must be completely unique');
assert(generatedSeeds.size === TOTAL_STRESS_SESSIONS, 'All 1,000 session seeds must be completely unique');

console.log(`\n  ✅ Verified ${TOTAL_STRESS_SESSIONS} sessions:`);
console.log(`     - ${generatedSessionIds.size} Unique gameSessionId instances (0 collisions)`);
console.log(`     - ${generatedSeeds.size} Unique seeds generated`);
console.log(`     - ${completedRoundsCount} Rounds successfully played without stuck states or repeats`);
console.log(`     - ${sanitizedPayloadCount} Payloads 100% clean of undefined / NaN`);

console.log('\n================================================================');
console.log('🎉 ALL 1,000 SESSION RANDOMIZATION STRESS TESTS PASSED! 🎉');
console.log('================================================================\n');
