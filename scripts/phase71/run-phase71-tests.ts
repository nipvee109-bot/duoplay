/**
 * DUOPLAY PHASE 71: MASTER COMBAT EXPANSION TEST RUNNER
 * 
 * Runs all Phase 71 Battle Arena tests + baseline regression checks.
 */

import { execSync } from 'child_process';

const steps = [
  { name: '1. Ability Archetypes (Dash, Blast, Guardian)', cmd: 'npx -y tsx scripts/phase71/test-arena-abilities.ts' },
  { name: '2. Hit Combos & Energy Recovery', cmd: 'npx -y tsx scripts/phase71/test-arena-combo.ts' },
  { name: '3. Dynamic Arena Events (Danger Zone, Energy Storm, Power Drop)', cmd: 'npx -y tsx scripts/phase71/test-arena-events.ts' },
  { name: '4. Comeback Surge & Leader Bounty Engine', cmd: 'npx -y tsx scripts/phase71/test-arena-comeback.ts' },
  { name: '5. Final Battle Climax & Climax Timing', cmd: 'npx -y tsx scripts/phase71/test-arena-final-battle.ts' },
  { name: '6. Result Screen & 50-Cycle Rematch Lifecycle', cmd: 'npx -y tsx scripts/phase71/test-arena-rematch.ts' },
  { name: '7. Phase 68 Battle Arena Baseline Tests', cmd: 'npx -y tsx scripts/phase68/run-phase68-tests.ts' },
  { name: '8. Phase 69 Battle Arena Depth Tests', cmd: 'npx -y tsx scripts/phase69/run-phase69-tests.ts' },
  { name: '9. Production TypeScript & Vite Build Check', cmd: 'npm run build' },
];

console.log('================================================================');
console.log('⚔️ DUOPLAY PHASE 71: BATTLE ARENA COMBAT EXPANSION SUITE ⚔️');
console.log('================================================================\n');

let passed = 0;
let failed = 0;

for (const step of steps) {
  process.stdout.write(`▶ Running: ${step.name} ... `);
  try {
    execSync(step.cmd, { stdio: 'pipe' });
    console.log('✅ PASS');
    passed++;
  } catch (err: any) {
    console.log('❌ FAIL');
    console.error(`\nError in ${step.name}:\n`, err.stdout?.toString() || err.message);
    failed++;
  }
}

console.log('\n================================================================');
console.log(`Phase 71 Combat Tests Summary: ${passed}/${steps.length} Passed`);
if (failed === 0) {
  console.log('🎉 ALL PHASE 71 BATTLE ARENA COMBAT EXPANSION CHECKS PASSED! 🎉');
  console.log('================================================================\n');
  process.exit(0);
} else {
  console.error(`💥 ${failed} test(s) failed!`);
  console.log('================================================================\n');
  process.exit(1);
}
