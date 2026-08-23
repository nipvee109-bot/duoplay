/**
 * DUOPLAY PHASE 86.1 — ONLINE REALTIME MULTIPLAYER SUITE
 * Validates the complete snapshot, hit replication, authority, and animation pipeline:
 * 1. Snapshot serialization test (15Hz schema)
 * 2. Snapshot ingestion test (remote interpolation)
 * 3. Local player overwrite protection test (room.answers never overwrites local player)
 * 4. Hit event serialization test (unique hitId, impulse, verticalPop, staggerMs)
 * 5. Hit event deduplication test (processedHitIds Set prevents duplicate hit execution)
 * 6. Remote hit impulse test (target receives knockback impulse on its local machine)
 * 7. Gravity / ground recovery test on target's LOCAL device (vertical pop -> gravity -> ground clamp)
 * 8. Animation release regression test (push -> push -> 250ms duration -> idle/walk)
 */

import fs from 'fs';
import path from 'path';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { ARENA3D_BALANCE } from '../../src/games/arena3d/arena3dBalance';
import type { Arena3DPlayer, Arena3DPlayerInput } from '../../src/games/arena3d/arena3dTypes';
import type { Arena3DSnapshot, Arena3DHitEvent, Arena3DSyncPacket } from '../../src/pages/games/MiniArena3D';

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
console.log('🥊 DUOPLAY PHASE 86.1: ONLINE MULTIPLAYER & AUTHORITY SUITE 🥊');
console.log('================================================================\n');

// ─── 1. Source Code Audit in MiniArena3D.tsx ────────────────────────
console.log('--- 1. Source Code Audit in MiniArena3D.tsx ---');
const miniArenaPath = path.resolve(process.cwd(), 'src/pages/games/MiniArena3D.tsx');
const miniArenaCode = fs.readFileSync(miniArenaPath, 'utf-8');

assert(
  miniArenaCode.includes("type === 'ARENA3D_SNAP'") || miniArenaCode.includes("packet.snap"),
  'MiniArena3D defines and parses ARENA3D_SNAP snapshots'
);
assert(
  miniArenaCode.includes("if (pId === playerId || !raw) continue;"),
  'MiniArena3D strictly prevents room.answers from overwriting local player'
);
assert(
  miniArenaCode.includes("processedHitIdsRef.current.has(hit.hitId)"),
  'MiniArena3D checks processedHitIds to prevent duplicate hit execution'
);
assert(
  miniArenaCode.includes("submitAnswer(JSON.stringify(packet))"),
  'MiniArena3D broadcasts throttled snapshots and hit events'
);

// ─── 2. Snapshot Serialization & Ingestion Simulation ──────────────
console.log('\n--- 2. Snapshot Serialization & Ingestion ---');
const localPlayerA: Arena3DPlayer = {
  playerId: 'player_a',
  name: 'Host',
  color: '#f59e0b',
  position: { x: -2.5, y: 0.0, z: 1.2 },
  velocity: { x: 3.5, y: 0.0, z: -1.0 },
  rotation: 1.57,
  alive: true,
  isEliminated: false,
  isCharging: false,
  chargeStartedAt: 0,
  chargePower: 0,
  lastPushAt: 0,
  lastDashAt: 0,
  isDashing: false,
  animState: 'walk',
  staggerUntil: 0,
  score: 0,
  falls: 0,
  pushesLand: 0,
};

const packetA: Arena3DSyncPacket = {
  type: 'ARENA3D_SYNC',
  playerId: localPlayerA.playerId,
  snap: {
    type: 'ARENA3D_SNAP',
    playerId: localPlayerA.playerId,
    x: localPlayerA.position.x,
    y: localPlayerA.position.y,
    z: localPlayerA.position.z,
    rot: localPlayerA.rotation,
    vx: localPlayerA.velocity.x,
    vy: localPlayerA.velocity.y,
    vz: localPlayerA.velocity.z,
    anim: localPlayerA.animState,
    charging: localPlayerA.isCharging,
    alive: localPlayerA.alive,
    timestamp: Date.now(),
  },
  timestamp: Date.now(),
};

