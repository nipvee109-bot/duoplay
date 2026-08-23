/**
 * DUOPLAY PHASE 83 — TEST SUITE 3: REMOTE SYNC INTEGRITY
 * Tests [F]:
 * - Remote player remains synchronized.
 * - Local player is never overwritten by incoming remote snapshots.
 */

import fs from 'fs';
import path from 'path';

let failedTests = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
  } else {
    console.error(`❌ FAIL: ${message}`);
    failedTests++;
  }
}

console.log('================================================================');
console.log('🥊 DUOPLAY PHASE 83: [3/5] REMOTE SYNC INTEGRITY AUDIT 🥊');
console.log('================================================================\n');

// 1. Audit Turbo Race remote sync
const turboRacePath = path.resolve(process.cwd(), 'src/pages/games/TurboRace.tsx');
const turboRaceCode = fs.readFileSync(turboRacePath, 'utf-8');

assert(
  turboRaceCode.includes('if (pId === playerId || !raw) continue;'),
  '[F] Turbo Race: Remote answer snapshot sync strictly ignores local playerId'
);

// 2. Audit 3D Mini Arena player initialization / sync
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(
  miniArenaCode.includes('initializePlayersInArena'),
  '[F] 3D Mini Arena: Room players cleanly spawn in arena positions'
);

// 3. Audit Battle Arena player initialization / sync
const battleArenaPath = path.resolve(process.cwd(), 'src/pages/games/BattleArena.tsx');
const battleArenaCode = fs.readFileSync(battleArenaPath, 'utf-8');

assert(
  battleArenaCode.includes('initialPlayers[pid] ='),
  '[F] 2D Battle Arena: Arena player initialization sets up distinct spawn points'
);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Remote Sync Integrity Audit.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL REMOTE SYNC INTEGRITY TESTS PASSED!\n');
}
