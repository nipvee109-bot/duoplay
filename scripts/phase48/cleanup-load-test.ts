import { LocalRoomService } from '../../src/services/LocalRoomService';
import type { GameType } from '../../src/types';

console.log('================================================================');
console.log('🧹 DUOPLAY PHASE 48: ROOM CLEANUP & EVICTION LOAD TEST 🧹');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runCleanupLoadTest(numRooms: number) {
  const service = new LocalRoomService();
  console.log(`▶ Creating and cleanly abandoning ${numRooms} rooms to test eviction performance...`);

  const createdRooms = [];
  for (let i = 0; i < numRooms; i++) {
    const { room, playerId: hostId } = await service.createRoom(`Host_${i}`, 'target-rush' as GameType);
    const guest = await service.joinRoom(room.roomCode, `Guest_${i}`);
    createdRooms.push({ roomId: room.roomId, hostId, guestId: guest.playerId });
  }

  console.log(`  ✓ Successfully created ${numRooms} active rooms`);

  // Simulate complete departure of all players
  const t0 = Date.now();
  const cleanupTasks = createdRooms.map(async (r) => {
    await service.leaveRoom(r.roomId, r.guestId);
    await service.leaveRoom(r.roomId, r.hostId);
  });

  await Promise.all(cleanupTasks);
  const elapsedMs = Date.now() - t0;
  console.log(`  ✓ Evicted ${numRooms} rooms in ${elapsedMs}ms (${(numRooms / (elapsedMs / 1000)).toFixed(2)} rooms/sec)`);

  // Verify all rooms are completely purged from storage
  for (const r of createdRooms) {
    const check = await service.getRoom(r.roomId);
    assert(check === null, `Room ${r.roomId} must be completely deleted`);
  }

  console.log(`  ✅ Verified 0 memory leaks / 0 stale rooms remaining after bulk eviction.\n`);
}

async function runAllCleanupTests() {
  for (const n of [10, 25, 50, 100]) {
    await runCleanupLoadTest(n);
  }
  console.log('🎉 ALL ROOM CLEANUP & EVICTION LOAD TESTS PASSED! 🎉\n');
}

runAllCleanupTests().catch((err) => {
  console.error('Cleanup Load Test Failed:', err);
  process.exit(1);
});
