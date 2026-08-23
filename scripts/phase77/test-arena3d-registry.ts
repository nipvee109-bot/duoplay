/**
 * DUOPLAY 3D MINI ARENA: REGISTRY & CATALOG INTEGRITY TEST
 */

import { GAME_DEFINITIONS, getCanaryGames, getProductionGames } from '../../src/games/gameDefinitions';

console.log('================================================================');
console.log('🥊 DUOPLAY 3D MINI ARENA: REGISTRY & CATALOG INTEGRITY TEST 🥊');
console.log('================================================================\n');

let failedTests = 0;

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${msg}`);
    failedTests++;
  } else {
    console.log(`✅ PASS: ${msg}`);
  }
}

// 1. Definition Lookup
const game = GAME_DEFINITIONS.find((g) => g.id === '3d-mini-arena');
assert(game !== undefined, 'Game "3d-mini-arena" is registered in gameDefinitions');
assert(game?.status === 'CANARY', 'Game status is CANARY (starts as experimental Canary)');
assert(game?.minPlayers === 2, 'Min players is 2');
assert(game?.maxPlayers === 4, 'Max players is 4 (focused 2-4 party game)');
assert(game?.tags.includes('3D') === true, 'Contains "3D" tag');
assert(game?.supportsRealtime === true, 'Supports realtime multiplayer');
assert(game?.supportsRematch === true, 'Supports instant rematch');

// 2. Catalog Integrity
const builtInProd = GAME_DEFINITIONS.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION');
const canaryGames = getCanaryGames();

console.log(`Built-in Production Games: ${builtInProd.length}`);
console.log(`Canary Games:              ${canaryGames.length}`);
console.log(`Total Built-in Games:      ${GAME_DEFINITIONS.length}`);

assert(builtInProd.length === 65, 'Built-in Production games count is exactly 65');
assert(canaryGames.length === 6, 'Canary games count is 6 (puzzle-relay, bluff-master-2, code-breaker, battle-arena, mini-golf, 3d-mini-arena)');
assert(GAME_DEFINITIONS.length === 71, 'Total built-in games is exactly 71');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL 3D MINI ARENA REGISTRY TESTS PASSED!\n');
}
