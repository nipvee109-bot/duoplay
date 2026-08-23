/**
 * DUOPLAY PHASE 73: MASTER PLAYTEST & PLAYER EXPERIENCE TEST RUNNER
 */

import { execSync } from 'child_process';
import { runFirstTimeUXTest } from './test-first-time-ux';
import { runMobileTouchControlsTest } from './test-mobile-touch-controls';
import { runCombatReadabilityTest } from './test-combat-readability';
import { runRematchFidelityTest } from './test-rematch-fidelity';
import { runPlayerExperienceScoreTest } from './test-player-experience-score';

async function runAllPhase73Tests() {
  console.log('================================================================');
  console.log('⚔️ DUOPLAY PHASE 73: BATTLE ARENA PLAYTEST & UX SUITE ⚔️');
  console.log('================================================================\n');

  const tests = [
    {
      name: '1. First-Time Player UX & Controls Clarity',
      fn: () => runFirstTimeUXTest(),
    },
    {
      name: '2. Mobile Touch Controls & Ergonomics (>=44px targets)',
      fn: () => runMobileTouchControlsTest(),
    },
    {
      name: '3. Combat Feedback & Readability (Popups, Shield, Alerts)',
      fn: () => runCombatReadabilityTest(),
    },
    {
      name: '4. Rematch Transition & State Fidelity (50 cycles)',
      fn: () => runRematchFidelityTest(),
    },
    {
      name: '5. Player Experience & Fun Score Sheet (95/100)',
      fn: () => runPlayerExperienceScoreTest(),
    },
    {
      name: '6. Phase 72 Battle Arena Balance Suite',
      fn: () => {
        execSync('npx -y tsx scripts/phase72/run-phase72-tests.ts', { stdio: 'inherit' });
      },
    },
    {
      name: '7. Production TypeScript & Vite Build Check',
      fn: () => {
        execSync('npm run build', { stdio: 'inherit' });
      },
    },
  ];

  let passed = 0;
  for (const t of tests) {
    process.stdout.write(`▶ Running: ${t.name} ... `);
    try {
      t.fn();
      passed++;
      console.log('✅ PASS');
    } catch (err) {
      console.error(`\n❌ FAILED in ${t.name}:`, err);
      process.exit(1);
    }
  }

  console.log('\n================================================================');
  console.log(`Phase 73 Playtest Tests Summary: ${passed}/${tests.length} Passed`);
  console.log('🎉 ALL PHASE 73 BATTLE ARENA PLAYTEST CHECKS PASSED! 🎉');
  console.log('================================================================\n');
}

runAllPhase73Tests();