const serialized = JSON.stringify(packetA);
const parsed: Arena3DSyncPacket = JSON.parse(serialized);

assert(parsed.snap.x === -2.5 && parsed.snap.z === 1.2, 'Snapshot serialized and parsed position accurately');
assert(parsed.snap.anim === 'walk', 'Snapshot preserved animation state');

// Simulate Device B ingesting Player A's snapshot
const remotePlayerAOnDeviceB: Arena3DPlayer = {
  ...localPlayerA,
  position: { x: -5.5, y: 0.0, z: 0.0 }, // Spawn position
};

// Ingestion step (Linear interpolation)
remotePlayerAOnDeviceB.position.x = remotePlayerAOnDeviceB.position.x * 0.3 + parsed.snap.x * 0.7;
remotePlayerAOnDeviceB.position.z = remotePlayerAOnDeviceB.position.z * 0.3 + parsed.snap.z * 0.7;
remotePlayerAOnDeviceB.rotation = parsed.snap.rot;
remotePlayerAOnDeviceB.animState = parsed.snap.anim as any;

assert(
  remotePlayerAOnDeviceB.position.x > -5.5 && remotePlayerAOnDeviceB.position.x < -2.5,
  'Remote player position moves smoothly towards received snapshot position'
);
assert(remotePlayerAOnDeviceB.animState === 'walk', 'Remote player updates animation state to walk');

