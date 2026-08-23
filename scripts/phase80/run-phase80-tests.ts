/**
 * DUOPLAY PHASE 80: MASTER TEST RUNNER
 */

import { execSync } from 'child_process';

console.log('====================================================');
console.log('🥊 DUOPLAY PHASE 80 — FULL FORENSIC & REGRESSION RUNNER');
console.log('====================================================\n');

const testScripts = [
  'scripts/phase80/test-arena3d-forensic-input.ts',
  'scripts/phase79/test-arena3d-runtime-and-platform.ts',
  'scripts/phase78/test-arena3d-mobile-input-pipeline.ts',
  'scripts/phase77/test-arena3d-registry.ts',
  'scripts/phase77/test-arena3d-physics-and-push.ts',
  'scripts/phase77/test-arena3d-multiplayer-and-lms.ts',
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
  console.error('❌ SOME TESTS FAILED.');
  process.exit(1);
} else {
  console.log('🎉 ALL 6/6 TEST SUITES PASSED PERFECTLY!\n');
}
