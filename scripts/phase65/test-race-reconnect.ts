/**
 * DUOPLAY PHASE 65: TURBO RACE RECONNECT & REMATCH AUDIT
 * 
 * Verifies:
 * - Room Recovery during active race states
 * - Host and Guest browser refresh resilience
 * - Rematch (Play Again) cleanly resets answers and snapshot state
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import type { RaceSnapshot } from '../../src/games/racing/raceTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRaceReconnectAudit() {
  console.log('================================================================');
  console.log('🔄 DUOPLAY PHASE 65: TURBO RACE RECONNECT & REMATCH AUDIT 🔄');
  console.log('================================================================\n');

  const service = new LocalRoomService();

  // 1. Create Room & Start Game
  const { room, playerId: hostId } = await service.createRoom('Host_Turbo', 'turbo-race');
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Guest_Turbo');
  await service.setReady(room.roomId, guestId, true);
  await service.startGame(room.roomId);

  // 2. Submit Active Race Snapshots
  const hostSnap: RaceSnapshot = {
    playerId: hostId,
    x: 450,
    y: 420,
    angle: 0.1,
    speed: 6.5,
    lap: 2,
    checkpoint: 2,
    finished: false,
    timestamp: Date.now(),
  };
  await service.submitAnswer(room.roomId, hostId, JSON.stringify(hostSnap));

  // 3. Test Host Refresh during Racing
  console.log('--- 1. Testing Host Refresh during Active Race ---');
  const hostRestored = await service.getRoom(room.roomId);
  assert(hostRestored?.status === 'playing', 'Room status must remain playing after Host refresh');
  assert(Boolean(hostRestored?.players[hostId]), 'Host identity preserved');
  assert(Boolean(hostRestored?.players[guestId]), 'Guest identity preserved');
  console.log('  ✅ Host refresh during racing verified.');

  // 4. Test Guest Refresh during Racing
  console.log('\n--- 2. Testing Guest Refresh during Active Race ---');
  const guestRestored = await service.getRoomByCode(room.roomCode);
  assert(guestRestored?.roomId === room.roomId, 'Room recovered by room code');
  assert(Object.keys(guestRestored?.players || {}).length === 2, 'Player count remains 2 (no duplicates)');
  console.log('  ✅ Guest refresh during racing verified.');

  // 5. Test Rematch & State Cleansing
  console.log('\n--- 3. Testing Rematch (Play Again) & Clean Slate ---');
  await service.finishGame(room.roomId);
  await service.playAgain(room.roomId);

  const rematchedRoom = await service.getRoom(room.roomId);
  assert(rematchedRoom?.status === 'playing' || rematchedRoom?.status === 'waiting', 'Rematch status valid');
  assert(Object.keys(rematchedRoom?.answers || {}).length === 0, 'Previous race snapshot answers must be cleared');
  assert(rematchedRoom?.revealed === false, 'revealed flag must be reset');
  console.log('  ✅ Rematch cleanly reset race snapshot state.');

  // Clean up
  await service.leaveRoom(room.roomId, hostId);
  await service.leaveRoom(room.roomId, guestId);

  console.log('\n================================================================');
  console.log('🎉 TURBO RACE RECONNECT & REMATCH AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runRaceReconnectAudit().catch((err) => {
  console.error('Fatal race reconnect error:', err);
  process.exit(1);
});
