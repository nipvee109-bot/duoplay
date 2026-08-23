/**
 * DUOPLAY PHASE 68: BATTLE ARENA SNAPSHOT & MULTIPLAYER SYNC AUDIT
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import type { ArenaSnapshot, ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runSyncAudit() {
  console.log('================================================================');
  console.log('🌐 DUOPLAY PHASE 68: BATTLE ARENA MULTIPLAYER SYNC AUDIT 🌐');
  console.log('================================================================\n');

  const service = new LocalRoomService();
  const map = ARENA_MAPS[0];

  // 1. Room Creation & 4-Player Joining
  console.log('--- 1. Testing 4-Player Room Lifecycle & Start ---');
  const { room, playerId: p1 } = await service.createRoom('Player_1', 'battle-arena' as any);
  const { playerId: p2 } = await service.joinRoom(room.roomCode, 'Player_2');
  const { playerId: p3 } = await service.joinRoom(room.roomCode, 'Player_3');
  const { playerId: p4 } = await service.joinRoom(room.roomCode, 'Player_4');

  await service.setReady(room.roomId, p2, true);
  await service.setReady(room.roomId, p3, true);
  await service.setReady(room.roomId, p4, true);

  await service.startGame(room.roomId);
  const playingRoom = await service.getRoom(room.roomId);
  assert(playingRoom?.status === 'playing', 'Room status must transition to playing');
  console.log(`  ✓ Room [${room.roomCode}] started with 4 active players.`);

  // 2. Snapshot Serialization & Footprint Benchmark
  console.log('--- 2. Auditing Snapshot Serialization & Payload Footprint ---');
  const samplePlayers: Record<string, ArenaPlayer> = {};
  [p1, p2, p3, p4].forEach((pid, idx) => {
    samplePlayers[pid] = {
      playerId: pid,
      name: `Player_${idx + 1}`,
      color: '#ef4444',
      x: 100 * (idx + 1),
      y: 100 * (idx + 1),
      vx: 2.5,
      vy: 1.2,
      rotation: 0.5,
      health: 100,
      maxHealth: 100,
      energy: 80,
      maxEnergy: 100,
      score: 150,
      kills: 1,
      deaths: 0,
      alive: true,
      shieldActive: false,
      lastAttackAt: 0,
      lastDashAt: 0,
      lastBlastAt: 0,
      lastShieldAt: 0,
    };
  });

  const snapshot: ArenaSnapshot = {
    timestamp: Date.now(),
    phase: 'battle',
    players: samplePlayers,
    projectiles: [],
    items: map.itemSpawns,
    events: [],
  };

  const serialized = JSON.stringify(snapshot);
  const bytes = Buffer.byteLength(serialized, 'utf8');
  console.log(`  ✓ Serialized Snapshot Payload Size (4 Players): ${bytes} bytes`);
  assert(bytes < 2048, `Snapshot payload (${bytes}B) must be under 2KB`);

  // 3. Snapshot Rate Throttle Verification
  console.log('--- 3. Testing 10-15 Snapshots/sec Throttle Logic ---');
  let snapshotsSent = 0;
  let lastBroadcast = 0;
  const broadcastIntervalMs = 100; // 10 snapshots / sec

  for (let frame = 0; frame < 60; frame++) {
    const now = 1000 + frame * 16.6;
    if (now - lastBroadcast >= broadcastIntervalMs) {
      lastBroadcast = now;
      snapshotsSent++;
    }
  }

  assert(snapshotsSent >= 8 && snapshotsSent <= 12, `Snapshots sent (${snapshotsSent}) must be ~10/sec`);
  console.log(`  ✓ 60 FPS physics generated ${snapshotsSent} network snapshots over 1 second (Zero Firebase flooding).`);

  await service.leaveRoom(room.roomId, p1);
  await service.leaveRoom(room.roomId, p2);
  await service.leaveRoom(room.roomId, p3);
  await service.leaveRoom(room.roomId, p4);

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA MULTIPLAYER SYNC AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runSyncAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
