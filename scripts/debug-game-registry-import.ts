console.log('[DEBUG 1] Starting diagnostic test');

console.log('[DEBUG 2] Testing import of types');
import type { GameType } from '../src/types';
console.log('[DEBUG 2_OK] Types imported');

console.log('[DEBUG 3] Testing dynamic import of src/games/gameDefinitions');
import('../src/games/gameDefinitions')
  .then((mod) => {
    console.log('[DEBUG 3_OK] gameDefinitions imported successfully!');
    console.log('[DEBUG 4] Testing getProductionGames()');
    const prod = mod.getProductionGames();
    console.log('[DEBUG 4_OK] Production games count:', prod.length);
    console.log('[DEBUG 5] Testing getCanaryGames()');
    const canary = mod.getCanaryGames();
    console.log('[DEBUG 5_OK] Canary games count:', canary.length);
    console.log('[DEBUG 6] Testing getAllGamesIncludingCanary()');
    const all = mod.getAllGamesIncludingCanary();
    console.log('[DEBUG 6_OK] Total registered games count:', all.length);
    process.exit(0);
  })
  .catch((err) => {
    console.error('[DEBUG ERROR] Import failed:', err);
    process.exit(1);
  });
