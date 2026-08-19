import { LocalRoomService } from '../../src/services/LocalRoomService';
import { MetricsTracker } from './metrics';
import type { GameType } from '../../src/types';

console.log('================================================================');
console.log('🌪️ DUOPLAY PHASE 48: RECONNECT STORM BENCHMARK 🌪️');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runReconnectStorm(stormSize: number) {
  const service = new LocalRoomService();
  const tracker = new MetricsTracker();

  console.log(`▶ Simulating Reconnect Storm with ${stormSize} simultaneous reconnecting users...`);

  // Setup rooms (4 players per room)
  const roomCount = Math.ceil(stormSize / 4);
  const rooms: Array<{ roomId: string; roomCode: string; hostId: string; players: string[] }> = [];

  for (let r = 0; r < roomCount; r++) {
    const { room, playerId: hostId } = await service.createRoom(`StormHost_${r}`, 'sketch-and-guess' as GameType);
    const p2 = await service.joinRoom(room.roomCode, `StormGuest_${r}_1`);
    const p3 = await service.joinRoom(room.roomCode, `StormGuest_${r}_2`);
    const p4 = await service.joinRoom(room.roomCode, `StormGuest_${r}_3`);
    rooms.push({
      roomId: room.roomId,
      roomCode: room.roomCode,
      hostId,
      players: [hostId, p2.playerId, p3.playerId, p4.playerId],
    });
  }

  // Simulate abrupt disconnect of all guests
  const disconnectTasks: Promise<void>[] = [];
  for (const r of rooms) {
    for (let i = 1; i < r.players.length; i++) {
      disconnectTasks.push(service.leaveRoom(r.roomId, r.players[i]));
    }
  }
  await Promise.all(disconnectTasks);

  // Storm: Reconnect all disconnected users simultaneously
  const stormTasks: Promise<void>[] = [];
  for (const r of rooms) {
    for (let i = 1; i < r.players.length; i++) {
      const pName = `StormGuest_${r.roomId}_${i}`;
      const task = async () => {
        const t0 = Date.now();
        try {
          const res = await service.joinRoom(r.roomCode, pName);
          tracker.record(Date.now() - t0);
          assert(!!res.playerId, 'Reconnection must return valid playerId');
        } catch (err) {
          tracker.record(Date.now() - t0, true);
        }
      };
      stormTasks.push(task());
    }
  }

  await Promise.all(stormTasks);

  const report = tracker.getReport();
  console.log(`  ${tracker.formatReport(`${stormSize} Reconnects`)}`);
  assert(report.errorCount === 0, `Reconnect storm for ${stormSize} had errors`);
  assert(report.p99Ms < 250, `P99 latency must be under 250ms during storm (got ${report.p99Ms}ms)`);

  // Verify all rooms have restored player counts
  for (const r of rooms) {
    const roomState = await service.getRoom(r.roomId);
    assert(
      Object.keys(roomState?.players || {}).length === 4,
      `Room ${r.roomId} must have restored all 4 players`
    );
  }
  console.log(`  ✓ All rooms successfully recovered state after reconnect storm`);
}

async function runAllStormLevels() {
  for (const size of [10, 25, 50, 100]) {
    await runReconnectStorm(size);
  }
  console.log('\n🎉 ALL RECONNECT STORM BENCHMARKS PASSED (0% DROPPED SESSIONS)! 🎉\n');
}

runAllStormLevels().catch((err) => {
  console.error('Reconnect Storm Test Failed:', err);
  process.exit(1);
});
