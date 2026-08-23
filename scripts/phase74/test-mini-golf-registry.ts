/**
 * DUOPLAY PHASE 74: MINI GOLF REGISTRY & CONFIG AUDIT
 */

import { GAME_DEFINITIONS, getCanaryGames, getProductionGames } from '../../src/games/gameDefinitions';
import { GOLF_HOLES } from '../../src/games/minigolf/miniGolfCourses';
import { getGameContentProfile } from '../../src/games/config/gameContentProfiles';
import { getGameContentConfig } from '../../src/games/utils/gameContentConfig';
import * as fs from 'fs';
import * as path from 'path';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRegistryAudit() {
  console.log('================================================================');
  console.log('📋 DUOPLAY PHASE 74: MINI GOLF REGISTRY AUDIT 📋');
  console.log('================================================================\n');

  // 1. Central Catalog Counts
  console.log('--- 1. Auditing Central Catalog Counts ---');
  const allBuiltIn = GAME_DEFINITIONS;
  const prodGames = allBuiltIn.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION');
  const canaryGames = getCanaryGames();

  console.log(`  ✓ Built-in Production Games: ${prodGames.length}`);
  console.log(`  ✓ Canary Staging Games:      ${canaryGames.length}`);

  const golfDef = allBuiltIn.find((g) => g.id === 'mini-golf');
  assert(Boolean(golfDef), 'mini-golf must exist in catalog');
  assert(golfDef?.status === 'CANARY', 'mini-golf status must be CANARY');
  assert(golfDef?.minPlayers === 2 && golfDef?.maxPlayers === 8, 'mini-golf player range must be 2-8');
  assert(Boolean(golfDef?.supportsRealtime), 'mini-golf must support realtime');
  assert(Boolean(golfDef?.supportsRecovery), 'mini-golf must support recovery');
  assert(Boolean(golfDef?.supportsRematch), 'mini-golf must support rematch');
  console.log('  ✅ Central registry entry validated as CANARY.\n');

  // 2. GameRouter Mapping
  console.log('--- 2. Auditing GameRouter Routing ---');
  const routerPath = path.resolve(process.cwd(), 'src/pages/games/GameRouter.tsx');
  const routerContent = fs.readFileSync(routerPath, 'utf-8');
  assert(routerContent.includes("'mini-golf':"), 'GameRouter must contain mini-golf route');
  assert(routerContent.includes('MiniGolf'), 'GameRouter must map to MiniGolf component');
  console.log('  ✅ GameRouter mapping validated.\n');

  // 3. Holes Geometry & Variants
  console.log('--- 3. Auditing 9 Course Holes ---');
  assert(GOLF_HOLES.length === 9, 'Must have exactly 9 course holes');
  GOLF_HOLES.forEach((hole, idx) => {
    assert(hole.number === idx + 1, `Hole index ${idx + 1} must match hole number`);
    assert(hole.par >= 2 && hole.par <= 5, `Hole ${hole.number} par must be between 2 and 5`);
    assert(hole.teePosition.x > 0 && hole.teePosition.y > 0, `Hole ${hole.number} tee position must be valid`);
    assert(hole.cupPosition.x > 0 && hole.cupPosition.y > 0, `Hole ${hole.number} cup position must be valid`);
    assert(hole.walls.length > 0, `Hole ${hole.number} must have boundary walls`);
    console.log(`  ✓ Hole ${hole.number}: ${hole.name} (Par ${hole.par}) — ${hole.walls.length} walls, ${hole.obstacles.length} obstacles, ${hole.hazards.length} hazards`);
  });
  console.log('  ✅ All 9 hole definitions validated.\n');

  // 4. Content Profiles & Configs
  console.log('--- 4. Auditing Content Profiles & Config ---');
  const profile = getGameContentProfile('mini-golf');
  const config = getGameContentConfig('mini-golf');
  assert(profile.contentType === 'SPECIAL', 'Content profile must be SPECIAL');
  assert(profile.variants.length === 9, 'Must have 9 hole variants in profile');
  assert(config.contentType === 'SPECIAL', 'Content config must be SPECIAL');
  console.log('  ✅ Content profiles validated.\n');

  console.log('================================================================');
  console.log('🎉 MINI GOLF REGISTRY & ASSET AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runRegistryAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
