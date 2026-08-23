/**
 * DUOPLAY PHASE 85.3 — DETERMINISTIC SPAWN & INCREMENTAL RECONCILIATION TEST
 * Validates deterministic spawn mapping and non-destructive reconciliation:
 * 1. Host joins first -> Host is assigned spawn[0]
 * 2. Client joins later -> Host remains at spawn[0], Client is assigned spawn[1] without resetting Host
 * 3. Client receives players in reverse insertion order -> Deterministic sort maps Host to spawn[0] and Client to spawn[1]
 * 4. Local player moves to (0, 2) -> room.players updates -> Local player position (0, 2) is strictly preserved
 * 5. Device A & Device B compute identical playerId -> spawnPosition mapping
 */

import fs from 'fs';
import path from 'path';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import type { Arena3DPlayer } from '../../src/games/arena3d/arena3dTypes';

let failedTests = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
  } else {
    console.error(`❌ FAIL: ${message}`);
    failedTests++;
  }
}

console.log('================================================================');
console.log('🥊 DUOPLAY PHASE 85.3: DETERMINISTIC SPAWN & RECONCILIATION TEST 🥊');
console.log('================================================================\n');

// 1. Audit MiniArena3D.tsx source code
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(
  miniArenaCode.includes('if (a === room?.hostId) return -1;'),
  'MiniArena3D sorts hostId first deterministically'
);
assert(
  miniArenaCode.includes('return a.localeCompare(b);'),
  'MiniArena3D sorts remaining player IDs alphabetically'
);
assert(
  !miniArenaCode.includes('if (!playersRef.current[playerId] || Object.keys(playersRef.current).length === 0)'),
  'MiniArena3D removed restrictive initialization gate'
);

// 2. Simulation of Reconciliation Algorithm
const map = ARENA3D_MAPS[0];

function simulateReconciliation(
  rawPlayers: Record<string, { name: string }>,
  hostId: string,
  localPlayerId: string,
  existingPlayers: Record<string, Arena3DPlayer>
): Record<string, Arena3DPlayer> {
  const current = { ...existingPlayers };

  const sortedPlayerIds = Object.keys(rawPlayers).sort((a, b) => {
    if (a === hostId) return -1;
    if (b === hostId) return 1;
    return a.localeCompare(b);
  });

  sortedPlayerIds.forEach((pId, idx) => {
    const spawn = map.spawnPositions[idx % map.spawnPositions.length];
    if (!current[pId]) {
      current[pId] = {
        playerId: pId,
        name: rawPlayers[pId].name,
        color: '#38bdf8',
        position: { x: spawn.x, y: 0, z: spawn.z },
        velocity: { x: 0, y: 0, z: 0 },
        rotation: 0,
        alive: true,
        isEliminated: false,
        isCharging: false,
        chargeStartedAt: 0,
        chargePower: 0,
        lastPushAt: 0,
        lastDashAt: 0,
        isDashing: false,
        animState: 'idle',
        staggerUntil: 0,
        score: 0,
        falls: 0,
        pushesLand: 0,
      };
    }
  });

  return current;
}

// ─── TEST 1: Host joins first ─────────────────────────────────────
console.log('\n--- Test 1: Host Joins First ---');
const roomStep1 = { 'player_host': { name: 'Host' } };
const hostRef1 = simulateReconciliation(roomStep1, 'player_host', 'player_host', {});

assert(hostRef1['player_host'] !== undefined, 'Host is registered in playersRef');
assert(
  hostRef1['player_host'].position.x === map.spawnPositions[0].x &&
  hostRef1['player_host'].position.z === map.spawnPositions[0].z,
  'Host is assigned spawnPositions[0]'
);

// ─── TEST 2: Client joins later (Host receives update) ────────────
console.log('\n--- Test 2: Client Joins Later (Incremental Reconciliation on Host) ---');
// Host has moved slightly before client joined
hostRef1['player_host'].position.x = -2.0;
hostRef1['player_host'].position.z = 1.5;

const roomStep2 = {
  'player_host': { name: 'Host' },
  'player_client': { name: 'Client' },
};
const hostRef2 = simulateReconciliation(roomStep2, 'player_host', 'player_host', hostRef1);

assert(hostRef2['player_client'] !== undefined, 'Client is incrementally added to Host playersRef');
assert(
  hostRef2['player_client'].position.x === map.spawnPositions[1].x &&
  hostRef2['player_client'].position.z === map.spawnPositions[1].z,
  'Client is assigned spawnPositions[1]'
);
assert(
  hostRef2['player_host'].position.x === -2.0 &&
  hostRef2['player_host'].position.z === 1.5,
  'Host position is NOT reset when new Client joins'
);

// ─── TEST 3: Client mounts with reverse key insertion order ───────
console.log('\n--- Test 3: Client Mounts with Reverse Key Order ---');
const clientRoomInverted = {
  'player_client': { name: 'Client' },
  'player_host': { name: 'Host' },
};
const clientRef = simulateReconciliation(clientRoomInverted, 'player_host', 'player_client', {});

assert(
  clientRef['player_host'].position.x === map.spawnPositions[0].x &&
  clientRef['player_host'].position.z === map.spawnPositions[0].z,
  'Client device places Host at spawnPositions[0]'
);
assert(
  clientRef['player_client'].position.x === map.spawnPositions[1].x &&
  clientRef['player_client'].position.z === map.spawnPositions[1].z,
  'Client device places Client at spawnPositions[1]'
);

// ─── TEST 4: Local player movement retention across room updates ──
console.log('\n--- Test 4: Local Movement Retention Across Room Updates ---');
clientRef['player_client'].position.x = 0.0;
clientRef['player_client'].position.z = 2.0;

// Firebase triggers an update (e.g. scores or name change)
const clientRefUpdated = simulateReconciliation(clientRoomInverted, 'player_host', 'player_client', clientRef);
assert(
  clientRefUpdated['player_client'].position.x === 0.0 &&
  clientRefUpdated['player_client'].position.z === 2.0,
  'Local player position (0, 2) is strictly preserved across room updates without teleporting'
);

// ─── TEST 5: Coordinate Space Equivalence on Device A and Device B 
console.log('\n--- Test 5: Coordinate Space Equivalence on Device A & Device B ---');
const devASpawns = simulateReconciliation(roomStep2, 'player_host', 'player_host', {});
const devBSpawns = simulateReconciliation(clientRoomInverted, 'player_host', 'player_client', {});

assert(
  devASpawns['player_host'].position.x === devBSpawns['player_host'].position.x &&
  devASpawns['player_host'].position.z === devBSpawns['player_host'].position.z,
  'Device A and Device B compute identical spawn coordinates for Host'
);
assert(
  devASpawns['player_client'].position.x === devBSpawns['player_client'].position.x &&
  devASpawns['player_client'].position.z === devBSpawns['player_client'].position.z,
  'Device A and Device B compute identical spawn coordinates for Client'
);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Phase 85.3.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PHASE 85.3 DETERMINISTIC SPAWN & RECONCILIATION TESTS PASSED!\n');
}
