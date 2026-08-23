/**
 * DUOPLAY PHASE 75 — MASTER CANARY PLAYTEST & STABILIZATION RUNNER
 * 
 * Runs all 5 dedicated test suites covering:
 * 1. Bluff Master 2.0 (P0: Truth/Bluff validation, wager, fact reveal)
 * 2. Code Breaker (P0: Progression tracking, keyword slots, cipher decoding)
 * 3. Battle Arena (P0/P1: Dash consumption, virtual controls, multi-device touch)
 * 4. Puzzle Relay (P1: Onboarding tutorial, letter tile swapping, anagram matching)
 * 5. Mini Golf (P1: Power control threshold, realistic hole sinking, course 7/9 fairness)
 */

import { execSync } from 'child_process';
import path from 'path';

const tests = [
  'test-bluff-master-validation.ts',
  'test-code-breaker-progression.ts',
  'test-battle-arena-controls.ts',
  'test-puzzle-relay-onboarding.ts',
  'test-mini-golf-fairness.ts',
];

console.log('====================================================');
console.log('🎮 DUOPLAY PHASE 75 — CANARY PLAYTEST & FIX RUNNER');
console.log('====================================================\n');

let passedCount = 0;

tests.forEach((testFile, index) => {
  const filePath = path.join('scripts', 'phase75', testFile);
  console.log(`[${index + 1}/${tests.length}] Running ${testFile}...`);
  try {
    const output = execSync(`npx tsx ${filePath}`, { encoding: 'utf-8', stdio: 'pipe' });
    console.log(output.trim());
    console.log(`✓ ${testFile} passed!\n`);
    passedCount++;
  } catch (err: any) {
    console.error(`❌ ${testFile} failed!`);
    if (err.stdout) console.log(err.stdout);
    if (err.stderr) console.error(err.stderr);
    process.exit(1);
  }
});

console.log('====================================================');
console.log(`🎉 ALL ${passedCount}/${tests.length} PHASE 75 SUITES PASSED PERFECTLY!`);
console.log('====================================================');
