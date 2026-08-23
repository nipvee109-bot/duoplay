/**
 * DUOPLAY PHASE 83 — TEST SUITE 5: MOBILE INPUT & MULTI-TOUCH SAFETY
 * Tests [H]:
 * - Touch identifier remains stable during multi-touch.
 * - changedTouches / touches loops isolate correct finger.
 * - Touch targets and action handlers prevent unwanted gesture cancellations.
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
console.log('🥊 DUOPLAY PHASE 83: [5/5] MOBILE INPUT SAFETY AUDIT 🥊');
console.log('================================================================\n');

// 1. Audit MiniArena3D.tsx touch tracking
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(
  miniArenaCode.includes('joystickTouchIdRef.current = touch.identifier;'),
  '[H] 3D Mini Arena: Records exact touch identifier on touch start'
);

assert(
  miniArenaCode.includes('touch.identifier === joystickTouchIdRef.current'),
  '[H] 3D Mini Arena: Filters movement events to matching touch identifier'
);

assert(
  miniArenaCode.includes('touch-none'),
  '[H] 3D Mini Arena: Applies touch-none CSS to prevent default browser scrolling/gestures'
);

// 2. Audit BattleArena.tsx touch tracking
const battleArenaPath = path.resolve(process.cwd(), 'src/pages/games/BattleArena.tsx');
const battleArenaCode = fs.readFileSync(battleArenaPath, 'utf-8');

assert(
  battleArenaCode.includes('joystickTouchIdRef.current = touch.identifier;'),
  '[H] 2D Battle Arena: Records exact touch identifier on touch start'
);

assert(
  battleArenaCode.includes('touch.identifier === joystickTouchIdRef.current'),
  '[H] 2D Battle Arena: Filters movement events to matching touch identifier'
);

// 3. Audit TurboRace.tsx touch tracking
const turboRacePath = path.resolve(process.cwd(), 'src/pages/games/TurboRace.tsx');
const turboRaceCode = fs.readFileSync(turboRacePath, 'utf-8');

assert(
  turboRaceCode.includes('touch-none select-none'),
  '[H] Turbo Race: Disables default gestures on mobile control bar'
);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Mobile Input Safety Audit.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL MOBILE INPUT & MULTI-TOUCH SAFETY TESTS PASSED!\n');
}
