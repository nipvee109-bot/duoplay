/**
 * DUOPLAY PHASE 68: BATTLE ARENA REGISTRY & CONFIG AUDIT
 */

import { GAME_DEFINITIONS, getCanaryGames } from '../../src/games/gameDefinitions';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { ARENA_BALANCE } from '../../src/games/arena/arenaBalance';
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
  console.log('📋 DUOPLAY PHASE 68: BATTLE ARENA REGISTRY AUDIT 📋');
  console.log('================================================================\n');

  // 1. Central Catalog Counts
  console.log('--- 1. Auditing Central Catalog Counts ---');
  const allBuiltIn = GAME_DEFINITIONS;
  const prodGames = allBuiltIn.filter((g) => !g.status || g.status === 'PRODUCTION');
  const canaryGames = getCanaryGames();

  console.log(`  ✓ Built-in Production Games: ${prodGames.length}`);
  console.log(`  ✓ Canary Staging Games:      ${canaryGames.length}`);

  assert(prodGames.length >= 60, `Expected at least 60 production games, got ${prodGames.length}`);
  assert(canaryGames.length >= 1, `Expected at least 1 canary game, got ${canaryGames.length}`);

  const arenaDef = allBuiltIn.find((g) => g.id === 'battle-arena');
  assert(Boolean(arenaDef), 'battle-arena must exist in catalog');
  assert(arenaDef?.minPlayers === 2 && arenaDef?.maxPlayers === 8, 'battle-arena player range must be 2-8');
  assert(Boolean(arenaDef?.supportsRealtime), 'battle-arena must support realtime');
  assert(Boolean(arenaDef?.supportsRecovery), 'battle-arena must support recovery');
  assert(Boolean(arenaDef?.supportsRematch), 'battle-arena must support rematch');
  console.log('  ✅ Central registry entry validated.\n');

  // 2. GameRouter Mapping
  console.log('--- 2. Auditing GameRouter Routing ---');
  const routerPath = path.resolve(process.cwd(), 'src/pages/games/GameRouter.tsx');
  const routerContent = fs.readFileSync(routerPath, 'utf-8');
  assert(routerContent.includes("'battle-arena':"), 'GameRouter must contain battle-arena route');
  assert(routerContent.includes('BattleArena'), 'GameRouter must map to BattleArena component');
  console.log('  ✅ GameRouter mapping validated.\n');

  // 3. Map System Validation
  console.log('--- 3. Auditing Map Assets & Geometry ---');
  assert(ARENA_MAPS.length === 3, 'Expected 3 arena maps');
  ARENA_MAPS.forEach((map) => {
    assert(map.spawnPositions.length >= 8, `Map ${map.id} must have at least 8 spawn points`);
    assert(map.obstacles.length > 0, `Map ${map.id} must have obstacles`);
    assert(map.itemSpawns.length > 0, `Map ${map.id} must have item spawns`);
    console.log(`  ✓ Map [${map.id}] ${map.name}: ${map.obstacles.length} Obstacles, ${map.itemSpawns.length} Items, ${map.spawnPositions.length} Spawns`);
  });
  console.log('  ✅ Map configurations validated.\n');

  // 4. Content Profiles & Configs
  console.log('--- 4. Auditing Content Profiles & Config ---');
  const profile = getGameContentProfile('battle-arena');
  const config = getGameContentConfig('battle-arena');
  assert(profile.contentType === 'SPECIAL', 'Content profile must be SPECIAL');
  assert(profile.variants.length === 3, 'Must have 3 map variants in profile');
  assert(config.contentType === 'SPECIAL', 'Content config must be SPECIAL');
  console.log('  ✅ Content profiles validated.\n');

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA REGISTRY & ASSET AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runRegistryAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
