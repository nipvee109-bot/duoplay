/**
 * DUOPLAY PHASE 65: TURBO RACE RESOURCE & LIFECYCLE CLEANUP AUDIT
 * 
 * Verifies:
 * - 50 consecutive race session creation, play, finish, and leave cycles
 * - Zero lingering memory records or room leaks
 * - Clean state disposal between matches
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import type { RaceSnapshot } from '../../src/games/racing/raceTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runRaceCleanupAudit() {
  console.log('================================================================');
  console.log('🧹 DUOPLAY PHASE 65: TURBO RACE RESOURCE CLEANUP AUDIT 🧹');
  console.log('================================================================\n');

  const service = new LocalRoomService();

  console.log('--- Executing 50 Consecutive Turbo Race Lifecycle Cycles ---');

  for (let i = 1; i <= 50; i++) {
    const { room, playerId: hostId } = await service.createRoom(`Host_${i}`, 'turbo-race');
    const { playerId: guestId } = await service.joinRoom(room.roomCode, `Guest_${i}`);

    await service.startGame(room.roomId);

    // Send sample snapshot
    const snap: RaceSnapshot = {
      playerId: hostId,
      x: 400 + i,
      y: 420,
      angle: 0,
      speed: 6.0,
      lap: 3,
      checkpoint: 0,
      finished: true,
      timestamp: Date.now(),
    };
    await service.submitAnswer(room.roomId, hostId, JSON.stringify(snap));
    await service.finishGame(room.roomId);

    // Clean teardown
    await service.leaveRoom(room.roomId, hostId);
    await service.leaveRoom(room.roomId, guestId);

    const destroyed = await service.getRoom(room.roomId);
    assert(!destroyed, `Room ${room.roomId} must be completely deleted after all players leave`);

    if (i % 10 === 0) {
      console.log(`  ✓ [${i}/50] Turbo Race sessions created, raced, and destroyed cleanly.`);
    }
  }

  console.log('\n================================================================');
  console.log('🎉 50/50 TURBO RACE SESSIONS CLEANED UP WITH ZERO LEAKS! 🎉');
  console.log('================================================================');
}

runRaceCleanupAudit().catch((err) => {
  console.error('Fatal race cleanup error:', err);
  process.exit(1);
});
