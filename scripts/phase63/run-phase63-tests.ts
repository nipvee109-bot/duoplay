/**
 * DUOPLAY PHASE 63: MASTER VERIFICATION RUNNER
 * 
 * Runs the full Phase 63 Verification Suite:
 * - P0: Room Join & Multiplayer State Sync Verification
 * - P1: Priority Games Gameplay Depth Verification
 * - P2: Content Pool & Random Round System Verification
 * - Production Game Regression Audit across all 64 games
 */

import { execSync } from 'child_process';

function runStep(title: string, cmd: string) {
  console.log(`\n================================================================`);
  console.log(`🚀 RUNNING: ${title}`);
  console.log(`================================================================`);
  try {
    const output = execSync(cmd, { stdio: 'inherit', cwd: process.cwd() });
    console.log(`✅ ${title} PASSED\n`);
  } catch (error: any) {
    console.error(`❌ ${title} FAILED:`, error.message);
    process.exit(1);
  }
}

console.log('================================================================');
console.log('🌟 DUOPLAY PHASE 63: COMPREHENSIVE MASTER VERIFICATION 🌟');
console.log('================================================================');

// 1. P0 Room Join Verification
runStep('P0 — Room Join & Session Persistence', 'npx -y tsx scripts/phase63/test-p0-room-join.ts');

// 2. P1 Priority Games Gameplay Upgrade
runStep('P1 — Priority Games Gameplay Depth', 'npx -y tsx scripts/phase63/test-p1-priority-games.ts');

// 3. P2 Content Pool System
runStep('P2 — Content Pool & Random Round System', 'npx -y tsx scripts/phase63/test-p2-content-pools.ts');

// 4. Quality Audit & 64 Production Games Regression
runStep('Quality Audit & Regression Test', 'npx -y tsx scripts/phase63/game-quality-audit.ts');

// 5. Production Build Verification
runStep('Vite Production TypeScript & Bundle Build', 'npm run build');

console.log('================================================================');
console.log('🎉 ALL PHASE 63 VERIFICATION CHECKS PASSED WITH ZERO REGRESSIONS! 🎉');
console.log('================================================================');
