import { GAME_DEFINITIONS, GameDefinitionFull } from '../src/games/gameDefinitions';
import { GAME_DISCOVERY_REGISTRY } from '../src/services/gameDiscoveryService';

console.log('=== VRITPLAY GAME REGISTRY AUDIT ===\n');

const totalGames = GAME_DEFINITIONS.length;
const productionGames = GAME_DEFINITIONS.filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION');
const canaryGames = GAME_DEFINITIONS.filter(g => g.status === 'CANARY');
const otherStatusGames = GAME_DEFINITIONS.filter(g => g.status && g.status !== 'PRODUCTION' && g.status !== 'CANARY');

console.log(`Total games in GAME_DEFINITIONS: ${totalGames}`);
console.log(`Current PRODUCTION games: ${productionGames.length}`);
console.log(`Current CANARY / PREVIEW games: ${canaryGames.length}`);
console.log(`Other status games: ${otherStatusGames.length}\n`);

console.log('--- CANARY / PREVIEW GAMES LIST ---');
canaryGames.forEach((g, idx) => {
  const meta = GAME_DISCOVERY_REGISTRY[g.id];
  console.log(`${idx + 1}. [${g.id}] "${g.name}"`);
  console.log(`   - Category: ${g.category} | Players: ${g.minPlayers}-${g.maxPlayers} | Archetype: ${g.archetype}`);
  console.log(`   - Meta in Discovery Registry: ${!!meta ? 'YES' : 'NO'}`);
  console.log(`   - Color: ${g.color} | Icon: ${g.icon}`);
});
