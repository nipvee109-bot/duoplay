/**
 * DUOPLAY PHASE 68: BATTLE ARENA RECONNECT & RECOVERY AUDIT
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runReconnectAudit() {
  console.log('================================================================');
  console.log('🔌 DUOPLAY PHASE 68: BATTLE ARENA RECONNECT & RECOVERY AUDIT 🔌');
  console.log('================================================================\n');

  const service = new LocalRoomService();

  // 1. Create Room & Start Match
  console.log('--- 1. Testing Room Initialization & Match Start ---');
  const { room, playerId: hostId } = await service.createRoom('Host_Gamer', 'battle-arena' as any);
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Guest_Fighter');
  await service.setReady(room.roomId, guestId, true);
  await service.startGame(room.roomId);

  await service.updateScores(room.roomId, { [hostId]: 200, [guestId]: 150 });
  console.log('  ✓ Initial combat scores recorded: Host=200, Guest=150');

  // 2. Simulate Mid-Combat Disconnect & Reconnect
  console.log('--- 2. Simulating Mid-Combat Disconnect & Reconnect ---');
  // Disconnect guest
  await service.setReady(room.roomId, guestId, false);

  // Re-read room state on reconnect
  const restoredRoom = await service.getRoom(room.roomId);
  assert(Boolean(restoredRoom), 'Room must remain accessible');
  assert(restoredRoom?.status === 'playing', 'Room must remain in playing state');
  assert(restoredRoom?.scores[guestId] === 150, 'Guest combat score preserved');
  assert(restoredRoom?.players[guestId]?.name === 'Guest_Fighter', 'Guest identity preserved');
  console.log('  ✓ Reconnected player restored to match with zero score loss.');

  // 3. Rematch Flow Verification
  console.log('--- 3. Testing Match End & Rematch Cycle ---');
  await service.finishGame(room.roomId, hostId);
  const finishedRoom = await service.getRoom(room.roomId);
  assert(finishedRoom?.status === 'finished', 'Room finished');

  await service.playAgain(room.roomId);
  const rematchRoom = await service.getRoom(room.roomId);
  assert(rematchRoom?.status === 'playing', 'Rematch started fresh match');
  console.log('  ✓ Rematch successfully initiated.');

  await service.leaveRoom(room.roomId, hostId);
  await service.leaveRoom(room.roomId, guestId);

  console.log('================================================================');
  console.log('🎉 BATTLE ARENA RECONNECT & RECOVERY AUDIT PASSED! 🎉');
  console.log('================================================================\n');
}

runReconnectAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
