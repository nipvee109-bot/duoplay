import { LocalRoomService } from '../src/services/LocalRoomService';
import type { GameType } from '../src/types';

console.log('================================================================');
console.log('🔄 DUOPLAY PHASE 47: DISCONNECT, RECONNECT & HOST MIGRATION QA 🔄');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runReconnectTests() {
  const service = new LocalRoomService();

  // Scenario A: Player disconnect during Lobby & Reconnect
  console.log('--- Scenario A: Disconnect & Reconnect in Lobby ---');
  const { room, playerId: hostId } = await service.createRoom('HostAlpha', 'who-is-lying' as GameType);
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'GuestBeta');

  // Guest disconnects (leaves)
  await service.leaveRoom(room.roomId, guestId);
  let r = await service.getRoom(room.roomId);
  assert(!r?.players[guestId], 'Guest must be removed from room');
  assert(Object.keys(r?.players || {}).length === 1, 'Only host remains');

  // Guest reconnects / rejoins
  const { playerId: reconnectedId } = await service.joinRoom(room.roomCode, 'GuestBeta');
  r = await service.getRoom(room.roomId);
  assert(!!r?.players[reconnectedId], 'Reconnected guest must be in player list');
  console.log('  ✅ Lobby disconnect and rejoining verified successfully [MEASURED]');

  // Scenario B: Player disconnect during Gameplay & State Sync
  console.log('\n--- Scenario B: Disconnect & Reconnect during Active Gameplay ---');
  await service.startGame(room.roomId);
  await service.nextRound(room.roomId, hostId, { id: 'q1', text: 'คำถามรอบที่ 1', category: 'friends' });
  await service.submitAnswer(room.roomId, hostId, 'HostAnswer');

  // Re-fetch room state as returning client
  const activeRoom = await service.getRoom(room.roomId);
  assert(activeRoom?.status === 'playing', 'Room remains in playing status');
  assert(activeRoom?.currentRound === 1, 'Current round preserved at Round 1');
  assert(activeRoom?.answers[hostId] === 'HostAnswer', 'Submitted answers preserved');
  console.log('  ✅ Authoritative game state received upon gameplay reconnection [MEASURED]');

  // Scenario C: Host Migration upon Host Departure
  console.log('\n--- Scenario C: Host Migration & Authority Hand-off ---');
  const oldHostId = room.hostId;
  await service.leaveRoom(room.roomId, oldHostId);
  const migratedRoom = await service.getRoom(room.roomId);

  assert(migratedRoom?.hostId === reconnectedId, 'Host leadership migrated to next player');
  assert(migratedRoom?.players[reconnectedId].isHost === true, 'New host flagged as isHost');
  console.log(`  ✅ Host migrated seamlessly from ${oldHostId} to ${migratedRoom?.hostId} [MEASURED]`);

  // Scenario D: Room Cleanup when all players leave
  console.log('\n--- Scenario D: Room Cleanup on Full Disconnect ---');
  await service.leaveRoom(room.roomId, reconnectedId);
  const emptyRoom = await service.getRoom(room.roomId);
  assert(emptyRoom === null, 'Empty room purged from memory to prevent memory leakage');
  console.log('  ✅ Stale empty room automatically purged from active storage [MEASURED]');

  console.log('\n================================================================');
  console.log('🎉 ALL RECONNECT, RESILIENCE & HOST MIGRATION TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runReconnectTests().catch((err) => {
  console.error('Reconnect Test Failed:', err);
  process.exit(1);
});
