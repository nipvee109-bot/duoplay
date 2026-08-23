/**
 * DUOPLAY PHASE 74: MASTER TEST RUNNER FOR MINI GOLF
 */

import { execSync } from 'child_process';
import * as path from 'path';

const testFiles = [
  'test-mini-golf-registry.ts',
  'test-mini-golf-physics.ts',
  'test-mini-golf-collision.ts',
  'test-mini-golf-holes.ts',
  'test-mini-golf-turns.ts',
  'test-mini-golf-scoring.ts',
  'test-mini-golf-sync.ts',
  'test-mini-golf-hazards.ts',
  'test-mini-golf-rematch.ts',
  'test-mini-golf-responsive.ts',
  'test-mini-golf-cleanup.ts',
];

async function runAllPhase74Tests() {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════════════╗');
  console.log('║           DUOPLAY — PHASE 74 TEST SUITE: MINI GOLF ⛳          ║');
  console.log('╚════════════════════════════════════════════════════════════════╝');
  console.log('\n');

  let passed = 0;
  let failed = 0;
  const startTime = Date.now();

  for (const file of testFiles) {
    const filePath = path.resolve(process.cwd(), 'scripts/phase74', file);
    console.log(`▶ Running [${file}]...`);
    try {
      execSync(`npx tsx "${filePath}"`, { stdio: 'inherit' });
      passed++;
      console.log(`✅ [${file}] PASSED\n`);
    } catch {
      failed++;
      console.error(`❌ [${file}] FAILED\n`);
    }
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log('================================================================');
  console.log('📊 PHASE 74 TEST SUMMARY');
  console.log('================================================================');
  console.log(`Total Suites: ${testFiles.length}`);
  console.log(`Passed:       ${passed}`);
  console.log(`Failed:       ${failed}`);
  console.log(`Duration:     ${duration}s`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runAllPhase74Tests();
