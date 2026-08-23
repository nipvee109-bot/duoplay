/**
 * DUOPLAY PHASE 76: CODE BREAKER PROGRESSION & VALIDATION REGRESSION TEST
 */

import { isCodeBreakerAnswerCorrect } from '../../src/pages/games/CodeBreaker';

console.log('================================================================');
console.log('🔐 DUOPLAY PHASE 76: CODE BREAKER ANSWER-TO-PROGRESSION TEST 🔐');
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

// 1. Answer Validation
assert(isCodeBreakerAnswerCorrect('24', '24') === true, 'Exact string match 24 === 24');
assert(isCodeBreakerAnswerCorrect(' 24 ', '24') === true, 'Padded string match " 24 " === "24"');
assert(isCodeBreakerAnswerCorrect('SOS', 'sos') === true, 'Case-insensitive SOS === sos');
assert(isCodeBreakerAnswerCorrect('CODE', 'CODE') === true, 'Caesar answer CODE === CODE');
assert(isCodeBreakerAnswerCorrect('SAFE', 'CODE') === false, 'Wrong answer SAFE !== CODE');
assert(isCodeBreakerAnswerCorrect('99', '24') === false, 'Wrong number 99 !== 24');

// 2. Progression Simulation
const targetWord = 'CIPHER';
let simulatedScore = 0;

function getUnlockedCount(score: number): number {
  return Math.min(targetWord.length, Math.floor(score / 10));
}

// Round 1: Wrong answer submitted
const r1Answer = '99';
const r1Correct = isCodeBreakerAnswerCorrect(r1Answer, '24');
if (r1Correct) simulatedScore += 10;
assert(!r1Correct, 'Round 1: Wrong answer correctly rejected');
assert(getUnlockedCount(simulatedScore) === 0, 'Round 1: Wrong answer does NOT unlock any letter (count: 0)');

// Round 2: Correct answer submitted
const r2Answer = '10';
const r2Correct = isCodeBreakerAnswerCorrect(r2Answer, '10');
if (r2Correct) simulatedScore += 10;
assert(r2Correct, 'Round 2: Correct answer accepted');
assert(getUnlockedCount(simulatedScore) === 1, 'Round 2: Correct answer unlocks Letter 1 (C)');

// Assert Question 1 alone cannot reveal full keyword
assert(getUnlockedCount(simulatedScore) < targetWord.length, 'Question 1/2 alone CANNOT reveal full keyword');

// Round 3: Wrong answer
const r3Answer = 'EXIT';
const r3Correct = isCodeBreakerAnswerCorrect(r3Answer, 'SOS');
if (r3Correct) simulatedScore += 10;
assert(!r3Correct, 'Round 3: Wrong answer rejected');
assert(getUnlockedCount(simulatedScore) === 1, 'Round 3: Wrong answer keeps progression at 1');

// Round 4, 5, 6, 7: Consecutive correct answers
const rounds = [
  { ans: '42', corr: '42' },
  { ans: '13', corr: '13' },
  { ans: 'CODE', corr: 'CODE' },
  { ans: '234', corr: '234' },
  { ans: '15', corr: '15' },
];

rounds.forEach((r) => {
  if (isCodeBreakerAnswerCorrect(r.ans, r.corr)) {
    simulatedScore += 10;
  }
});

assert(getUnlockedCount(simulatedScore) === targetWord.length, 'Full valid sequence unlocks complete keyword (CIPHER)');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL CODE BREAKER PROGRESSION TESTS PASSED!\n');
}
