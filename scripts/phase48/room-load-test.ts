import { LocalRoomService } from '../../src/services/LocalRoomService';
import type { GameType } from '../../src/types';

console.log('================================================================');
console.log('🚪 DUOPLAY PHASE 48: CONCURRENT ROOM ISOLATION LOAD TEST 🚪');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function testConcurrentRooms(roomCount: number) {
  const service = new LocalRoomService();
  console.log(`▶ Spawning ${roomCount} Concurrent Rooms simultaneously...`);

  const createdRooms: Array<{ roomId: string; roomCode: string; hostId: string; roomIndex: number }> = [];

  // Step 1: Concurrently create roomCount rooms
  const createTasks = Array.from({ length: roomCount }).map(async (_, idx) => {
    const { room, playerId } = await service.createRoom(`Host_${idx}`, 'reaction-duel-pro' as GameType);
    return { roomId: room.roomId, roomCode: room.roomCode, hostId: playerId, roomIndex: idx };
  });

  const results = await Promise.all(createTasks);
  createdRooms.push(...results);

  // Step 2: Validate Unique IDs and Room Codes
  const roomIds = new Set<string>();
  const roomCodes = new Set<string>();

  for (const r of createdRooms) {
    assert(!roomIds.has(r.roomId), `Duplicate RoomId detected: ${r.roomId}`);
    assert(!roomCodes.has(r.roomCode), `Duplicate RoomCode detected: ${r.roomCode}`);
    roomIds.add(r.roomId);
    roomCodes.add(r.roomCode);
  }
  console.log(`  ✓ Created ${roomIds.size}/${roomCount} unique rooms (Zero Duplicate IDs)`);

  // Step 3: Concurrently join 3 guests per room
  const joinTasks = createdRooms.map(async (r) => {
    const g1 = await service.joinRoom(r.roomCode, `Guest1_${r.roomIndex}`);
    const g2 = await service.joinRoom(r.roomCode, `Guest2_${r.roomIndex}`);
    const g3 = await service.joinRoom(r.roomCode, `Guest3_${r.roomIndex}`);
    return { roomId: r.roomId, guests: [g1.playerId, g2.playerId, g3.playerId] };
  });

  const joined = await Promise.all(joinTasks);

  // Step 4: Validate Cross-Room Isolation
  for (let i = 0; i < createdRooms.length; i++) {
    const r = createdRooms[i];
    const roomState = await service.getRoom(r.roomId);
    assert(!!roomState, `Room ${r.roomId} must exist`);
    assert(roomState?.hostId === r.hostId, `Room ${r.roomId} host intact`);
    assert(Object.keys(roomState?.players || {}).length === 4, `Room ${r.roomId} must have exactly 4 players`);

    // Verify answers submitted in room A never leak to room B
    await service.submitAnswer(r.roomId, r.hostId, `SecretData_Room_${r.roomIndex}`);
  }

  // Cross-verification
  for (let i = 0; i < createdRooms.length; i++) {
    const r = createdRooms[i];
    const roomState = await service.getRoom(r.roomId);
    assert(
      roomState?.answers[r.hostId] === `SecretData_Room_${r.roomIndex}`,
      `State mismatch in room ${r.roomId}`
    );
    assert(
      Object.keys(roomState?.answers || {}).length === 1,
      `Cross-room leakage detected in room ${r.roomId}`
    );
  }
  console.log(`  ✓ Verified 100% Cross-Room State Isolation across ${roomCount} active rooms`);

  // Step 5: Clean up
  const cleanupTasks = joined.map(async (j) => {
    const room = createdRooms.find(cr => cr.roomId === j.roomId);
    if (room) {
      await service.leaveRoom(j.roomId, room.hostId);
      for (const gId of j.guests) {
        await service.leaveRoom(j.roomId, gId);
      }
    }
  });
  await Promise.all(cleanupTasks);
  console.log(`  ✅ Cleaned up all ${roomCount} rooms successfully.\n`);
}

async function runAllRoomTests() {
  for (const count of [10, 25, 50, 100]) {
    await testConcurrentRooms(count);
  }
  console.log('🎉 ALL CONCURRENT ROOM ISOLATION TESTS PASSED (100% ISOLATION)! 🎉\n');
}

runAllRoomTests().catch((err) => {
  console.error('Concurrent Room Test Failed:', err);
  process.exit(1);
});
