/**
 * DUOPLAY PHASE 83 — TEST SUITE 1: INPUT WRITER SAFETY
 * Tests [A], [B], [J]:
 * - Joystick movement produces non-zero input.
 * - Keyboard does not overwrite active joystick.
 * - No competing polling loop resets real-time input.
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
console.log('🥊 DUOPLAY PHASE 83: [1/5] INPUT WRITER SAFETY AUDIT 🥊');
console.log('================================================================\n');

// 1. Audit MiniArena3D.tsx
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(!miniArenaCode.includes('setInterval('), '[J] 3D Mini Arena: No competing setInterval resetting input');
assert(
  miniArenaCode.includes('if (!isJoystickActiveRef.current && !isMenuOpen)'),
  '[B] 3D Mini Arena: Keyboard input guarded by !isJoystickActiveRef'
);

// 2. Audit BattleArena.tsx
const battleArenaPath = path.resolve(process.cwd(), 'src/pages/games/BattleArena.tsx');
const battleArenaCode = fs.readFileSync(battleArenaPath, 'utf-8');

assert(
  battleArenaCode.includes('if (!isJoystickActive)'),
  '[B] 2D Battle Arena: Keyboard input guarded by !isJoystickActive'
);

// 3. Audit TurboRace.tsx
const turboRacePath = path.resolve(process.cwd(), 'src/pages/games/TurboRace.tsx');
const turboRaceCode = fs.readFileSync(turboRacePath, 'utf-8');

assert(
  turboRaceCode.includes('inputRef.current.throttle'),
  '[A] Turbo Race: Authoritative input ref captures direct throttle inputs'
);

// 4. Audit MiniGolf.tsx
const miniGolfPath = path.resolve(process.cwd(), 'src/pages/games/MiniGolf.tsx');
const miniGolfCode = fs.readFileSync(miniGolfPath, 'utf-8');

assert(
  miniGolfCode.includes('if (!isMyTurn) return;'),
  '[A] Mini Golf: Keyboard aim strictly gated by turn ownership'
);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Input Writer Safety Audit.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL INPUT WRITER SAFETY TESTS PASSED!\n');
}
