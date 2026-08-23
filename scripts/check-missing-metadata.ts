import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { GAME_DISCOVERY_REGISTRY } from '../src/services/gameDiscoveryService';

console.log('=== MISSING METADATA AUDIT ===\n');

const missingGames = GAME_DEFINITIONS.filter(g => !GAME_DISCOVERY_REGISTRY[g.id]);
console.log(`Total games in GAME_DEFINITIONS: ${GAME_DEFINITIONS.length}`);
console.log(`Total in GAME_DISCOVERY_REGISTRY: ${Object.keys(GAME_DISCOVERY_REGISTRY).length}`);
console.log(`Missing from GAME_DISCOVERY_REGISTRY: ${missingGames.length}\n`);

missingGames.forEach((g, idx) => {
  console.log(`${idx + 1}. [${g.id}] "${g.name}" (Status: ${g.status || 'PRODUCTION'}, Category: ${g.category})`);
});
