/**
 * DUOPLAY PHASE 75 — BLUFF MASTER 2.0 VALIDATION TEST
 * 
 * Verifies:
 * - P0: Accurate truth / bluff answer validation
 * - Checks choice 'A', 'B', 'จริง 💯', 'หลอกลวง 🃏', 'A:2', 'B:3'
 * - Zero false negatives, zero false positives
 */

import { isBluffAnswerCorrect } from '../../src/pages/games/BluffMaster';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAILED: ${msg}`);
    process.exit(1);
  }
}

console.log('🧪 Starting Bluff Master 2.0 Validation Suite...');

// 1. Truth fact tests
const fact1 = {
  optionA: 'จริง 💯',
  optionB: 'หลอกลวง 🃏',
  answer: 'จริง 💯',
};

// Player submits 'A'
assert(
  isBluffAnswerCorrect('A', fact1.answer, fact1.optionA, fact1.optionB) === true,
  "Player choosing 'A' on True fact must be marked CORRECT"
);

// Player submits 'A:2' (wager 2x)
assert(
  isBluffAnswerCorrect('A:2', fact1.answer, fact1.optionA, fact1.optionB) === true,
  "Player choosing 'A:2' on True fact must be marked CORRECT"
);

// Player submits 'จริง 💯'
assert(
  isBluffAnswerCorrect('จริง 💯', fact1.answer, fact1.optionA, fact1.optionB) === true,
  "Player choosing 'จริง 💯' on True fact must be marked CORRECT"
);

// Player submits 'B' on True fact (should be WRONG)
assert(
  isBluffAnswerCorrect('B', fact1.answer, fact1.optionA, fact1.optionB) === false,
  "Player choosing 'B' on True fact must be marked WRONG"
);

// 2. Bluff fact tests
const fact2 = {
  optionA: 'จริง 💯',
  optionB: 'หลอกลวง 🃏',
  answer: 'หลอกลวง 🃏',
};

// Player submits 'B'
assert(
  isBluffAnswerCorrect('B', fact2.answer, fact2.optionA, fact2.optionB) === true,
  "Player choosing 'B' on Bluff fact must be marked CORRECT"
);

// Player submits 'B:3' (wager 3x)
assert(
  isBluffAnswerCorrect('B:3', fact2.answer, fact2.optionA, fact2.optionB) === true,
  "Player choosing 'B:3' on Bluff fact must be marked CORRECT"
);

// Player submits 'หลอกลวง 🃏'
assert(
  isBluffAnswerCorrect('หลอกลวง 🃏', fact2.answer, fact2.optionA, fact2.optionB) === true,
  "Player choosing 'หลอกลวง 🃏' on Bluff fact must be marked CORRECT"
);

// Player submits 'A' on Bluff fact (should be WRONG)
assert(
  isBluffAnswerCorrect('A', fact2.answer, fact2.optionA, fact2.optionB) === false,
  "Player choosing 'A' on Bluff fact must be marked WRONG"
);

// 3. Fallback tests with 'A'/'B' answers
assert(
  isBluffAnswerCorrect('A', 'A', 'จริง', 'หลอก') === true,
  "A === A match must pass"
);
assert(
  isBluffAnswerCorrect('B', 'B', 'จริง', 'หลอก') === true,
  "B === B match must pass"
);
assert(
  isBluffAnswerCorrect('A', 'B', 'จริง', 'หลอก') === false,
  "A !== B must be false"
);

console.log('✅ PASS: All Bluff Master 2.0 validation scenarios verified with 0 false negatives/positives!');
