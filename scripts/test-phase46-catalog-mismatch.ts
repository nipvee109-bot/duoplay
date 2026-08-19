import { GAME_DEFINITIONS, getProductionGames, getCanaryGames, getAllGames, getGameDefinition } from '../src/games/gameDefinitions';
import { getQuestionsForGame } from '../src/games/content/gameData';
import { recommendationService } from '../src/services/recommendationService';

console.log('================================================================');
console.log('🔧 DUOPLAY PHASE 46: CATALOG MISMATCH & REGISTRY AUDIT 🔧');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runPhase46Tests() {
  // 1. Verify Production & Canary Counts in GAME_DEFINITIONS
  console.log('--- 1. Testing Registry Counts in GAME_DEFINITIONS ---');
  const prodBuiltIn = GAME_DEFINITIONS.filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION');
  const canaryBuiltIn = GAME_DEFINITIONS.filter(g => g.status === 'CANARY');
  
  assert(prodBuiltIn.length >= 64, `Built-in Production Games must be >= 64 (got ${prodBuiltIn.length})`);
  assert(canaryBuiltIn.length >= 3, `Built-in Canary Games must be >= 3 (got ${canaryBuiltIn.length})`);
  assert(GAME_DEFINITIONS.length >= 67, `Total registered games in GAME_DEFINITIONS must be >= 67 (got ${GAME_DEFINITIONS.length})`);
  console.log(`  ✅ ${prodBuiltIn.length} Built-in Production Games + ${canaryBuiltIn.length} Canary Games = ${GAME_DEFINITIONS.length} Total Games in Registry [MEASURED]`);

  // 2. Verify the 7 Promoted Games
  console.log('\n--- 2. Testing 7 Promoted Games Metadata & Status ---');
  const promotedIds = [
    'brain-rush',
    'who-is-lying',
    'beat-tap',
    'sketch-and-guess',
    'reaction-duel-pro',
    'wrong-answer-wins',
    'target-rush',
  ];

  for (const pid of promotedIds) {
    const game = getGameDefinition(pid as any);
    assert(!!game, `Promoted game "${pid}" must exist in registry`);
    assert(game?.status === 'PRODUCTION', `Game "${pid}" must have status PRODUCTION`);
    assert(!!game?.name && !!game?.desc && !!game?.category, `Game "${pid}" must have valid name, desc, category`);
    assert(game?.minPlayers >= 2 && game?.maxPlayers >= 2, `Game "${pid}" player range valid`);
    assert(game?.supportsRealtime === true, `Game "${pid}" must support realtime`);
    assert(game?.supportsRecovery === true, `Game "${pid}" must support recovery`);
    assert(game?.supportsRematch === true, `Game "${pid}" must support rematch`);

    const questions = getQuestionsForGame(pid, 5);
    assert(questions.length >= 5, `Game "${pid}" must have at least 5 questions mapped in content pool`);
    console.log(`  ✅ [PROMOTED] ${game?.name} (${pid}) -> 100% Contract Compliant`);
  }

  // 3. Verify the 3 Canary Games
  console.log('\n--- 3. Testing 3 Canary Games Isolation ---');
  const canaryIds = ['puzzle-relay', 'bluff-master-2', 'code-breaker'];
  for (const cid of canaryIds) {
    const game = GAME_DEFINITIONS.find(g => g.id === cid);
    assert(!!game, `Canary game "${cid}" must exist in registry`);
    assert(game?.status === 'CANARY', `Game "${cid}" must have status CANARY`);
    console.log(`  ✅ [CANARY] ${game?.name} (${cid}) -> Safely Isolated with status CANARY`);
  }

  // 4. Verify Public Functions Exclude Canary
  console.log('\n--- 4. Testing Public API Isolation ---');
  const publicGames = getAllGames();
  for (const cid of canaryIds) {
    assert(!publicGames.some(g => g.id === cid), `Public getAllGames() must NOT include canary game "${cid}"`);
  }
  console.log(`  ✅ Public Game Library (${publicGames.length} games) completely isolates Canary modules [MEASURED]`);

  // 5. Verify Recommendations & Discovery
  console.log('\n--- 5. Testing Recommendations & Search Discovery ---');
  const trending = recommendationService.getTrendingGames(10);
  assert(trending.length > 0, 'Trending games must return non-empty list');
  for (const cid of canaryIds) {
    assert(!trending.some(g => g.id === cid), `Recommendations must NOT include canary game "${cid}"`);
  }
  console.log('  ✅ Recommendation engine properly indexes production games and excludes canary [MEASURED]');

  // 6. Base 57 Games Regression Protection
  console.log('\n--- 6. Testing 57 Base Games Regression Protection ---');
  const base57Ids = [
    'guess-my-answer', 'this-or-that', 'who-knows-better', 'telepathy', 'red-flag-green-flag',
    'compatibility-quiz', 'first-impression', 'couple-memory-lane', 'secret-admiration', 'future-plans',
    'apology-style', 'food-compatibility', 'vacation-match', 'would-you-rather', 'truth-or-dare',
    'two-truths-one-lie', 'never-have-i-ever', 'reaction-duel', 'confession-booth', 'embarrassing-moments',
    'friendship-roast', 'hot-takes', 'celebrity-match', 'superpower-trade', 'zombie-survival',
    'werewolf', 'most-likely-to', 'charades', 'draw-and-guess', 'five-second',
    'spin-picker', 'word-chain', 'emoji-decode', 'thai-pop-trivia', 'movie-buff-quiz',
    'thai-culture-quiz', 'reverse-words', 'secret-agent', 'pun-championship', 'rhyme-battle',
    'riddle-master', 'taboo-challenge', 'fast-math', 'color-clash', 'higher-or-lower',
    'rock-paper-scissors-duel', 'fast-typing', 'odd-one-out', 'sound-match', 'dice-duel',
    'russian-roulette-party', 'unpopular-opinion', 'fastest-finger', 'guess-the-number', 'category-battle',
    'memory-match', 'who-is-faster'
  ];

  for (const baseId of base57Ids) {
    const game = getGameDefinition(baseId as any);
    assert(!!game, `Base game "${baseId}" must exist`);
    assert(game?.status === 'PRODUCTION' || game?.status === undefined, `Base game "${baseId}" must be PRODUCTION`);
  }
  console.log('  ✅ All 57 Base Games 100% Intact and verified without regression [MEASURED]');

  console.log('\n================================================================');
  console.log('🎉 ALL PHASE 46 CATALOG MISMATCH TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runPhase46Tests().catch((err) => {
  console.error('Phase 46 Test Failed:', err);
  process.exit(1);
});
