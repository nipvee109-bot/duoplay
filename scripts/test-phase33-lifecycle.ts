import { LocalRoomService } from '../src/services/LocalRoomService';
import type { Room } from '../src/types';

console.log('================================================================');
console.log('🔄 DUOPLAY PHASE 33: ROOM LIFECYCLE & CLEANUP AUDIT 🔄');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const service = new LocalRoomService();

// 1. Create Room (LIFECYCLE: CREATE -> WAITING)
console.log('--- 1. CREATE -> WAITING ---');
const { room: createdRoom, playerId: hostId } = await service.createRoom('Host Alice', 'fast-math');
assert(createdRoom.status === 'waiting', 'New room must have status waiting');
assert(createdRoom.players[hostId] !== undefined, 'Host must be registered in players');
assert(createdRoom.players[hostId].isHost === true, 'Host player must have isHost = true');
console.log(`  ✅ Room ${createdRoom.roomId} created in WAITING state with code ${createdRoom.roomCode}`);

// 2. Join Room (LIFECYCLE: WAITING with 2 players)
console.log('\n--- 2. JOIN ROOM ---');
const { room: joinedRoom, playerId: guestId } = await service.joinRoom(createdRoom.roomCode, 'Guest Bob');
assert(Object.keys(joinedRoom.players).length === 2, 'Room must have 2 players');
assert(joinedRoom.players[guestId].isHost === false, 'Guest must have isHost = false');
console.log('  ✅ Guest successfully joined room');

// 3. Start Game (LIFECYCLE: WAITING -> PLAYING)
console.log('\n--- 3. START GAME ---');
await service.startGame(createdRoom.roomId, hostId);
const playingRoom = await service.getRoom(createdRoom.roomId);
assert(playingRoom?.status === 'playing', 'Room status must be playing');
assert(playingRoom?.gamePhase === 'starting', 'Game phase must be starting');
console.log('  ✅ Room successfully transitioned to PLAYING state');

// 4. Finish Game (LIFECYCLE: PLAYING -> FINISHED)
console.log('\n--- 4. FINISH GAME ---');
await service.finishGame(createdRoom.roomId, hostId);
const finishedRoom = await service.getRoom(createdRoom.roomId);
assert(finishedRoom?.status === 'finished', 'Room status must be finished');
console.log('  ✅ Room successfully transitioned to FINISHED state');

// 5. Host Leave with Remaining Guest -> Host Migration
console.log('\n--- 5. HOST LEAVE & HOST MIGRATION ---');
await service.leaveRoom(createdRoom.roomId, hostId);
const migratedRoom = await service.getRoom(createdRoom.roomId);
assert(migratedRoom !== null, 'Room must still exist while guest is present');
assert(migratedRoom?.hostId === guestId, 'Host ID must be migrated to remaining guest');
assert(migratedRoom?.players[guestId]?.isHost === true, 'Remaining guest must now be host');
console.log('  ✅ Host authority successfully migrated to remaining player');

// 6. Last Player Leave -> CLEANUP & DELETION
console.log('\n--- 6. LAST PLAYER LEAVE & ROOM CLEANUP ---');
await service.leaveRoom(createdRoom.roomId, guestId);
const cleanedRoom = await service.getRoom(createdRoom.roomId);
assert(cleanedRoom === null, 'Empty room must be completely deleted from storage');
console.log('  ✅ Empty room cleanly deleted from storage (0 Ghost Rooms)');

console.log('\n================================================================');
console.log('🎉 ALL ROOM LIFECYCLE & CLEANUP TESTS PASSED! 🎉');
console.log('================================================================\n');
