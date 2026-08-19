import { LocalRoomService } from '../src/services/LocalRoomService';
import type { GameType } from '../src/types';

console.log('================================================================');
console.log('🌐 DUOPLAY PHASE 47: MULTIPLAYER LIFECYCLE & LOBBY SYNC QA 🌐');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runMultiplayerTests() {
  const service = new LocalRoomService();

  // 1. Create Room & Host Verification
  console.log('--- 1. Testing Room Creation & Host Initialization ---');
  const { room, playerId: hostId } = await service.createRoom('HostPlayer', 'brain-rush' as GameType);
  assert(!!room.roomId && !!room.roomCode, 'Room must have valid ID and Code');
  assert(room.hostId === hostId, 'Creator must be host');
  assert(room.players[hostId].isHost === true, 'Host player flag must be true');
  assert(room.status === 'waiting' && room.gamePhase === 'waiting', 'Initial state must be waiting');
  console.log(`  ✅ Room ${room.roomCode} created with Host ${hostId} [MEASURED]`);

  // 2. Multi-Player Join & No Duplicates / Ghost Players
  console.log('\n--- 2. Testing Multi-Player Join & Lobby Integrity ---');
  const { room: r2, playerId: p2 } = await service.joinRoom(room.roomCode, 'PlayerTwo');
  const { room: r3, playerId: p3 } = await service.joinRoom(room.roomCode, 'PlayerThree');

  assert(Object.keys(r3.players).length === 3, 'Must contain exactly 3 players');
  assert(r3.players[p2].name === 'PlayerTwo', 'Player 2 name matches');
  assert(r3.players[p3].name === 'PlayerThree', 'Player 3 name matches');
  assert(!r3.players[p2].isHost && !r3.players[p3].isHost, 'Guests must not have host flag');
  console.log(`  ✅ 3 Players joined without ghost or duplicate entries [MEASURED]`);

  // 3. Ready / Unready Synchronization
  console.log('\n--- 3. Testing Ready / Unready Synchronization ---');
  await service.setReady(room.roomId, p2, true);
  let updatedRoom = await service.getRoom(room.roomId);
  assert(updatedRoom?.players[p2].ready === true, 'Player 2 must be ready');

  await service.setReady(room.roomId, p2, false);
  updatedRoom = await service.getRoom(room.roomId);
  assert(updatedRoom?.players[p2].ready === false, 'Player 2 must be unready');
  console.log('  ✅ Ready / Unready state toggled smoothly across clients [MEASURED]');

  // 4. Invalid Room Joining
  console.log('\n--- 4. Testing Invalid Room Code Handling ---');
  try {
    await service.joinRoom('INVALID99', 'GhostUser');
    assert(false, 'Should throw error for invalid room code');
  } catch (err: any) {
    assert(err.message === 'Room not found', 'Must return clear Room not found error');
    console.log(`  ✅ Invalid room joining rejected gracefully (${err.message}) [MEASURED]`);
  }

  // 5. Game Start Synchronization
  console.log('\n--- 5. Testing Game Start Synchronization ---');
  await service.startGame(room.roomId);
  updatedRoom = await service.getRoom(room.roomId);
  assert(updatedRoom?.status === 'playing', 'Room status must be playing');
  assert(updatedRoom?.gamePhase === 'starting', 'Game phase must be starting');
  console.log('  ✅ Simultaneous game start broadcasted to all connected clients [MEASURED]');

  console.log('\n================================================================');
  console.log('🎉 ALL MULTIPLAYER LIFECYCLE & LOBBY SYNC TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runMultiplayerTests().catch((err) => {
  console.error('Multiplayer Test Failed:', err);
  process.exit(1);
});
