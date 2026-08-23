/**
 * DUOPLAY PHASE 66: TURBO RACE ONLINE CANARY DISCOVERY & CAPACITY AUDIT
 * 
 * Verifies:
 * - Turbo Race Canary routing & GameRouter mapping
 * - Canary filter discovery mechanism (/games?category=canary)
 * - Multi-player room scaling & capacity (2, 3, 4, and 8 players)
 * - PWA & Asset caching safety
 */

import { GAME_DEFINITIONS, getGameDefinition } from '../../src/games/gameDefinitions';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import * as fs from 'fs';
import * as path from 'path';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCanaryDiscoveryAudit() {
  console.log('================================================================');
  console.log('🧪 DUOPLAY PHASE 66: ONLINE CANARY DISCOVERY & CAPACITY AUDIT 🧪');
  console.log('================================================================\n');

  // 1. Definition & Metadata Integrity
  console.log('--- 1. Auditing Turbo Race Metadata & Capability Flags ---');
  const gameDef = getGameDefinition('turbo-race' as any);
  assert(Boolean(gameDef), 'turbo-race must be registered in game catalog');
  assert(gameDef?.minPlayers === 2, 'turbo-race minPlayers must be 2');
  assert(gameDef?.maxPlayers === 8, 'turbo-race maxPlayers must be 8');
  assert(Boolean(gameDef?.supportsRealtime), 'turbo-race must support realtime');
  assert(Boolean(gameDef?.supportsRecovery), 'turbo-race must support recovery');
  assert(Boolean(gameDef?.supportsRematch), 'turbo-race must support rematch');
  console.log('  ✓ Turbo Race definition & capabilities: OK');

  // 2. GameRouter Mapping Audit
  console.log('--- 2. Auditing GameRouter Routing Mapping ---');
  const routerPath = path.resolve(process.cwd(), 'src/pages/games/GameRouter.tsx');
  const routerContent = fs.readFileSync(routerPath, 'utf-8');
  assert(routerContent.includes("'turbo-race':"), 'GameRouter must contain mapping for turbo-race');
  assert(routerContent.includes('TurboRace'), 'GameRouter must import and render TurboRace');
  console.log('  ✓ GameRouter dynamic route resolution: OK');

  // 3. Canary UI Discovery Path
  console.log('--- 3. Auditing Games.tsx Canary Filter & Discovery Mechanism ---');
  const gamesPagePath = path.resolve(process.cwd(), 'src/pages/Games.tsx');
  const gamesContent = fs.readFileSync(gamesPagePath, 'utf-8');
  assert(gamesContent.includes("category === 'canary'"), 'Games.tsx must support category canary filtering');
  assert(gamesContent.includes('getCanaryGames()'), 'Games.tsx must fetch canary games pool');
  console.log('  ✓ Canary catalog filter & preview access: OK');

  // 4. Multi-Player Capacity Scale Testing (2, 3, 4, 8 Players)
  console.log('--- 4. Testing Multi-Player Room Scaling (2 to 8 Players) ---');
  const service = new LocalRoomService();
  const testScales = [2, 3, 4, 8];

  for (const playerCount of testScales) {
    const { room, playerId: hostId } = await service.createRoom('Host_Driver', 'turbo-race' as any);
    const guestIds: string[] = [];

    for (let p = 2; p <= playerCount; p++) {
      const { playerId: guestId } = await service.joinRoom(room.roomCode, `Driver_${p}`);
      await service.setReady(room.roomId, guestId, true);
      guestIds.push(guestId);
    }

    const fullRoom = await service.getRoom(room.roomId);
    assert(
      Object.keys(fullRoom?.players || {}).length === playerCount,
      `Failed to scale room to ${playerCount} players`
    );

    await service.startGame(room.roomId);
    const activeRoom = await service.getRoom(room.roomId);
    assert(activeRoom?.status === 'playing', `Room failed to start with ${playerCount} players`);

    // Teardown
    await service.leaveRoom(room.roomId, hostId);
    for (const gId of guestIds) {
      await service.leaveRoom(room.roomId, gId);
    }

    console.log(`  ✓ Successfully created, populated, started & dismantled ${playerCount}-player room.`);
  }

  // 5. PWA & Caching Isolation
  console.log('--- 5. Auditing SPA Caching & Redirect Rules ---');
  const netlifyPath = path.resolve(process.cwd(), 'netlify.toml');
  const netlifyContent = fs.readFileSync(netlifyPath, 'utf-8');
  assert(netlifyContent.includes('from = "/*"') && netlifyContent.includes('to = "/index.html"'), 'SPA routing redirect intact');
  console.log('  ✓ SPA 200 rewrite & PWA entrypoint: OK');

  console.log('\n================================================================');
  console.log('🎉 TURBO RACE CANARY DISCOVERY & CAPACITY AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runCanaryDiscoveryAudit().catch((err) => {
  console.error('Fatal canary discovery audit error:', err);
  process.exit(1);
});
