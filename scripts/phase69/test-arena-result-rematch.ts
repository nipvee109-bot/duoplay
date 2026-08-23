/**
 * DUOPLAY PHASE 69: BATTLE ARENA RESULT STATS & REMATCH AUDIT
 */

import { calculateArenaRankings } from '../../src/games/arena/arenaPhysics';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import type { ArenaPlayer } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    process.exit(1);
  }
}

async function runResultRematchAudit() {
  console.log('================================================================');
  console.log('🏆 DUOPLAY PHASE 69: RESULT STATS & REMATCH AUDIT 🏆');
  console.log('================================================================\n');

  const p1: ArenaPlayer = {
    playerId: 'p1',
    name: 'Champion',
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
    score: 650,
    kills: 5,
    deaths: 1,
    combo: 0,
    bestCombo: 4,
    lastHitAt: 0,
    streak: 3,
    maxStreak: 3,
    bounty: 75,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  const p2: ArenaPlayer = {
    playerId: 'p2',
    name: 'RunnerUp',
    color: '#3b82f6',
    x: 200,
    y: 200,
    vx: 0,
    vy: 0,
    rotation: 0,
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 420,
    kills: 3,
    deaths: 2,
    combo: 0,
    bestCombo: 2,
    lastHitAt: 0,
    streak: 0,
    maxStreak: 2,
    bounty: 0,
    alive: true,
    shieldActive: false,
    lastAttackAt: 0,
    lastDashAt: 0,
    lastBlastAt: 0,
    lastShieldAt: 0,
  };

  console.log('--- 1. Testing Ranking & Detailed Performance Stats ---');
  const rankings = calculateArenaRankings([p2, p1]);
  assert(rankings[0].playerId === 'p1', 'Champion must be rank 1');
  assert(rankings[0].bestCombo === 4, 'Champion best combo must be 4');
  assert(rankings[0].kills === 5, 'Champion kills must be 5');
  console.log(`  ✓ 1st Place: ${rankings[0].name} (Score: ${rankings[0].score}, Kills: ${rankings[0].kills}, Deaths: ${rankings[0].deaths}, Best Combo: x${rankings[0].bestCombo})`);

  console.log('--- 2. Testing Store Rematch / Play Again Lifecycle ---');
  const service = new LocalRoomService();
  const { room, playerId: hostId } = await service.createRoom('Champion', 'battle-arena' as any);
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'RunnerUp');
  await service.setReady(room.roomId, guestId, true);
  await service.startGame(room.roomId);

  await service.updateScores(room.roomId, { [hostId]: 650, [guestId]: 420 });
  await service.finishGame(room.roomId, hostId);

  const finishedRoom = await service.getRoom(room.roomId);
  assert(finishedRoom?.status === 'finished', 'Room status must be finished');

  await service.playAgain(room.roomId);
  const resetRoom = await service.getRoom(room.roomId);
  assert(resetRoom?.status === 'playing', 'Room status after playAgain must be playing');

  await service.leaveRoom(room.roomId, hostId);
  await service.leaveRoom(room.roomId, guestId);

  console.log('  ✓ Rematch lifecycle restarted match cleanly: OK');

  console.log('\n================================================================');
  console.log('🎉 BATTLE ARENA RESULT STATS & REMATCH AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runResultRematchAudit().catch((err) => {
  console.error('Fatal Result Rematch Error:', err);
  process.exit(1);
});
