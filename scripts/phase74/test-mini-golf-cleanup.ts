/**
 * DUOPLAY PHASE 74: MINI GOLF CLEANUP & LIFECYCLE AUDIT
 */

import * as fs from 'fs';
import * as path from 'path';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCleanupTest() {
  console.log('================================================================');
  console.log('🧹 DUOPLAY PHASE 74: CLEANUP & LIFECYCLE AUDIT 🧹');
  console.log('================================================================\n');

  const componentPath = path.resolve(process.cwd(), 'src/pages/games/MiniGolf.tsx');
  const content = fs.readFileSync(componentPath, 'utf-8');

  // 1. Check cancelAnimationFrame cleanup in useEffect
  console.log('--- 1. Checking requestAnimationFrame Cleanup ---');
  assert(content.includes('cancelAnimationFrame'), 'Component must clean up RAF on unmount');
  assert(content.includes('animFrameIdRef'), 'Component must track RAF ID in ref');
  console.log('  ✅ Animation frame lifecycle cleanup verified.\n');

  // 2. Check window Event Listeners Cleanup
  console.log('--- 2. Checking Window Event Listeners Cleanup ---');
  assert(content.includes("window.removeEventListener('keydown'"), 'Keydown event listener must be removed on unmount');
  console.log('  ✅ Keydown event listener removal verified.\n');

  // 3. Check Timers and Intervals Cleanup
  console.log('--- 3. Checking Timers & Intervals Lifecycle ---');
  assert(content.includes('clearTimeout'), 'Component must clear preview timers');
  assert(content.includes('clearInterval'), 'Component must clear simulation intervals');
  console.log('  ✅ Timers and interval cleanup verified.\n');

  console.log('================================================================');
  console.log('🎉 CLEANUP & LIFECYCLE TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runCleanupTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
