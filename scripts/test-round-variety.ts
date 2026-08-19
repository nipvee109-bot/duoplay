import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  startNewGameSession,
  getNextRoundContent,
  endGameSession,
  createRematchSession,
} from '../src/games/utils/dynamicContentEngine';
import { cleanFirebasePayload } from '../src/games/utils/gameFlowUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 27: 1,000 ROUND VARIETY STRESS QA 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const TOTAL_STRESS_SESSIONS = 1000;
console.log(`--- Simulating ${TOTAL_STRESS_SESSIONS} Live Game Sessions with Multi-Factor Variety ---`);

let totalRoundsPlayed = 0;
let totalCleanPayloads = 0;
const seenSessionIds = new Set<string>();

for (let s = 1; s <= TOTAL_STRESS_SESSIONS; s++) {
  const gameDef = GAME_DEFINITIONS[s % GAME_DEFINITIONS.length];
  const roomId = `stress-var-${s % 60}`;
  const roundsToPlay = 3 + (s % 5);

  const session = startNewGameSession(gameDef.id, roomId);
  assert(!seenSessionIds.has(session.gameSessionId), `Duplicate session ID on run ${s}`);
  seenSessionIds.add(session.gameSessionId);

  const sessionSeenQuestions = new Set<string>();

  for (let r = 1; r <= roundsToPlay; r++) {
    const content = getNextRoundContent({
      gameId: gameDef.id,
      roomId,
      gameSessionId: session.gameSessionId,
      sessionSeed: session.seed,
      round: r,
    });

    assert(Boolean(content.contentId), `Session ${s} Round ${r}: Missing contentId`);
    assert(Boolean(content.question), `Session ${s} Round ${r}: Missing question text`);

    // In-session anti-repeat
    assert(!sessionSeenQuestions.has(content.contentId), `Session ${s} Round ${r}: Duplicate ${content.contentId} in session`);
    sessionSeenQuestions.add(content.contentId);

    // Firebase payload clean
    const cleaned = cleanFirebasePayload(content);
    const json = JSON.stringify(cleaned);
    assert(!json.includes('undefined'), `Session ${s} Round ${r}: Undefined in payload`);
    assert(!json.includes('NaN'), `Session ${s} Round ${r}: NaN in payload`);

    totalCleanPayloads++;
    totalRoundsPlayed++;
  }

  endGameSession(session.gameSessionId, roomId);

  // Test Rematch on every 10th session
  if (s % 10 === 0) {
    const rematch = createRematchSession(roomId, gameDef.id);
    assert(rematch.gameSessionId !== session.gameSessionId, `Session ${s}: Rematch must yield new ID`);
    const rq1 = getNextRoundContent({
      gameId: gameDef.id,
      roomId,
      gameSessionId: rematch.gameSessionId,
      sessionSeed: rematch.seed,
      round: 1,
    });
    assert(Boolean(rq1 && rq1.question), `Session ${s}: Rematch Round 1 valid`);
    endGameSession(rematch.gameSessionId, roomId);
  }

  if (s % 200 === 0 || s === TOTAL_STRESS_SESSIONS) {
    console.log(`  ✓ Completed ${s}/${TOTAL_STRESS_SESSIONS} diverse sessions (${totalRoundsPlayed} rounds verified)`);
  }
}

console.log(`\n  ✅ Verified ${TOTAL_STRESS_SESSIONS} sessions:`);
console.log(`     - ${seenSessionIds.size} Unique gameSessionId instances (0 collisions)`);
console.log(`     - ${totalRoundsPlayed} Rounds played with 0 stuck states and 0 in-session repeats`);
console.log(`     - ${totalCleanPayloads} Clean Firebase Payloads (100%)`);

console.log('\n================================================================');
console.log('🎉 ALL 1,000 ROUND VARIETY STRESS TESTS PASSED! 🎉');
console.log('================================================================\n');
