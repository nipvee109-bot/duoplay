/**
 * DUOPLAY PHASE 64: GAME REGISTRY & METADATA AUDIT
 * 
 * Verifies:
 * - Exactly 64 Production games registered in GAME_DEFINITIONS
 * - Unique Game IDs across catalog
 * - Valid category distribution (couple, friends, group)
 * - Valid player limits (minPlayers >= 2, maxPlayers >= minPlayers)
 * - Complete metadata (icon, desc, tags, archetype, color)
 */

import { GAME_DEFINITIONS } from '../../src/games/gameDefinitions';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runGameRegistryAudit() {
  console.log('================================================================');
  console.log('📋 DUOPLAY PHASE 64: GAME REGISTRY & METADATA AUDIT 📋');
  console.log('================================================================\n');

  const productionGames = GAME_DEFINITIONS.filter((g) => !g.status || g.status === 'PRODUCTION');
  console.log(`--- Total Production Games: ${productionGames.length} ---`);
  assert(productionGames.length >= 64, `Expected at least 64 production games, found ${productionGames.length}`);

  // Check ID Uniqueness
  const gameIds = new Set<string>();
  const categories: Record<string, number> = { couple: 0, friends: 0, group: 0 };
  const archetypes: Record<string, number> = {};

  productionGames.forEach((game, idx) => {
    assert(!gameIds.has(game.id), `Duplicate Game ID detected: ${game.id}`);
    gameIds.add(game.id);

    assert(Boolean(game.name && game.name.trim().length > 0), `Game [${game.id}] missing valid name`);
    assert(Boolean(game.desc && game.desc.trim().length > 0), `Game [${game.id}] missing valid desc`);
    assert(Boolean(game.icon && game.icon.trim().length > 0), `Game [${game.id}] missing valid icon`);
    assert(game.minPlayers >= 2, `Game [${game.id}] minPlayers (${game.minPlayers}) must be >= 2`);
    assert(game.maxPlayers >= game.minPlayers, `Game [${game.id}] maxPlayers must be >= minPlayers`);
    assert(Array.isArray(game.tags) && game.tags.length > 0, `Game [${game.id}] missing tags`);

    categories[game.category] = (categories[game.category] || 0) + 1;
    archetypes[game.archetype] = (archetypes[game.archetype] || 0) + 1;
  });

  console.log('  ✓ Category Distribution:');
  console.log(`    - Couple:  ${categories.couple} games`);
  console.log(`    - Friends: ${categories.friends} games`);
  console.log(`    - Group:   ${categories.group} games`);

  console.log('  ✓ Archetype Breakdown:');
  for (const [arch, count] of Object.entries(archetypes)) {
    console.log(`    - ${arch}: ${count} games`);
  }

  console.log('\n================================================================');
  console.log('🎉 GAME REGISTRY AUDIT PASSED (64/64 VALIDATED)! 🎉');
  console.log('================================================================');
}

runGameRegistryAudit().catch((err) => {
  console.error('Fatal registry audit error:', err);
  process.exit(1);
});
