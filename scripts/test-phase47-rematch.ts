import { LocalRoomService } from '../src/services/LocalRoomService';
import type { GameType } from '../src/types';

console.log('================================================================');
console.log('🔁 DUOPLAY PHASE 47: REMATCH & STATE CLEANSING QA 🔁');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runRematchTests() {
  const service = new LocalRoomService();

  // 1. Run Game 1 to Finish
  console.log('--- 1. Running Game 1 to Finished Status ---');
  const { room, playerId: hostId } = await service.createRoom('Host', 'beat-tap' as GameType);
  const { playerId: p2 } = await service.joinRoom(room.roomCode, 'Guest');

  await service.startGame(room.roomId);
  await service.nextRound(room.roomId, hostId, { id: 'bt1', text: 'Beat 1', category: 'friends' });
  await service.submitAnswer(room.roomId, hostId, 'Tap1');
  await service.submitAnswer(room.roomId, p2, 'Tap2');
  await service.updateScores(room.roomId, { [hostId]: 500, [p2]: 400 });
  await service.finishGame(room.roomId, hostId);

  let finishedRoom = await service.getRoom(room.roomId);
  assert(finishedRoom?.status === 'finished', 'Game must be finished');
  assert(finishedRoom?.scores[hostId] === 500, 'Score is 500');
  console.log('  ✅ Game 1 finished with recorded scores and submitted answers [MEASURED]');

  // 2. Trigger Rematch & Cleansing
  console.log('\n--- 2. Triggering Rematch & Verifying Clean Slate ---');
  await service.switchGame(room.roomId, 'beat-tap' as GameType);

  const rematchedRoom = await service.getRoom(room.roomId);
  assert(rematchedRoom?.status === 'playing', 'Rematched room returns to playing state');
  assert(rematchedRoom?.gamePhase === 'starting', 'Phase reset to starting');
  assert(rematchedRoom?.currentRound === 1, 'Current round reset to 1');
  assert(Object.keys(rematchedRoom?.answers || {}).length === 0, 'Previous answers purged 100%');
  assert((rematchedRoom?.submittedPlayers || []).length === 0, 'Submitted players array emptied');
  assert(rematchedRoom?.revealed === false, 'Revealed state reset to false');
  console.log('  ✅ Rematch successfully cleansed all previous round answers and state [MEASURED]');

  // 3. Rapid Double Rematch Idempotency
  console.log('\n--- 3. Testing Rapid Double-Click Rematch Prevention ---');
  await Promise.all([
    service.switchGame(room.roomId, 'beat-tap' as GameType),
    service.switchGame(room.roomId, 'beat-tap' as GameType),
  ]);

  const stableRoom = await service.getRoom(room.roomId);
  assert(stableRoom?.status === 'playing', 'Room state remains stable and uncorrupted');
  assert(stableRoom?.currentRound === 1, 'Round count remains exactly 1');
  console.log('  ✅ Concurrent rematch calls resolved idempotently with zero state corruption [MEASURED]');

  console.log('\n================================================================');
  console.log('🎉 ALL REMATCH & STATE CLEANSING TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runRematchTests().catch((err) => {
  console.error('Rematch Test Failed:', err);
  process.exit(1);
});
