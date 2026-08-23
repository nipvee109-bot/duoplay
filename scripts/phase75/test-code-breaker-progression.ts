/**
 * DUOPLAY PHASE 75 — CODE BREAKER PROGRESSION TEST
 * 
 * Verifies:
 * - P0: Clear progression feedback and keyword unlock logic
 * - Verifies answer validation for numeric / text / cipher submissions
 * - Tracks clue increments per correct answer
 */

import { isCodeBreakerAnswerCorrect } from '../../src/pages/games/CodeBreaker';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  }
}

console.log('🧪 Starting Code Breaker Progression Suite...');

// 1. Exact numeric cipher tests
assert(isCodeBreakerAnswerCorrect('2518', '2518') === true, 'Exact 4-digit code match');
assert(isCodeBreakerAnswerCorrect('2519', '2518') === false, 'Incorrect 4-digit code');

// 2. Formatted answers with whitespace
assert(isCodeBreakerAnswerCorrect('  2518  ', '2518') === true, 'Whitespace tolerance');
assert(isCodeBreakerAnswerCorrect('CIPHER', 'cipher') === true, 'Case insensitive text cipher');

// 3. Vault keyword progression tracking simulation
const targetWord = 'CIPHER';
let unlockedCount = 0;
const rounds = [
  { playerAns: '2518', correctAns: '2518' },
  { playerAns: '9999', correctAns: '1234' }, // wrong
  { playerAns: '8', correctAns: '8' },
  { playerAns: 'NORTH', correctAns: 'north' },
];

rounds.forEach((r, idx) => {
  const isCorrect = isCodeBreakerAnswerCorrect(r.playerAns, r.correctAns);
  if (isCorrect) {
    unlockedCount = Math.min(targetWord.length, unlockedCount + 1);
  }
});

assert(unlockedCount === 3, `Expected 3 unlocked letters, got ${unlockedCount}`);
const unlockedLetters = targetWord.slice(0, unlockedCount);
assert(unlockedLetters === 'CIP', `Expected unlocked letters 'CIP', got '${unlockedLetters}'`);

console.log('✅ PASS: Code Breaker progression and answer verification passed successfully!');
