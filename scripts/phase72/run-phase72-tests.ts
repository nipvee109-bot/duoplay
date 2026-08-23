/**
 * DUOPLAY PHASE 72: MASTER BATTLE ARENA BALANCE & TUNING TEST RUNNER
 * 
 * Executes all Phase 72 balance suites + baseline regressions + build check.
 */

import { execSync } from 'child_process';
import { runArenaBalanceTest } from './test-arena-balance';
import { runArenaEnergyEconomyTest } from './test-arena-energy-economy';
import { runArenaPowerupDistributionTest } from './test-arena-powerup-distribution';
import { runArenaEventBalanceTest } from './test-arena-event-balance';
import { runArenaComebackBalanceTest } from './test-arena-comeback-balance';
import { runArenaMapBalanceTest } from './test-arena-map-balance';
import { runArenaSpawnSafetyTest } from './test-arena-spawn-safety';
import { runArenaSimulationTest } from './test-arena-simulation';

async function runAllPhase72Tests() {
  console.log('================================================================');
  console.log('⚖️ DUOPLAY PHASE 72: BATTLE ARENA BALANCE & TUNING MASTER SUITE ⚖️');
  console.log('================================================================\n');

  let passed = 0;
  let total = 0;

  const testSteps = [
    { name: '1. Ability Archetypes & Counterplay Balance', fn: runArenaBalanceTest },
    { name: '2. Energy Economy & Anti-Spam Bounds', fn: runArenaEnergyEconomyTest },
    { name: '3. Power-Up Distribution & Map Coverage', fn: runArenaPowerupDistributionTest },
    { name: '4. Dynamic Event Balance & Warning Margins', fn: runArenaEventBalanceTest },
    { name: '5. Comeback Surge & Leader Bounty Engine', fn: runArenaComebackBalanceTest },
    { name: '6. 3 Distinct Maps Balance & Geometry', fn: runArenaMapBalanceTest },
    { name: '7. Spawn Safety & Respawn Fairness (100 runs)', fn: runArenaSpawnSafetyTest },
    { name: '8. 100-Match Fairness & Diagnostic Win Rate Simulation', fn: runArenaSimulationTest },
  ];

  for (const step of testSteps) {
    total++;
    try {
      process.stdout.write(`▶ Running: ${step.name} ... `);
      step.fn();
      console.log('✅ PASS');
      passed++;
    } catch (err) {
      console.log('❌ FAIL');
      console.error(err);
      process.exit(1);
    }
  }

  // Phase 68, Phase 69, and Phase 71 baseline regressions
  total++;
  try {
    process.stdout.write('▶ Running: 9. Phase 68 Battle Arena Baseline Tests ... ');
    execSync('npx -y tsx scripts/phase68/run-phase68-tests.ts', { stdio: 'pipe' });
    console.log('✅ PASS');
    passed++;
  } catch (err) {
    console.log('❌ FAIL');
    process.exit(1);
  }

  total++;
  try {
    process.stdout.write('▶ Running: 10. Phase 69 Battle Arena Depth Tests ... ');
    execSync('npx -y tsx scripts/phase69/run-phase69-tests.ts', { stdio: 'pipe' });
    console.log('✅ PASS');
    passed++;
  } catch (err) {
    console.log('❌ FAIL');
    process.exit(1);
  }

  total++;
  try {
    process.stdout.write('▶ Running: 11. Phase 71 Battle Arena Combat Expansion Tests ... ');
    execSync('npx -y tsx scripts/phase71/run-phase71-tests.ts', { stdio: 'pipe' });
    console.log('✅ PASS');
    passed++;
  } catch (err) {
    console.log('❌ FAIL');
    process.exit(1);
  }

  // Build check
  total++;
  try {
    process.stdout.write('▶ Running: 12. Production TypeScript & Vite Build Check ... ');
    execSync('npm run build', { stdio: 'pipe' });
    console.log('✅ PASS');
    passed++;
  } catch (err) {
    console.log('❌ FAIL');
    process.exit(1);
  }

  console.log('\n================================================================');
  console.log(`Phase 72 Balance Tests Summary: ${passed}/${total} Passed`);
  console.log('🎉 ALL PHASE 72 BATTLE ARENA BALANCE CHECKS PASSED! 🎉');
  console.log('================================================================\n');
}

runAllPhase72Tests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
