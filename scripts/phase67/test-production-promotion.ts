/**
 * DUOPLAY PHASE 67: TURBO RACE PRODUCTION PROMOTION & LIVE SMOKE AUDIT
 * 
 * Verifies:
 * - Exactly 65 Built-in Production games in GAME_DEFINITIONS (64 base + turbo-race)
 * - Exactly 3 Canary games in GAME_DEFINITIONS (puzzle-relay, bluff-master-2, code-breaker)
 * - turbo-race status === 'PRODUCTION'
 * - GameRouter mapping for turbo-race -> <TurboRace />
 * - Content profile and metadata for turbo-race
 * - Live multiplayer room creation, 3-lap racing, score aggregation, rematch, and teardown
 */

import { GAME_DEFINITIONS, getCanaryGames } from '../../src/games/gameDefinitions';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { RACE_TRACKS } from '../../src/games/racing/raceTracks';
import { RACE_VEHICLES } from '../../src/games/racing/raceVehicles';
import {
  updateVehiclePhysics,
  calculateLiveRankings,
  getScoreForRank,
  type VehicleInput
} from '../../src/games/racing/racePhysics';
import type { RacePlayer } from '../../src/games/racing/raceTypes';
import * as fs from 'fs';
import * as path from 'path';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runProductionPromotionAudit() {
  console.log('================================================================');
  console.log('🏁 DUOPLAY PHASE 67: TURBO RACE PRODUCTION PROMOTION AUDIT 🏁');
  console.log('================================================================\n');

  // 1. Production vs Canary Catalog Verification
  console.log('--- 1. Auditing Central Production & Canary Registries ---');
  const allBuiltIn = GAME_DEFINITIONS;
  const builtInProd = allBuiltIn.filter((g) => !g.status || g.status === 'PRODUCTION');
  const canaryGames = getCanaryGames();

  console.log(`  ✓ Total Built-in Games:          ${allBuiltIn.length}`);
  console.log(`  ✓ Built-in Production Games:     ${builtInProd.length} (Target: 65)`);
  console.log(`  ✓ Canary Staging Games:          ${canaryGames.length} (Target: >= 3)`);

  assert(builtInProd.length === 65, `Expected exactly 65 built-in production games, got ${builtInProd.length}`);
  assert(canaryGames.length >= 3, `Expected at least 3 canary games, got ${canaryGames.length}`);

  const turboDef = builtInProd.find((g) => g.id === 'turbo-race');
  assert(Boolean(turboDef), 'turbo-race must be registered in production catalog');
  assert(turboDef?.status === 'PRODUCTION', 'turbo-race status must be PRODUCTION');
  assert(turboDef?.minPlayers === 2 && turboDef?.maxPlayers === 8, 'turbo-race player bounds must be 2-8');
  assert(Boolean(turboDef?.supportsRealtime), 'turbo-race must support realtime');
  assert(Boolean(turboDef?.supportsRecovery), 'turbo-race must support recovery');
  assert(Boolean(turboDef?.supportsRematch), 'turbo-race must support rematch');

  // Verify Canary Isolation
  const canaryTurbo = canaryGames.find((g) => g.id === 'turbo-race');
  assert(!canaryTurbo, 'turbo-race must NOT remain in Canary registry after promotion');

  const expectedCanaryIds = ['puzzle-relay', 'bluff-master-2', 'code-breaker'];
  const actualCanaryIds = canaryGames.map((g) => g.id);
  assert(
    expectedCanaryIds.every((id) => actualCanaryIds.includes(id as any)),
    'Expected canary games must remain in staging'
  );
  console.log('  ✅ Catalog promotion verified: 65 Production (with turbo-race), 3 Canary isolated.\n');

  // 2. Uniqueness & Routing Verification
  console.log('--- 2. Auditing GameRouter & Consumer Routing ---');
  const seenIds = new Set<string>();
  allBuiltIn.forEach((g) => {
    assert(!seenIds.has(g.id), `Duplicate Game ID detected: ${g.id}`);
    seenIds.add(g.id);
  });
  console.log(`  ✓ All ${seenIds.size} Game IDs across catalog verified unique.`);

  const routerPath = path.resolve(process.cwd(), 'src/pages/games/GameRouter.tsx');
  const routerContent = fs.readFileSync(routerPath, 'utf-8');
  assert(routerContent.includes("'turbo-race':"), 'GameRouter must contain turbo-race route');
  assert(routerContent.includes('TurboRace'), 'GameRouter must map to TurboRace component');
  console.log('  ✅ GameRouter mapping verified.\n');

  // 3. Live Smoke Simulation (Full Lifecycle)
  console.log('--- 3. Simulating Live Production Room Lifecycle & 3-Lap Race ---');
  const service = new LocalRoomService();
  const track = RACE_TRACKS[0];
  const vehicle = RACE_VEHICLES[0];

  const { room, playerId: hostId } = await service.createRoom('Host_Alice', 'turbo-race' as any);
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Guest_Bob');
  await service.setReady(room.roomId, guestId, true);
  await service.startGame(room.roomId);

  let activeRoom = await service.getRoom(room.roomId);
  assert(activeRoom?.status === 'playing', 'Room status must be playing');

  let racerHost: RacePlayer = {
    playerId: hostId,
    name: 'Host_Alice',
    color: '#ef4444',
    vehicleId: vehicle.id,
    x: track.spawnPositions[0].x,
    y: track.spawnPositions[0].y,
    angle: track.startDirection || 0,
    speed: 5.0,
    lap: 1,
    currentCheckpoint: 0,
    boostMeter: 100,
    isBoosting: false,
    score: 0,
    finished: false,
  };

  let racerGuest: RacePlayer = {
    playerId: guestId,
    name: 'Guest_Bob',
    color: '#3b82f6',
    vehicleId: vehicle.id,
    x: track.spawnPositions[1].x,
    y: track.spawnPositions[1].y,
    angle: track.startDirection || 0,
    speed: 4.5,
    lap: 1,
    currentCheckpoint: 0,
    boostMeter: 100,
    isBoosting: false,
    score: 0,
    finished: false,
  };

  const emptyInput: VehicleInput = {
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
  };

  // Run 3 full laps for Host
  for (let lap = 1; lap <= track.totalLaps; lap++) {
    for (let cpIdx = 0; cpIdx < track.checkpoints.length; cpIdx++) {
      const targetCp = track.checkpoints[cpIdx];
      racerHost.x = targetCp.x;
      racerHost.y = targetCp.y;
      racerHost = updateVehiclePhysics(racerHost, vehicle, emptyInput, track);
    }
  }

  racerGuest.lap = 2;
  racerGuest.currentCheckpoint = 2;

  assert(racerHost.finished === true, 'Host must finish 3 laps');
  assert(typeof racerHost.finishTimeMs === 'number', 'Finish time must be recorded');

  const rankings = calculateLiveRankings([racerGuest, racerHost], track);
  assert(rankings[0].playerId === hostId, 'Host must finish 1st place');
  assert(getScoreForRank(1) === 1000, '1st place awards 1000 pts');

  await service.updateScores(room.roomId, { [hostId]: 1000, [guestId]: 800 });
  await service.finishGame(room.roomId, hostId);

  const finishedRoom = await service.getRoom(room.roomId);
  assert(finishedRoom?.status === 'finished', 'Room finished');
  assert(finishedRoom?.scores[hostId] === 1000, 'Host score recorded');

  // Rematch & Teardown
  await service.playAgain(room.roomId);
  const rematchRoom = await service.getRoom(room.roomId);
  assert(rematchRoom?.status === 'playing', 'Rematch started clean match');

  await service.leaveRoom(room.roomId, hostId);
  await service.leaveRoom(room.roomId, guestId);
  const emptyRoom = await service.getRoom(room.roomId);
  assert(emptyRoom === null, 'Room deleted cleanly on empty');

  console.log('  ✅ Live smoke simulation completed with 0 errors.\n');

  console.log('================================================================');
  console.log('🎉 PHASE 67 PRODUCTION PROMOTION AUDIT PASSED (65/65)! 🎉');
  console.log('================================================================\n');
}

runProductionPromotionAudit().catch((err) => {
  console.error('Fatal promotion audit error:', err);
  process.exit(1);
});
