/**
 * DUOPLAY PHASE 68: BATTLE ARENA RESOURCE & LIFECYCLE CLEANUP AUDIT
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import { updatePlayerPhysics } from '../../src/games/arena/arenaPhysics';
import type { ArenaPlayer, ArenaPlayerInput } from '../../src/games/arena/arenaTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCleanupAudit() {
  console.log('================================================================');
  console.log('🧹 DUOPLAY PHASE 68: BATTLE ARENA RESOURCE CLEANUP AUDIT 🧹');
  console.log('================================================================\n');

  console.log('--- Executing 50 Consecutive Battle Arena Lifecycle Cycles ---');
  const service = new LocalRoomService();
  const map = ARENA_MAPS[0];

  const emptyInput: ArenaPlayerInput = {
    moveX: 1,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: false,
    blast: false,
    shield: false,
  };

  for (let cycle = 1; cycle <= 50; cycle++) {
    const { room, playerId: hostId } = await service.createRoom(`Host_${cycle}`, 'battle-arena' as any);
    const { playerId: guestId } = await service.joinRoom(room.roomCode, `Guest_${cycle}`);
    await service.setReady(room.roomId, guestId, true);
    await service.startGame(room.roomId);

    let player: ArenaPlayer = {
      playerId: hostId,
      name: `Host_${cycle}`,
      color: '#ef4444',
      x: 100,
      y: 100,
      vx: 0,
      vy: 0,
      rotation: 0,
      health: 100,
      maxHealth: 100,
      energy: 100,
      maxEnergy: 100,
      score: 0,
      kills: 0,
      deaths: 0,
      alive: true,
      shieldActive: false,
      lastAttackAt: 0,
      lastDashAt: 0,
      lastBlastAt: 0,
      lastShieldAt: 0,
    };

    // Simulate 10 frames of physics
    for (let f = 0; f < 10; f++) {
      const res = updatePlayerPhysics(player, emptyInput, map, 0.016, 1000 + f * 16);
      player = res.player;
    }

    await service.updateScores(room.roomId, { [hostId]: 100, [guestId]: 50 });
    await service.finishGame(room.roomId, hostId);

    // Teardown
    await service.leaveRoom(room.roomId, hostId);
    await service.leaveRoom(room.roomId, guestId);

    const emptyRoom = await service.getRoom(room.roomId);
    assert(emptyRoom === null, `Room ${room.roomId} must be completely deleted from storage`);

    if (cycle % 10 === 0) {
      console.log(`  ✓ [${cycle}/50] Battle Arena sessions created, simulated, and destroyed cleanly.`);
    }
  }

  console.log('\n================================================================');
  console.log('🎉 50/50 BATTLE ARENA SESSIONS CLEANED UP WITH ZERO LEAKS! 🎉');
  console.log('================================================================\n');
}

runCleanupAudit().catch((err) => {
  console.error(err);
  process.exit(1);
});
