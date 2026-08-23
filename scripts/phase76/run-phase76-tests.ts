/**
 * DUOPLAY PHASE 76: CANARY FINAL QUALITY PASS MASTER RUNNER
 */

import { execSync } from 'child_process';

console.log('====================================================');
console.log('🎮 DUOPLAY PHASE 76 — CANARY FINAL QUALITY TEST RUNNER');
console.log('====================================================\n');

const testScripts = [
  'scripts/phase76/test-code-breaker-progression.ts',
  'scripts/phase76/test-battle-arena-touch-and-depth.ts',
  'scripts/phase76/test-puzzle-relay-content-quality.ts',
];

let allPassed = true;

for (let i = 0; i < testScripts.length; i++) {
  const script = testScripts[i];
  console.log(`[${i + 1}/${testScripts.length}] Running ${script}...`);
  try {
    const output = execSync(`npx tsx ${script}`, { encoding: 'utf-8' });
    console.log(output);
    console.log(`-> ✅ PASS: ${script}\n`);
  } catch (err: any) {
    console.error(`-> ❌ FAIL: ${script}`);
    console.error(err.stdout || err.message);
    allPassed = false;
  }
}

if (!allPassed) {
  console.error('❌ SOME PHASE 76 TESTS FAILED.');
  process.exit(1);
} else {
  console.log('🎉 ALL 3/3 PHASE 76 TEST SUITES PASSED PERFECTLY!\n');
}
