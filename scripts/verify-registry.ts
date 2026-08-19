import { getProductionGames, getCanaryGames, getAllGamesIncludingCanary } from '../src/games/gameDefinitions';

console.log('--- DUOPLAY GAME REGISTRY VERIFICATION ---');
const prodGames = getProductionGames();
const canaryGames = getCanaryGames();
const allGames = getAllGamesIncludingCanary();

console.log('Production Games Count:', prodGames.length);
console.log('Canary Games Count:', canaryGames.length);
console.log('Total Registered Games Count:', allGames.length);

console.log('\nProduction Game IDs:');
console.log(prodGames.map(g => g.id));

console.log('\nCanary Game IDs:');
console.log(canaryGames.map(g => g.id));
