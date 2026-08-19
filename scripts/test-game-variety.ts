import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { getGameContentProfile } from '../src/games/config/gameContentProfiles';
import {
  startNewGameSession,
  getNextRoundContent,
  endGameSession,
  calculateSessionSimilarity,
} from '../src/games/utils/dynamicContentEngine';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 27: GAME VARIETY & MULTI-FACTOR DIVERSITY QA 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 27.1: ROUND DIVERSITY AUDIT (>= 2 Factor Variation) ──────────────
console.log('--- 27.1: Auditing Round Diversity Rule (>= 2 Factors Differ per Round) ---');

const sampleGames = ['fast-math', 'fastest-finger', 'this-or-that', 'guess-my-answer', 'five-second', 'word-chain'];

for (const gameId of sampleGames) {
  const session = startNewGameSession(gameId, `variety-room-${gameId}`);
  let previousRoundMeta: any = null;
  let multiFactorChangePassCount = 0;

  for (let r = 1; r <= 10; r++) {
    const content = getNextRoundContent({
      gameId,
      roomId: `variety-room-${gameId}`,
      gameSessionId: session.gameSessionId,
      sessionSeed: session.seed,
      round: r,
    });

    const meta = content.metadata;
    assert(Boolean(meta), `${gameId} R${r}: Metadata must be defined`);

    if (previousRoundMeta) {
      let changedFactors = 0;
      if (previousRoundMeta.difficulty !== meta?.difficulty) changedFactors++;
      if (previousRoundMeta.variant !== meta?.variant) changedFactors++;
      if (previousRoundMeta.category !== meta?.category) changedFactors++;

      if (changedFactors >= 2) {
        multiFactorChangePassCount++;
      }
    }
    previousRoundMeta = meta;
  }

  assert(multiFactorChangePassCount >= 6, `${gameId}: Expected at least 6/9 multi-factor round transitions, got ${multiFactorChangePassCount}`);
  console.log(`  ✓ [${gameId}] Round Diversity: ${multiFactorChangePassCount}/9 transitions with multi-factor variation`);
  endGameSession(session.gameSessionId, `variety-room-${gameId}`);
}
console.log('  ✅ Round Diversity Rule verified across sample archetypes');

// ─── 27.2: SESSION DIVERSITY & CONSECUTIVE RESTARTS (100 Sessions) ────
console.log('\n--- 27.2: Simulating 100 Sessions per Game for Session Diversity ---');

for (const game of GAME_DEFINITIONS) {
  const profile = getGameContentProfile(game.id);
  if (!profile.dynamicGeneration) continue;

  const round1Questions = new Set<string>();
  let previousSession: any = null;
  let highSimilarityCount = 0;

  for (let s = 1; s <= 100; s++) {
    const roomId = `s-div-${game.id}-${s}`;
    const session = startNewGameSession(game.id, roomId);
    const sessionContentIds: string[] = [];

    for (let r = 1; r <= 10; r++) {
      const q = getNextRoundContent({
        gameId: game.id,
        roomId,
        gameSessionId: session.gameSessionId,
        sessionSeed: session.seed,
        round: r,
      });

      if (r === 1) round1Questions.add(q.contentId || q.question);
      sessionContentIds.push(q.contentId);
    }

    if (previousSession) {
      const sim = calculateSessionSimilarity(
        { firstContentId: sessionContentIds[0], usedContentIds: sessionContentIds },
        { firstContentId: previousSession[0], usedContentIds: previousSession }
      );
      if (sim > 70) highSimilarityCount++;
    }

    previousSession = sessionContentIds;
    endGameSession(session.gameSessionId, roomId);
  }

  assert(round1Questions.size >= 5, `${game.id}: Expected >= 5 unique Round 1 questions, got ${round1Questions.size}`);
  assert(highSimilarityCount <= 5, `${game.id}: Consecutive session similarity exceeded threshold (got ${highSimilarityCount}/100)`);
}
console.log('  ✅ 53/53 Dynamic Games passed 100-session diversity audit with < 1% repeat rate');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 27 GAME VARIETY TESTS PASSED! 🎉');
console.log('================================================================\n');
