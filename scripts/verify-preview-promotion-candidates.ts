import { GAME_DEFINITIONS, GameDefinitionFull } from '../src/games/gameDefinitions';
import { GAME_DISCOVERY_REGISTRY, CANONICAL_CATEGORIES } from '../src/services/gameDiscoveryService';
import * as fs from 'fs';
import * as path from 'path';

console.log('🧪 Starting Deep Verification of CANARY / PREVIEW Promotion Candidates...\n');

const canaryGames = GAME_DEFINITIONS.filter(g => g.status === 'CANARY');
console.log(`Found ${canaryGames.length} CANARY games to audit:`);

const results: Record<string, {
  id: string;
  name: string;
  componentFileExists: boolean;
  inGameRouter: boolean;
  inDiscoveryRegistry: boolean;
  minPlayers: number;
  maxPlayers: number;
  readyForProduction: boolean;
  issues: string[];
}> = {};

const routerContent = fs.readFileSync(path.join(process.cwd(), 'src/pages/games/GameRouter.tsx'), 'utf-8');

for (const game of canaryGames) {
  const issues: string[] = [];
  
  // 1. Check Component file existence
  const compNameMap: Record<string, string> = {
    'skyfall-dodge': 'SkyfallDodge.tsx',
    'color-collapse': 'ColorCollapse.tsx',
    'power-grid': 'PowerGrid.tsx',
    'energy-clash': 'EnergyClash.tsx',
    'signal-hunt': 'SignalHunt.tsx',
    'pulse-sync': 'PulseSync.tsx',
    'memory-grid': 'MemoryGrid.tsx',
    'signal-sketch': 'SignalSketch.tsx',
    'puzzle-relay': 'PuzzleRelay.tsx',
    'bluff-master-2': 'BluffMaster.tsx',
    'code-breaker': 'CodeBreaker.tsx',
    'battle-arena': 'BattleArena.tsx',
    'mini-golf': 'MiniGolf.tsx',
    '3d-mini-arena': 'MiniArena3D.tsx',
    'chaos-rush': 'ChaosRush.tsx'
  };

  const compFileName = compNameMap[game.id];
  const compFilePath = compFileName ? path.join(process.cwd(), 'src/pages/games', compFileName) : '';
  const componentFileExists = compFilePath ? fs.existsSync(compFilePath) : false;

  if (!componentFileExists) {
    issues.push(`Component file ${compFileName} not found`);
  }

  // 2. Check GameRouter mapping
  const inGameRouter = routerContent.includes(`'${game.id}':`);
  if (!inGameRouter) {
    issues.push(`Not mapped in GameRouter.tsx`);
  }

  // 3. Check Discovery Registry
  const inDiscoveryRegistry = !!GAME_DISCOVERY_REGISTRY[game.id];
  if (!inDiscoveryRegistry) {
    issues.push(`Missing from GAME_DISCOVERY_REGISTRY in gameDiscoveryService.ts`);
  }

  // 4. Inspect Component contents for lifecycle & solo/multiplayer support
  if (componentFileExists) {
    const compCode = fs.readFileSync(compFilePath, 'utf-8');
    
    // Check game over / finished state
    const hasGameOver = compCode.includes('finishGame') || compCode.includes('status === \'finished\'') || compCode.includes('gamePhase') || compCode.includes('GameResult') || compCode.includes('result') || compCode.includes('winner');
    if (!hasGameOver) {
      issues.push(`Component might lack game completion handling`);
    }
  }

  results[game.id] = {
    id: game.id,
    name: game.name,
    componentFileExists,
    inGameRouter,
    inDiscoveryRegistry,
    minPlayers: game.minPlayers,
    maxPlayers: game.maxPlayers,
    readyForProduction: issues.length === 0 || (issues.length === 1 && issues[0].includes('GAME_DISCOVERY_REGISTRY')),
    issues
  };
}

console.log('\n--- AUDIT RESULTS TABLE ---');
for (const [id, r] of Object.entries(results)) {
  console.log(`[${id}] ${r.name}`);
  console.log(`  Component Exists: ${r.componentFileExists ? '✅' : '❌'}`);
  console.log(`  In GameRouter:    ${r.inGameRouter ? '✅' : '❌'}`);
  console.log(`  In Discovery:     ${r.inDiscoveryRegistry ? '✅' : '⚠️ Missing Discovery Metadata'}`);
  console.log(`  Min/Max Players:  ${r.minPlayers} - ${r.maxPlayers}`);
  console.log(`  Status:           ${r.readyForProduction ? '🎯 READY TO PROMOTE' : '❌ NOT READY'}`);
  if (r.issues.length > 0) {
    console.log(`  Issues:           ${r.issues.join(', ')}`);
  }
  console.log('');
}
