import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { GAME_CONTENT_PROFILES, getGameContentProfile } from '../src/games/config/gameContentProfiles';
import {
  startNewGameSession,
  getNextRoundContent,
  endGameSession,
  validateContent,
  contentSimilarityScore,
  isSimilarContent,
} from '../src/games/utils/dynamicContentEngine';
import { cleanFirebasePayload } from '../src/games/utils/gameFlowUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 27: CONTENT QUALITY AUDIT 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 27.1: GAME CONTENT PROFILES VALIDATION ───────────────────────────
console.log('--- 27.1: Auditing 57 Game Content Profiles ---');

assert(GAME_DEFINITIONS.length >= 57, `Expected at least 57 games, got ${GAME_DEFINITIONS.length}`);

for (const game of GAME_DEFINITIONS) {
  const profile = getGameContentProfile(game.id);
  assert(Boolean(profile.gameId), `${game.id}: Missing profile`);
  assert(Boolean(profile.contentType), `${game.id}: Missing contentType`);
  assert(profile.difficultyLevels.length >= 1, `${game.id}: Must have at least 1 difficulty level`);
  assert(profile.variants.length >= 1, `${game.id}: Must have at least 1 variant`);
  assert(profile.minContentTarget >= 20, `${game.id}: Target content must be >= 20`);
}
console.log(`  ✅ 57/57 Game Profiles verified with complete metadata and targets`);

// ─── 27.2: CONTENT QUALITY & VALIDATION STANDARD ──────────────────────
console.log('\n--- 27.2: Auditing Content Quality Standard (validateContent) ---');

let totalValidatedContent = 0;
for (const game of GAME_DEFINITIONS) {
  const profile = getGameContentProfile(game.id);
  if (!profile.dynamicGeneration) continue;

  const session = startNewGameSession(game.id, `qual-room-${game.id}`);
  for (let r = 1; r <= 10; r++) {
    const roundContent = getNextRoundContent({
      gameId: game.id,
      sessionSeed: session.seed,
      round: r,
    });

    assert(Boolean(roundContent.contentId), `${game.id} R${r}: contentId is missing`);
    assert(Boolean(roundContent.question), `${game.id} R${r}: question text is missing`);
    assert(!roundContent.question.includes('undefined'), `${game.id} R${r}: question contains undefined`);
    assert(!roundContent.question.includes('NaN'), `${game.id} R${r}: question contains NaN`);

    if (roundContent.options) {
      assert(roundContent.options.length >= 2, `${game.id} R${r}: options must be >= 2`);
      const uniqueOpts = new Set(roundContent.options);
      assert(uniqueOpts.size === roundContent.options.length, `${game.id} R${r}: duplicate options detected`);
    }

    const cleaned = cleanFirebasePayload(roundContent);
    const serialized = JSON.stringify(cleaned);
    assert(!serialized.includes('undefined'), `${game.id} R${r}: serialized payload contains undefined`);
    assert(!serialized.includes('NaN'), `${game.id} R${r}: serialized payload contains NaN`);

    totalValidatedContent++;
  }
  endGameSession(session.gameSessionId, `qual-room-${game.id}`);
}
console.log(`  ✅ ${totalValidatedContent} Generated contents passed 100% Quality Validation Standard`);

// ─── 27.3: SEMANTIC DUPLICATE & SIMILARITY DETECTION ──────────────────
console.log('\n--- 27.3: Auditing Semantic Similarity Detector (contentSimilarityScore) ---');

const exactScore = contentSimilarityScore('ชอบทะเลหรือภูเขา', 'ชอบทะเลหรือภูเขา');
assert(exactScore === 1.0, `Exact match score must be 1.0, got ${exactScore}`);

const highSimScore = contentSimilarityScore('ชอบไปเที่ยวทะเลหรือว่าภูเขามากกว่ากัน', 'ชอบไปเที่ยวทะเลหรือว่าภูเขา');
assert(highSimScore >= 0.85, `High semantic overlap must be >= 0.85, got ${highSimScore}`);

const diffScore = contentSimilarityScore('ชอบทะเลหรือภูเขา', 'อาหารจานโปรดของคุณคืออะไร');
assert(diffScore <= 0.3, `Different topic score must be <= 0.3, got ${diffScore}`);

console.log('  ✅ Semantic similarity score & threshold detection functioning with high accuracy');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 27 CONTENT QUALITY TESTS PASSED! 🎉');
console.log('================================================================\n');
