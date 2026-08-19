import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import {
  generateMathQuestion,
  generateGuessNumberQuestion,
  generateMemoryMatchQuestion,
  getNextUniqueContent,
  getUniqueContents,
  resetSessionContent,
  isSimilarContent,
  validateGameContent,
} from '../src/games/utils/dynamicContentEngine';
import { cleanFirebasePayload, normalizeQuestion } from '../src/games/utils/gameFlowUtils';

console.log('================================================================');
console.log('🏁 DUOPLAY PHASE 24: DYNAMIC CONTENT & DIVERSITY QA 🏁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// ─── 24.1: DYNAMIC MATH GENERATOR AUDIT (100+ Unique Questions) ───────
console.log('--- 24.1: Auditing Procedural Math Generator (100+ Unique Questions) ---');

const mathQuestions = new Set<string>();
for (let r = 1; r <= 100; r++) {
  const mathQ = generateMathQuestion(r);
  assert(validateGameContent(mathQ), `Math Round ${r}: Content must be valid`);
  assert(Boolean(mathQ.answer && mathQ.options && mathQ.options.length >= 4), `Math Round ${r}: Options must include answer`);
  assert(mathQ.options!.includes(mathQ.answer!), `Math Round ${r}: Answer must be present in options`);
  mathQuestions.add(mathQ.text);
}

assert(mathQuestions.size >= 80, `Expected at least 80 unique math expressions out of 100, got ${mathQuestions.size}`);
console.log(`  ✅ Generated 100 dynamic math problems with ${mathQuestions.size} unique expressions across Easy/Medium/Hard`);

// ─── 24.2: 10-ROUND NON-REPEATING SESSION AUDIT ACROSS ALL 57 GAMES ──
console.log('\n--- 24.2: Auditing 10-Round Session Anti-Repeat Protection across All Games ---');

let passedDiversityGames = 0;
GAME_DEFINITIONS.forEach((def) => {
  const testRoomId = `test-room-${def.id}`;
  resetSessionContent(testRoomId);

  const seenIdsInSession = new Set<string>();
  let duplicateCount = 0;

  for (let r = 1; r <= 10; r++) {
    const q = getNextUniqueContent(def.id, { roomId: testRoomId, round: r });
    assert(Boolean(q && q.id && q.text), `${def.id}: Round ${r} question must exist`);
    assert(validateGameContent(q), `${def.id}: Round ${r} must be valid`);

    // Serialization check
    const cleaned = cleanFirebasePayload(q);
    assert(JSON.stringify(cleaned).indexOf('undefined') === -1, `${def.id}: Zero undefined values`);

    if (seenIdsInSession.has(q.id)) {
      duplicateCount++;
    }
    seenIdsInSession.add(q.id);
  }

  assert(duplicateCount === 0, `${def.id}: Expected 0 duplicates in a 10-round session, got ${duplicateCount}`);
  passedDiversityGames++;
});

assert(passedDiversityGames === GAME_DEFINITIONS.length, `All ${GAME_DEFINITIONS.length} games must pass diversity check`);
console.log(`  ✅ ${passedDiversityGames}/${GAME_DEFINITIONS.length} Games passed 10-round zero duplicate verification (Duplicate Rate = 0.0%)`);

// ─── 24.3: LONG SESSION STRESS AUDIT (100 Consecutive Rounds) ────────
console.log('\n--- 24.3: Auditing Long Session Longevity (100 Consecutive Rounds) ---');

const longSessionRoom = 'long-session-room-99';
resetSessionContent(longSessionRoom);

for (let r = 1; r <= 100; r++) {
  const q = getNextUniqueContent('fast-math', { roomId: longSessionRoom, round: r });
  assert(Boolean(q && q.text), `Long Session Round ${r}: Question must not be undefined`);
  assert(q.options && q.options.length >= 4, `Long Session Round ${r}: Must contain valid options`);
}

console.log('  ✅ 100 consecutive rounds completed with 0 out-of-bounds or undefined errors');

// ─── 24.4: SEMANTIC SIMILARITY CHECKER AUDIT ────────────────────────
console.log('\n--- 24.4: Auditing Semantic Similarity Detector ---');

assert(isSimilarContent('อาหารที่ชอบกินมากที่สุด', 'อาหารที่ชอบกินมากที่สุด') === true, 'Identical texts');
assert(isSimilarContent('คุณชอบกินผลไม้อะไร', 'คุณชอบกินผลไม้อะไร?') === true, 'Punctuation variance');
assert(isSimilarContent('ไปเที่ยวทะเล vs ภูเขา', 'ชอบตื่นเช้า vs นอนดึก') === false, 'Completely different prompts');

console.log('  ✅ Semantic similarity and duplication guards verified');

// ─── 24.5: CATEGORY-SPECIFIC GENERATORS AUDIT ───────────────────────
console.log('\n--- 24.5: Auditing Category-Specific Dynamic Generators ---');

const numGuessQ = generateGuessNumberQuestion(1);
assert(validateGameContent(numGuessQ), 'Guess Number question valid');
assert(Boolean(numGuessQ.hint), 'Guess Number must contain hint');

const memoryQ = generateMemoryMatchQuestion(1);
assert(validateGameContent(memoryQ), 'Memory Match question valid');
assert(Boolean(memoryQ.answer && memoryQ.options?.includes(memoryQ.answer)), 'Memory Match answer in options');

console.log('  ✅ Category-specific procedural generators verified');

console.log('\n================================================================');
console.log('🎉 ALL DYNAMIC CONTENT & DIVERSITY QA TESTS PASSED! 🎉');
console.log('================================================================\n');
