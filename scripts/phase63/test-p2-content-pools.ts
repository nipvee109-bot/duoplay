/**
 * DUOPLAY PHASE 63: P2 CONTENT POOL & RANDOM ROUND SYSTEM VERIFICATION
 * 
 * Verifies:
 * - 100+ content item pool capacity for all priority games.
 * - 10 unique rounds per match with 0% in-match duplicate rate.
 * - Deterministic cross-client synchronization using seeded shuffle.
 * - Recent history avoidance across consecutive matches (Match 1 -> Match 2 -> Match 3).
 * - Graceful recycling upon pool exhaustion without crashes.
 */

import { contentPoolService, deterministicShuffle } from '../../src/services/contentPoolService';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runP2Suite() {
  console.log('================================================================');
  console.log('📚 DUOPLAY PHASE 63: P2 CONTENT POOL SYSTEM VERIFICATION 📚');
  console.log('================================================================\n');

  const priorityGameIds = [
    'brain-rush',
    'fastest-finger',
    'who-is-lying',
    'wrong-answer-wins',
    'riddle-master',
    'odd-one-out',
  ];

  // ─────────────────────────────────────────────────────────────
  // 1. Audit Content Pool Sizes (Must be >= 100)
  // ─────────────────────────────────────────────────────────────
  console.log('--- 1. Auditing Pool Capacities (Target: >= 100 items each) ---');
  for (const gameId of priorityGameIds) {
    const pool = contentPoolService.getPool(gameId);
    assert(pool.length >= 100, `Game ${gameId} pool size (${pool.length}) must be >= 100`);
    
    // Check ID uniqueness
    const ids = new Set(pool.map((q) => q.id));
    assert(ids.size === pool.length, `Game ${gameId} has duplicate IDs (${ids.size} unique vs ${pool.length} total)`);

    console.log(`  ✓ [${gameId}] Total Unique Content Items: ${pool.length} (>= 100)`);
  }
  console.log('  ✅ 100+ Pool capacity verified across all priority games.\n');

  // ─────────────────────────────────────────────────────────────
  // 2. Testing 10-Item Match Selection & Zero Duplicate Rate
  // ─────────────────────────────────────────────────────────────
  console.log('--- 2. Testing Match Selection (10 Items / Match, 0 Duplicates) ---');
  for (const gameId of priorityGameIds) {
    const matchConfig = {
      gameId,
      roomId: 'room_p2_test',
      matchId: 'match_1',
      roundCount: 10,
    };

    const matchItems = contentPoolService.createMatchContent(matchConfig);
    assert(matchItems.length === 10, `Match must select exactly 10 items, received ${matchItems.length}`);

    const uniqueIds = new Set(matchItems.map((q) => q.id));
    assert(uniqueIds.size === 10, `Match 1 for ${gameId} must have 0 duplicate items within match`);
  }
  console.log('  ✅ 10-Round match selection verified with 0% in-match repetition.\n');

  // ─────────────────────────────────────────────────────────────
  // 3. Testing Consecutive Matches (Recent History Memory)
  // ─────────────────────────────────────────────────────────────
  console.log('--- 3. Testing Recent History & Multi-Match Non-Repetition ---');
  const testGame = 'brain-rush';
  const roomId = 'room_replay_test_123';

  // Match 1
  const m1 = contentPoolService.createMatchContent({ gameId: testGame, roomId, matchId: 'm1', roundCount: 10 });
  const m1Ids = new Set(m1.map((q) => q.id));

  // Match 2
  const m2 = contentPoolService.createMatchContent({ gameId: testGame, roomId, matchId: 'm2', roundCount: 10 });
  const m2Ids = new Set(m2.map((q) => q.id));

  // Verify overlap between match 1 and match 2 is 0
  let overlapCount = 0;
  m2.forEach((q) => {
    if (m1Ids.has(q.id)) overlapCount++;
  });
  assert(overlapCount === 0, `Match 2 should avoid Match 1 items (Overlap: ${overlapCount})`);

  // Match 3
  const m3 = contentPoolService.createMatchContent({ gameId: testGame, roomId, matchId: 'm3', roundCount: 10 });
  let m3Overlap = 0;
  m3.forEach((q) => {
    if (m1Ids.has(q.id) || m2Ids.has(q.id)) m3Overlap++;
  });
  assert(m3Overlap === 0, `Match 3 should avoid Match 1 and Match 2 items (Overlap: ${m3Overlap})`);

  console.log('  ✓ Match 1 (10 items): Unique');
  console.log('  ✓ Match 2 (10 items): 100% disjoint from Match 1 (0 repeats)');
  console.log('  ✓ Match 3 (10 items): 30 consecutive unique rounds with 0 repeats!');
  console.log('  ✅ Recent History avoidance verified.\n');

  // ─────────────────────────────────────────────────────────────
  // 4. Testing Multiplayer Determinism Across Clients
  // ─────────────────────────────────────────────────────────────
  console.log('--- 4. Testing Deterministic Multiplayer Synchronization ---');
  const seed = 'deterministic_sync_seed_xyz';
  const pool = contentPoolService.getPool('riddle-master');

  const clientAShuffle = deterministicShuffle(pool, seed);
  const clientBShuffle = deterministicShuffle(pool, seed);

  assert(clientAShuffle.length === clientBShuffle.length, 'Shuffled lengths must match');
  for (let i = 0; i < clientAShuffle.length; i++) {
    assert(clientAShuffle[i].id === clientBShuffle[i].id, `Client A and B item at index ${i} must be identical`);
  }
  console.log('  ✅ Deterministic multiplayer shuffle verified (100% client consistency).\n');

  // ─────────────────────────────────────────────────────────────
  // 5. Pool Exhaustion & Graceful Cycle Reset
  // ─────────────────────────────────────────────────────────────
  console.log('--- 5. Testing Pool Exhaustion & Graceful Cycling ---');
  const exhaustedRoomId = 'room_exhaustion_test';
  for (let matchNum = 1; matchNum <= 15; matchNum++) {
    const match = contentPoolService.createMatchContent({
      gameId: 'odd-one-out',
      roomId: exhaustedRoomId,
      matchId: `match_${matchNum}`,
      roundCount: 10,
    });
    assert(match.length === 10, `Exhaustion cycle match ${matchNum} must return 10 items`);
  }
  console.log('  ✅ 15 consecutive matches (150 rounds) cleanly recycled without errors.\n');

  console.log('================================================================');
  console.log('🎉 ALL P2 CONTENT POOL SYSTEM TESTS PASSED! 🎉');
  console.log('================================================================');
}

runP2Suite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
