import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';

console.log('================================================================');
console.log('📦 DUOPLAY PHASE 47: 64 PRODUCTION GAMES INVENTORY AUDIT 📦');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const prodGames = GAME_DEFINITIONS.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION');
assert(prodGames.length >= 64, `Must hold at least 64 Production Games (got ${prodGames.length})`);

console.log(`Audited: ${prodGames.length}/64 Production Games:\n`);
console.log('| # | ID | Name | Category | Players | Realtime | Recovery | Rematch |');
console.log('|---|---|---|---|---|---|---|---|');

prodGames.forEach((g, idx) => {
  assert(g.status === 'PRODUCTION' || g.status === undefined, `Game ${g.id} must be PRODUCTION`);
  assert(g.minPlayers >= 1 && g.maxPlayers >= 2, `Game ${g.id} player bounds valid`);
  console.log(
    `| ${idx + 1} | \`${g.id}\` | ${g.name} | ${g.category} | ${g.minPlayers}-${g.maxPlayers} | ${g.supportsRealtime !== false ? '✅' : '❌'} | ${g.supportsRecovery !== false ? '✅' : '❌'} | ${g.supportsRematch !== false ? '✅' : '❌'} |`
  );
});

console.log('\n================================================================');
console.log('🎉 64 PRODUCTION GAMES INVENTORY AUDIT PASSED! 🎉');
console.log('================================================================\n');
