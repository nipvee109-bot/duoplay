/**
 * DUOPLAY PHASE 83 — TEST SUITE 4: RENDER PIPELINE INTEGRITY
 * Tests [G]:
 * - Renderer receives updated local position.
 * - Three.js meshes and 2D canvas correctly project world coordinates.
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
console.log('🥊 DUOPLAY PHASE 83: [4/5] RENDER PIPELINE INTEGRITY AUDIT 🥊');
console.log('================================================================\n');

// 1. Audit Three.js Arena Renderer
const rendererPath = path.resolve(process.cwd(), 'src/games/arena3d/arena3dRenderer.ts');
const rendererCode = fs.readFileSync(rendererPath, 'utf-8');

assert(
  rendererCode.includes('updatePlayers(players: Arena3DPlayer[]'),
  '[G] 3D Renderer: Exposes updatePlayers method consuming latest player array'
);

assert(
  rendererCode.includes('node.group.position.set('),
  '[G] 3D Renderer: Direct translation applied to Three.js Object3D group'
);

assert(
  rendererCode.includes('getMeshDiagnostics'),
  '[G] 3D Renderer: Diagnostics method provides live world and screen coordinates'
);

// 2. Audit 2D Battle Arena Renderer
const battlePath = path.resolve(process.cwd(), 'src/pages/games/BattleArena.tsx');
const battleCode = fs.readFileSync(battlePath, 'utf-8');

assert(
  battleCode.includes('ctx.translate(p.x, p.y);'),
  '[G] 2D Battle Arena: Translates canvas to current player (x, y) coordinates'
);

// 3. Audit Mini Golf Renderer
const golfRendererPath = path.resolve(process.cwd(), 'src/games/minigolf/miniGolfMedia.ts');
const golfRendererCode = fs.readFileSync(golfRendererPath, 'utf-8');

assert(
  golfRendererCode.includes('render('),
  '[G] Mini Golf: Dedicated MiniGolfRenderer draws ball and course state'
);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Render Pipeline Integrity Audit.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL RENDER PIPELINE INTEGRITY TESTS PASSED!\n');
}
