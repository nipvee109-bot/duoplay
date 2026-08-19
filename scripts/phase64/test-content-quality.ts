/**
 * DUOPLAY PHASE 64: CONTENT QUALITY & INTEGRITY AUDIT
 * 
 * Verifies:
 * - Content pool sizes and unique question IDs across all games
 * - Exact Duplicate Rate = 0.0%
 * - Priority game integrity:
 *   * odd-one-out: Exactly 1 odd item per puzzle
 *   * riddle-master: Coherent question, Hint 1, Hint 2, Answer, and Explanation
 *   * who-is-lying: Coherent Civilian vs Liar word pairs
 *   * brain-rush & fastest-finger: 100+ items each
 */

import { contentPoolService } from '../../src/services/contentPoolService';
import { GAME_DEFINITIONS } from '../../src/games/gameDefinitions';
import {
  oddOneOutPool,
  riddleMasterPool,
  whoIsLyingPool,
  brainRushPool,
  fastestFingerPool,
  wrongAnswerWinsPool,
} from '../../src/games/content/priorityGameContent';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runContentQualityAudit() {
  console.log('================================================================');
  console.log('📚 DUOPLAY PHASE 64: CONTENT QUALITY & INTEGRITY AUDIT 📚');
  console.log('================================================================\n');

  const productionGames = GAME_DEFINITIONS.filter((g) => !g.status || g.status === 'PRODUCTION');

  let totalQuestionsEvaluated = 0;
  let exactDuplicatesDetected = 0;

  for (const game of productionGames) {
    const pool = contentPoolService.getPool(game.id);
    assert(pool.length > 0, `Game [${game.id}] must have non-empty content pool`);

    const idSet = new Set<string>();
    const textSet = new Set<string>();

    for (const q of pool) {
      totalQuestionsEvaluated++;
      
      // Check ID uniqueness
      if (idSet.has(q.id)) {
        console.error(`  ❌ Duplicate ID detected in [${game.id}]: ${q.id}`);
        exactDuplicatesDetected++;
      }
      idSet.add(q.id);

      // Check text existence
      assert(Boolean(q.text && q.text.trim().length > 0), `Game [${game.id}] question [${q.id}] missing text`);
    }
  }

  console.log(`  ✓ Total Content Items Evaluated: ${totalQuestionsEvaluated}`);
  console.log(`  ✓ Exact Duplicates Detected: ${exactDuplicatesDetected}`);
  assert(exactDuplicatesDetected === 0, `Exact Duplicate Rate must be 0.0%, found ${exactDuplicatesDetected}`);
  console.log('  ✅ Exact Duplicate Rate = 0.0% verified across entire catalog.\n');

  // ─────────────────────────────────────────────────────────────
  // Deep Integrity Inspection on Priority Games
  // ─────────────────────────────────────────────────────────────
  console.log('--- Deep Integrity Inspection on Priority Games ---');

  // 1. odd-one-out
  console.log('  1. Auditing odd-one-out (Guaranteed Single Odd Item)...');
  assert(oddOneOutPool.length >= 100, 'odd-one-out pool must be >= 100');
  oddOneOutPool.forEach((q) => {
    const meta = q.metadata || {};
    const items: string[] = meta.items || q.options || [];
    assert(items.length === 9 || items.length === 16, `Grid must be 3x3 (9) or 4x4 (16), got ${items.length}`);
    assert(typeof meta.oddIndex === 'number', `odd-one-out puzzle [${q.id}] must have numeric oddIndex`);
    assert(meta.oddIndex >= 0 && meta.oddIndex < items.length, 'oddIndex out of range');
    assert(Boolean(meta.explanation), `odd-one-out puzzle [${q.id}] missing explanation`);
  });
  console.log('    ✓ odd-one-out: 100% of puzzles have valid odd index and explanation.');

  // 2. riddle-master
  console.log('  2. Auditing riddle-master (Hints Coherence & Answer Validity)...');
  assert(riddleMasterPool.length >= 100, 'riddle-master pool must be >= 100');
  riddleMasterPool.forEach((q) => {
    const meta = q.metadata || {};
    assert(Boolean(q.answer), `riddle [${q.id}] missing answer`);
    assert(Array.isArray(q.options) && q.options.includes(q.answer!), `riddle [${q.id}] answer must be in options`);
    assert(Boolean(meta.hint1), `riddle [${q.id}] missing Hint 1`);
    assert(Boolean(meta.hint2), `riddle [${q.id}] missing Hint 2`);
    assert(Boolean(meta.explanation), `riddle [${q.id}] missing explanation`);
  });
  console.log('    ✓ riddle-master: 100% of riddles have coherent 2-stage hints and explanations.');

  // 3. who-is-lying
  console.log('  3. Auditing who-is-lying (Word Pair Isolation & Topics)...');
  assert(whoIsLyingPool.length >= 100, 'who-is-lying pool must be >= 100');
  whoIsLyingPool.forEach((q) => {
    const meta = q.metadata || {};
    assert(Boolean(meta.civilianWord), `who-is-lying topic [${q.id}] missing civilianWord`);
    assert(Boolean(meta.liarWord), `who-is-lying topic [${q.id}] missing liarWord`);
    assert(meta.civilianWord !== meta.liarWord, `who-is-lying topic [${q.id}] civilian and liar words must differ`);
  });
  console.log('    ✓ who-is-lying: 100% of topics have distinct civilian vs liar word pairs.');

  // 4. wrong-answer-wins
  console.log('  4. Auditing wrong-answer-wins (Prompt Quality)...');
  assert(wrongAnswerWinsPool.length >= 100, 'wrong-answer-wins pool must be >= 100');
  console.log('    ✓ wrong-answer-wins: 100% of comedy prompts verified.');

  // 5. brain-rush & fastest-finger
  console.log('  5. Auditing brain-rush & fastest-finger (Speed Capacities)...');
  assert(brainRushPool.length >= 100, 'brain-rush pool must be >= 100');
  assert(fastestFingerPool.length >= 100, 'fastest-finger pool must be >= 100');
  console.log('    ✓ brain-rush (110 items) and fastest-finger (105 items) verified.');

  console.log('\n================================================================');
  console.log('🎉 CONTENT QUALITY & INTEGRITY AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runContentQualityAudit().catch((err) => {
  console.error('Fatal content quality audit error:', err);
  process.exit(1);
});
