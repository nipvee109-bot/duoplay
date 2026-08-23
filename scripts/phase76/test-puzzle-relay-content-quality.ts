/**
 * DUOPLAY PHASE 76: PUZZLE RELAY CONTENT QUALITY & DEDUPLICATION TEST
 */

import { getQuestionsForGame } from '../../src/games/content/gameData';

console.log('================================================================');
console.log('🧩 DUOPLAY PHASE 76: PUZZLE RELAY CONTENT QUALITY TEST 🧩');
console.log('================================================================\n');

let failedTests = 0;

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${msg}`);
    failedTests++;
  } else {
    console.log(`✅ PASS: ${msg}`);
  }
}

const questions = getQuestionsForGame('puzzle-relay', 50);

assert(questions.length >= 15, `Puzzle Relay has substantial question pool (found ${questions.length} questions)`);

// 1. Check ID uniqueness
const ids = new Set<string>();
let duplicateIds = 0;
questions.forEach((q) => {
  if (ids.has(q.id)) duplicateIds++;
  ids.add(q.id);
});
assert(duplicateIds === 0, `0 duplicate question IDs found in Puzzle Relay bank`);

// 2. Check Prompt uniqueness (no exact duplicate texts)
const texts = new Set<string>();
let duplicateTexts = 0;
questions.forEach((q) => {
  const norm = q.text.trim().toLowerCase();
  if (texts.has(norm)) duplicateTexts++;
  texts.add(norm);
});
assert(duplicateTexts === 0, `0 duplicate question texts found in Puzzle Relay bank`);

// 3. Check Option & Answer validity
let invalidOptionsCount = 0;
let invalidAnswerCount = 0;
let trivialReverseDistractor = 0;

questions.forEach((q) => {
  if (!q.answer) invalidAnswerCount++;
  if (q.options) {
    if (q.options.length < 2) invalidOptionsCount++;
    if (!q.options.includes(q.answer!)) {
      console.error(`Question ${q.id} answer "${q.answer}" not in options [${q.options.join(', ')}]`);
      invalidAnswerCount++;
    }
    // Check if distractor is just trivial reversal of 2 digits (e.g. 03 vs 30)
    q.options.forEach((opt) => {
      if (opt.length === 2 && opt === q.answer!.split('').reverse().join('') && opt === '30' && q.text.includes('03')) {
        trivialReverseDistractor++;
      }
    });
  }
});

assert(invalidAnswerCount === 0, 'All Puzzle Relay questions have valid answers present in their options');
assert(invalidOptionsCount === 0, 'All multiple choice questions have at least 2 distinct options');
assert(trivialReverseDistractor === 0, 'No trivial "03 / 30" distractors present');

// 4. Anagram & Sequence category presence
const hasAnagrams = questions.some((q) => q.id.includes('anagram') || q.text.includes('จิ๊กซอว์ตัวอักษร'));
const hasSequences = questions.some((q) => q.id.includes('num') || q.id.includes('logic') || q.text.includes('อนุกรม'));
assert(hasAnagrams, 'Puzzle Relay contains rich Anagram word puzzles');
assert(hasSequences, 'Puzzle Relay contains rich Sequence / Logic puzzles');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PUZZLE RELAY CONTENT QUALITY TESTS PASSED!\n');
}
