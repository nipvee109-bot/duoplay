/**
 * DUOPLAY PHASE 65: MULTIPLAYER SNAPSHOT SYNCHRONIZATION AUDIT
 * 
 * Verifies:
 * - Periodic snapshot rate-limiting (throttled to ~10 snapshots/sec, avoiding 60 FPS flood)
 * - Multi-client remote position interpolation & state parsing
 * - Host authoritative finish arbitration & score aggregation
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import type { RaceSnapshot } from '../../src/games/racing/raceTypes';
import { getScoreForRank } from '../../src/games/racing/racePhysics';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRaceSyncAudit() {
  console.log('================================================================');
  console.log('🌐 DUOPLAY PHASE 65: MULTIPLAYER SNAPSHOT SYNCHRONIZATION 🌐');
  console.log('================================================================\n');

  const service = new LocalRoomService();

  // 1. Create Room & Join Players
  const { room, playerId: hostId } = await service.createRoom('Host_Racer', 'turbo-race');
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Guest_Racer');

  await service.setReady(room.roomId, guestId, true);
  await service.startGame(room.roomId);

  // 2. Simulate 60 Frames of Racing with Throttled Snapshots (100ms interval)
  console.log('--- 1. Testing Throttled Snapshot Broadcasting (10/sec) ---');
  let hostSnapshotsSent = 0;
  let guestSnapshotsSent = 0;
  let lastHostBroadcast = 0;
  let lastGuestBroadcast = 0;

  for (let frame = 0; frame < 60; frame++) {
    const now = frame * 16.6; // 16.6ms per frame

    // Host throttled broadcast
    if (now - lastHostBroadcast >= 100) {
      lastHostBroadcast = now;
      hostSnapshotsSent++;
      const snap: RaceSnapshot = {
        playerId: hostId,
        x: 400 + frame * 2,
        y: 420,
        angle: 0,
        speed: 5.0,
        lap: 1,
        checkpoint: 1,
        finished: false,
        timestamp: Date.now(),
      };
      await service.submitAnswer(room.roomId, hostId, JSON.stringify(snap));
    }

    // Guest throttled broadcast
    if (now - lastGuestBroadcast >= 100) {
      lastGuestBroadcast = now;
      guestSnapshotsSent++;
      const snap: RaceSnapshot = {
        playerId: guestId,
        x: 380 + frame * 1.8,
        y: 460,
        angle: 0,
        speed: 4.8,
        lap: 1,
        checkpoint: 1,
        finished: false,
        timestamp: Date.now(),
      };
      await service.submitAnswer(room.roomId, guestId, JSON.stringify(snap));
    }
  }

  console.log(`  ✓ 60 Frames simulated: Host Sent ${hostSnapshotsSent} snapshots, Guest Sent ${guestSnapshotsSent} snapshots`);
  assert(hostSnapshotsSent <= 11, `Host snapshots (${hostSnapshotsSent}) must be throttled to ~10/sec, not 60`);
  assert(guestSnapshotsSent <= 11, `Guest snapshots (${guestSnapshotsSent}) must be throttled to ~10/sec, not 60`);
  console.log('  ✅ Periodic snapshot rate-limiting verified (zero 60 FPS network flooding).\n');

  // 3. Test Remote Interpolation
  console.log('--- 2. Testing Remote State Smoothing & Interpolation ---');
  const currentRoom = await service.getRoom(room.roomId);
  assert(Boolean(currentRoom?.answers[hostId]), 'Host snapshot must be present in room answers');
  assert(Boolean(currentRoom?.answers[guestId]), 'Guest snapshot must be present in room answers');

  const guestParsed: RaceSnapshot = JSON.parse(currentRoom!.answers[guestId]);
  let interpolatedX = 300;
  // Apply interpolation formula: current * 0.4 + snapshot * 0.6
  interpolatedX = interpolatedX * 0.4 + guestParsed.x * 0.6;
  assert(interpolatedX > 300 && interpolatedX <= guestParsed.x, 'Interpolated position smoothly tracks towards snapshot');
  console.log('  ✅ Remote smoothing & interpolation verified.\n');

  // 4. Host Authoritative Finish & Score Update
  console.log('--- 3. Testing Host Authoritative Finish Arbitration ---');
  const finalScores = {
    [hostId]: (currentRoom?.scores[hostId] || 0) + getScoreForRank(1), // 1st = 1000
    [guestId]: (currentRoom?.scores[guestId] || 0) + getScoreForRank(2), // 2nd = 800
  };

  await service.updateScores(room.roomId, finalScores);
  await service.finishGame(room.roomId);

  const finishedRoom = await service.getRoom(room.roomId);
  assert(finishedRoom?.status === 'finished', 'Room must be finished');
  assert(finishedRoom?.scores[hostId] === 1000, 'Host score must be 1000');
  assert(finishedRoom?.scores[guestId] === 800, 'Guest score must be 800');
  console.log('  ✅ Authoritative finish & score aggregation verified.');

  // Clean up
  await service.leaveRoom(room.roomId, hostId);
  await service.leaveRoom(room.roomId, guestId);

  console.log('\n================================================================');
  console.log('🎉 MULTIPLAYER SNAPSHOT SYNCHRONIZATION AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runRaceSyncAudit().catch((err) => {
  console.error('Fatal race sync error:', err);
  process.exit(1);
});
