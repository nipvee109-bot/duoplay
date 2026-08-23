import {
  GAME_DEFINITIONS,
  getProductionGames,
  getCanaryGames,
  getAllGames,
  getGameDefinition,
} from '../src/games/gameDefinitions';
import {
  gameDiscoveryService,
  GAME_DISCOVERY_REGISTRY,
  CANONICAL_CATEGORIES,
} from '../src/services/gameDiscoveryService';
import * as fs from 'fs';
import * as path from 'path';

console.log('🧪 Starting VRITPLAY — PREVIEW → PRODUCTION MASTER REGRESSION SUITE...\n');

let passed = 0;
let failed = 0;

function assert(name: string, condition: boolean, details?: string) {
  if (condition) {
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${name} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

// ─── 1. Registry Promotion & Status Verification ────────────────────────────
console.log('1. Registry Promotion & Status Verification');
assert('GAME_DEFINITIONS contains exactly 82 games', GAME_DEFINITIONS.length === 82, `Found ${GAME_DEFINITIONS.length}`);

const productionGames = GAME_DEFINITIONS.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION');
assert('All 82 games have status === "PRODUCTION"', productionGames.length === 82, `Found ${productionGames.length}`);

const canaryGames = getCanaryGames();
assert('0 games remain in CANARY status', canaryGames.length === 0, `Found ${canaryGames.length}`);

const uniqueIds = new Set(GAME_DEFINITIONS.map((g) => g.id));
assert('All 82 game IDs are strictly unique', uniqueIds.size === 82, `Unique IDs: ${uniqueIds.size}`);

// ─── 2. Discovery Metadata Coverage (100% for all 82 games) ─────────────────
console.log('\n2. Discovery Metadata Coverage (100% for all 82 games)');
const registryKeys = Object.keys(GAME_DISCOVERY_REGISTRY);
assert('GAME_DISCOVERY_REGISTRY contains exactly 82 entries', registryKeys.length === 82, `Found ${registryKeys.length}`);

const missingMetadata = GAME_DEFINITIONS.filter((g) => !GAME_DISCOVERY_REGISTRY[g.id]);
assert('Zero games are missing Discovery Metadata', missingMetadata.length === 0, `Missing: ${missingMetadata.map((g) => g.id).join(', ')}`);

// Check metadata field completeness for every game
let invalidMetadataCount = 0;
for (const game of GAME_DEFINITIONS) {
  const meta = GAME_DISCOVERY_REGISTRY[game.id];
  if (!meta) {
    invalidMetadataCount++;
    continue;
  }
  if (
    !meta.name ||
    !meta.desc ||
    !meta.icon ||
    !meta.primaryCategory ||
    !meta.categories ||
    meta.categories.length === 0 ||
    !meta.minPlayers ||
    !meta.maxPlayers ||
    !meta.supportedPlayerFilters ||
    meta.supportedPlayerFilters.length === 0 ||
    !meta.controls ||
    !meta.howToPlay ||
    !meta.rules ||
    meta.rules.length === 0 ||
    !meta.tags ||
    meta.tags.length === 0
  ) {
    invalidMetadataCount++;
    console.error(`  ⚠️ Invalid metadata for game: ${game.id}`);
  }
}
assert('All 82 games have 100% complete metadata fields', invalidMetadataCount === 0, `${invalidMetadataCount} invalid`);

// ─── 3. GameRouter Component Mapping Verification ───────────────────────────
console.log('\n3. GameRouter Component Mapping Verification');
const routerContent = fs.readFileSync(path.join(process.cwd(), 'src/pages/games/GameRouter.tsx'), 'utf-8');

const newlyPromotedGames = [
  'skyfall-dodge',
  'color-collapse',
  'power-grid',
  'energy-clash',
  'signal-hunt',
  'pulse-sync',
  'memory-grid',
  'signal-sketch',
  'puzzle-relay',
  'bluff-master-2',
  'code-breaker',
  'battle-arena',
  'mini-golf',
  '3d-mini-arena',
  'chaos-rush',
];

for (const gId of newlyPromotedGames) {
  const isMapped = routerContent.includes(`'${gId}':`);
  assert(`Newly promoted game [${gId}] is mapped to dedicated component in GameRouter.tsx`, isMapped);
}

// ─── 4. Solo & Multiplayer Boundary Invariants ──────────────────────────────
console.log('\n4. Solo & Multiplayer Boundary Invariants');
let invalidPlayerCount = 0;
for (const game of GAME_DEFINITIONS) {
  if (game.minPlayers < 1 || game.maxPlayers < game.minPlayers) {
    invalidPlayerCount++;
    console.error(`  ⚠️ Invalid player count for game: ${game.id} (${game.minPlayers} - ${game.maxPlayers})`);
  }
}
assert('All 82 games have valid minPlayers >= 1 and maxPlayers >= minPlayers', invalidPlayerCount === 0);

// Check solo playable game definition
const soloGames = GAME_DEFINITIONS.filter((g) => g.minPlayers === 1);
assert('THE HAUNTING is registered as solo-capable (minPlayers === 1)', soloGames.some((g) => g.id === 'the-haunting'));

// ─── 5. Discovery Filter & Catalog Query Verification ───────────────────────
console.log('\n5. Discovery Filter & Catalog Query Verification');
const allCatalogGames = gameDiscoveryService.getAllMetadata();
assert('gameDiscoveryService.getAllMetadata() returns all 82 games', allCatalogGames.length === 82);

// Filter by categories
for (const cat of CANONICAL_CATEGORIES) {
  const filtered = gameDiscoveryService.filterGames({ categories: [cat.id] });
  assert(`Category "${cat.nameEn}" returns games (> 0)`, filtered.length > 0, `Count: ${filtered.length}`);
}

// Quick play recommendation test
const quickPlay = gameDiscoveryService.getQuickPlayRecommendation({ playerCount: 2, device: 'desktop' });
assert('Quick play recommendation returns valid game', !!quickPlay.selectedGame && quickPlay.eligibleGamesCount > 0);

const quickPlayMobile = gameDiscoveryService.getQuickPlayRecommendation({ playerCount: 4, device: 'mobile' });
assert('Quick play mobile recommendation returns valid game', !!quickPlayMobile.selectedGame && quickPlayMobile.eligibleGamesCount > 0);

// Random game selection test
const randomGame = gameDiscoveryService.getRandomGame({ playerCount: 2 });
assert('Random game selection returns valid game', !!randomGame.selectedGame && randomGame.eligibleCount > 0);

// ─── SUMMARY ────────────────────────────────────────────────────────────────
console.log('\n======================================================');
console.log(`🏆 VRITPLAY PROMOTION RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log('======================================================\n');

if (failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