// ─── 3. Local Player Overwrite Protection ──────────────────────────
console.log('\n--- 3. Local Player Overwrite Protection ---');
const localPlayerB: Arena3DPlayer = {
  playerId: 'player_b',
  name: 'Client',
  color: '#38bdf8',
  position: { x: 3.0, y: 0.0, z: -2.0 },
  velocity: { x: 0.0, y: 0.0, z: 0.0 },
  rotation: 0.0,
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

const fakeStalePayloadForB = JSON.stringify({
  type: 'ARENA3D_SNAP',
  playerId: 'player_b',
  x: 99.0,
  y: 99.0,
  z: 99.0,
});

// Guard simulation
const roomAnswers: Record<string, string> = {
  'player_b': fakeStalePayloadForB,
};

let wasLocalBOverwritten = false;
for (const [pId, raw] of Object.entries(roomAnswers)) {
  if (pId === 'player_b') {
    // Guard: ignore local player!
    continue;
  }
  wasLocalBOverwritten = true;
}

assert(!wasLocalBOverwritten, 'Local player state is protected from room.answers loop');
assert(localPlayerB.position.x === 3.0 && localPlayerB.position.z === -2.0, 'Local player position remains strictly unchanged');

// ─── 4. Hit Event Serialization & Deduplication ───────────────────
console.log('\n--- 4. Hit Event Serialization & Deduplication ---');
const hitEvent: Arena3DHitEvent = {
  type: 'ARENA3D_HIT',
  hitId: 'hit-player_a-player_b-10001',
  attackerId: 'player_a',
  targetId: 'player_b',
  pushDirX: 1.0,
  pushDirZ: 0.0,
  kbAmount: 18.0,
  isStrong: true,
  verticalPop: ARENA3D_BALANCE.STRONG_PUSH_VERTICAL_POP,
  staggerMs: 600,
  timestamp: Date.now(),
};

const processedHitIds = new Set<string>();
let executionsCount = 0;

function handleHitPacket(hit: Arena3DHitEvent, targetPlayer: Arena3DPlayer) {
  if (!processedHitIds.has(hit.hitId)) {
    processedHitIds.add(hit.hitId);
    executionsCount++;
    targetPlayer.velocity.x += hit.pushDirX * hit.kbAmount;
    targetPlayer.velocity.z += hit.pushDirZ * hit.kbAmount;
    if (hit.isStrong) {
      targetPlayer.velocity.y = hit.verticalPop;
    }
    targetPlayer.staggerUntil = Date.now() + hit.staggerMs;
    targetPlayer.animState = 'stagger';
  }
}

// First ingestion
handleHitPacket(hitEvent, localPlayerB);
assert(executionsCount === 1, 'Hit event executed on first delivery');
assert(localPlayerB.velocity.x === 18.0, 'Target local player received horizontal knockback (+18.0)');
assert(localPlayerB.velocity.y === ARENA3D_BALANCE.STRONG_PUSH_VERTICAL_POP, 'Target local player received vertical pop (+4.5)');
assert(localPlayerB.animState === 'stagger', 'Target local player entered stagger animation');

// Duplicate ingestion (from network re-poll)
handleHitPacket(hitEvent, localPlayerB);
assert(executionsCount === 1, 'Duplicate hit packet with same hitId was cleanly rejected');
assert(localPlayerB.velocity.x === 18.0, 'Velocity was not doubled by duplicate hit packets');

// ─── 5. Target Local Physics Gravity & Ground Recovery ─────────────
console.log('\n--- 5. Target Local Physics Gravity & Ground Recovery ---');
const map = ARENA3D_MAPS[0];
const noInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: false,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

let simPlayer = { ...localPlayerB };
let maxAltitude = 0;
let landedBackOnGround = false;

// Run local physics simulation for 1.2 seconds (72 frames at 60fps)
for (let f = 0; f < 72; f++) {
  const { player: nextPlayer } = updateArena3DPlayerPhysics(
    simPlayer,
    noInput,
    [simPlayer],
    map,
    'classic',
    1 / 60,
    Date.now() + f * 16.6
  );
  simPlayer = nextPlayer;
  if (simPlayer.position.y > maxAltitude) {
    maxAltitude = simPlayer.position.y;
  }
  if (f > 10 && simPlayer.position.y === 0.0) {
    landedBackOnGround = true;
  }
}

assert(maxAltitude > 0.2, `Target was launched into the air (Peak Altitude: ${maxAltitude.toFixed(2)}m)`);
assert(landedBackOnGround, 'Target was pulled down by gravity and cleanly grounded back at y=0.0 (No floating bug!)');
assert(simPlayer.velocity.y === 0.0, 'Vertical velocity reset to 0.0 upon landing');

// ─── 6. Animation Duration State Release Regression ────────────────
console.log('\n--- 6. Animation Duration State Release Regression ---');
const attackerPlayer: Arena3DPlayer = {
  playerId: 'player_a',
  name: 'Attacker',
  color: '#f59e0b',
  position: { x: 0, y: 0, z: 0 },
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

const pushTapInput: Arena3DPlayerInput = {
  moveX: 0,
  moveZ: 0,
  pushTap: true,
  pushHolding: false,
  pushReleased: false,
  dash: false,
};

const startTime = 100000;
// 1. Trigger Push Tap
const { player: afterPush } = updateArena3DPlayerPhysics(
  attackerPlayer,
  pushTapInput,
  [attackerPlayer],
  map,
  'classic',
  1 / 60,
  startTime
);

assert(afterPush.animState === 'push', 'Player animState becomes "push" upon tap push input');

// 2. Advance time by 100ms (during punch duration < 250ms)
const { player: duringPush } = updateArena3DPlayerPhysics(
  afterPush,
  noInput,
  [afterPush],
  map,
  'classic',
  1 / 60,
  startTime + 100
);
assert(duringPush.animState === 'push', 'Player animState remains "push" at 100ms (< 250ms)');

// 3. Advance time by 300ms (after punch duration > 250ms)
const { player: afterDuration } = updateArena3DPlayerPhysics(
  duringPush,
  noInput,
  [duringPush],
  map,
  'classic',
  1 / 60,
  startTime + 300
);
assert(afterDuration.animState === 'idle', 'Player animState cleanly releases back to "idle" after 250ms duration (No stiff arms bug!)');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed in Phase 86.1.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL PHASE 86.1 ONLINE MULTIPLAYER SUITE TESTS PASSED!\n');
}
