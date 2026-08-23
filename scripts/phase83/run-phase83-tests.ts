/**
 * DUOPLAY PHASE 83 — MASTER CROSS-PLATFORM HARDENING TEST RUNNER
 * Runs all Phase 83 suites and historical regression suites (Phase 81, 80, 79, 78, 77).
 */

import { execSync } from 'child_process';
import path from 'path';

console.log('====================================================');
console.log('🥊 DUOPLAY PHASE 83 — FULL REGRESSION & HARDENING RUNNER');
console.log('====================================================\n');

const testSuites = [
  // Phase 83 Dedicated Hardening Suites
  'scripts/phase83/test-input-writer-safety.ts',
  'scripts/phase83/test-local-state-integrity.ts',
  'scripts/phase83/test-remote-sync-integrity.ts',
  'scripts/phase83/test-render-pipeline-integrity.ts',
  'scripts/phase83/test-mobile-input-safety.ts',
  // Historical Regression Suites
  'scripts/phase81/test-movement-games-safety-audit.ts',
  'scripts/phase80/test-arena3d-forensic-input.ts',
  'scripts/phase79/test-arena3d-runtime-and-platform.ts',
  'scripts/phase78/test-arena3d-mobile-input-pipeline.ts',
  'scripts/phase77/test-arena3d-registry.ts',
  'scripts/phase77/test-arena3d-physics-and-push.ts',
  'scripts/phase77/test-arena3d-multiplayer-and-lms.ts',
];

let allPassed = true;

testSuites.forEach((suitePath, idx) => {
  console.log(`[${idx + 1}/${testSuites.length}] Running ${suitePath}...`);
  try {
    const fullPath = path.resolve(process.cwd(), suitePath);
    execSync(`npx tsx "${fullPath}"`, { stdio: 'inherit' });
    console.log(`-> ✅ PASS: ${suitePath}\n`);
  } catch {
    console.error(`-> ❌ FAIL: ${suitePath}\n`);
    allPassed = false;
  }
});

if (allPassed) {
  console.log(`🎉 ALL ${testSuites.length}/${testSuites.length} TEST SUITES PASSED PERFECTLY!\n`);
  process.exit(0);
} else {
  console.error('❌ SOME TEST SUITES FAILED.\n');
  process.exit(1);
}
