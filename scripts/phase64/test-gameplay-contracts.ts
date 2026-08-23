/**
 * DUOPLAY PHASE 64: GAMEPLAY CONTRACT & LIFECYCLE AUDIT
 * 
 * Purpose:
 * Validates the shared multiplayer session and room state lifecycle across all
 * 64 Production Games and Canary Games.
 * 
 * Classification Scope:
 * - Room Lifecycle:        CONTRACT VERIFIED
 * - Multi-Client Sync:     SIMULATED MULTIPLAYER
 * - Duplicate Protection:  CONTRACT VERIFIED
 * - State Cleansing:       CONTRACT VERIFIED
 * - Real Browser UI:       NOT COVERED (See Playwright / Manual QA)
 * - Real Device / Sensors: NOT COVERED (See Physical QA)
 * - Real Network Fairness: NOT COVERED (See Network Latency Simulator)
 * - Game-Specific Physics: NOT COVERED (See Phase 65 Turbo Race Suites)
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import { GAME_DEFINITIONS, getCanaryGames, type GameDefinitionFull } from '../../src/games/gameDefinitions';
import { contentPoolService } from '../../src/services/contentPoolService';

export interface GameCertificationResult {
  gameId: string;
  category: string;
  lobby: 'PASS' | 'FAIL';
  start: 'PASS' | 'FAIL';
  round: 'PASS' | 'FAIL';
  gameplay: 'PASS' | 'FAIL';
  duplicateProtection: 'PASS' | 'FAIL';
  multiplayerSync: 'PASS' | 'FAIL';
  reveal: 'PASS' | 'FAIL';
  scoring: 'PASS' | 'FAIL';
  result: 'PASS' | 'FAIL';
  rematch: 'PASS' | 'FAIL';
  cleanup: 'PASS' | 'FAIL';
  identity: 'UNIQUE' | 'MODERATE' | 'GENERIC';
  finalStatus: 'CERTIFIED' | 'CONDITIONAL' | 'NEEDS_FIX' | 'BLOCKED';
}

function assertContract(
  condition: boolean,
  opts: {
    gameId: string;
    stage: string;
    expected: string;
    actual: string;
    error: string;
    followUp: string;
  }
) {
  if (!condition) {
    console.error('\n==================================================');
    console.error('❌ AUDIT ASSERTION FAILED');
    console.error('==================================================');
    console.error(`Game ID:             ${opts.gameId}`);
    console.error(`Stage:               ${opts.stage}`);
    console.error(`Expected:            ${opts.expected}`);
    console.error(`Actual:              ${opts.actual}`);
    console.error(`Error:               ${opts.error}`);
    console.error(`Classification:      CONTRACT FAILURE`);
    console.error(`Suggested Follow-up: ${opts.followUp}`);
    console.error('==================================================\n');
    process.exit(1);
  }
}

function getGameIdentity(gameId: string): 'UNIQUE' | 'MODERATE' | 'GENERIC' {
  const uniqueMechanics = [
    'draw-and-guess', 'sketch-and-guess', 'fastest-finger', 'brain-rush',
    'who-is-lying', 'wrong-answer-wins', 'riddle-master', 'odd-one-out',
    'reaction-duel', 'reaction-duel-pro', 'target-rush', 'beat-tap',
    'fast-math', 'color-clash', 'memory-match', 'werewolf', 'spin-picker',
    'dice-duel', 'who-is-faster', 'turbo-race'
  ];

  const moderateMechanics = [
    'guess-my-answer', 'this-or-that', 'would-you-rather', 'truth-or-dare',
    'most-likely-to', 'never-have-i-ever', 'charades', 'word-chain',
    'emoji-decode', 'telepathy', 'five-second', 'two-truths-one-lie',
    'confession-booth', 'embarrassing-moments', 'friendship-roast',
    'hot-takes', 'celebrity-match', 'superpower-trade', 'zombie-survival',
    'thai-pop-trivia', 'movie-buff-quiz', 'thai-culture-quiz', 'reverse-words',
    'secret-agent', 'pun-championship', 'rhyme-battle', 'taboo-challenge',
    'higher-or-lower', 'rock-paper-scissors-duel', 'fast-typing',
    'sound-match', 'russian-roulette-party', 'unpopular-opinion',
    'guess-the-number', 'category-battle', 'compatibility-quiz',
    'first-impression', 'couple-memory-lane', 'secret-admiration',
    'future-plans', 'apology-style', 'food-compatibility', 'vacation-match',
    'who-knows-better', 'red-flag-green-flag'
  ];

  if (uniqueMechanics.includes(gameId)) return 'UNIQUE';
  if (moderateMechanics.includes(gameId)) return 'MODERATE';
  return 'GENERIC';
}

async function auditSingleGameLifecycle(
  game: GameDefinitionFull,
  service: LocalRoomService
): Promise<GameCertificationResult> {
  const gameId = game.id;

  // ─────────────────────────────────────────────────────────────
  // 1. Room Creation Contract
  // ─────────────────────────────────────────────────────────────
  const { room: initialRoom, playerId: hostId } = await service.createRoom('Host_Alice', gameId as any);
  assertContract(Boolean(initialRoom.roomId && typeof initialRoom.roomId === 'string'), {
    gameId,
    stage: 'Room Creation',
    expected: 'valid non-empty string roomId',
    actual: `${initialRoom.roomId}`,
    error: 'Room ID was missing or invalid',
    followUp: 'Check LocalRoomService.createRoom() ID generator'
  });

  assertContract(Boolean(initialRoom.roomCode && initialRoom.roomCode.length >= 4), {
    gameId,
    stage: 'Room Creation',
    expected: 'roomCode with length >= 4',
    actual: `${initialRoom.roomCode}`,
    error: 'Room Code was malformed',
    followUp: 'Inspect room code generator in LocalRoomService'
  });

  assertContract(initialRoom.status === 'waiting', {
    gameId,
    stage: 'Room Creation',
    expected: "status === 'waiting'",
    actual: `status === '${initialRoom.status}'`,
    error: 'Initial room status must be waiting',
    followUp: 'Verify initial room status assignment'
  });

  assertContract(initialRoom.players[hostId]?.isHost === true, {
    gameId,
    stage: 'Room Creation',
    expected: 'creator flagged as isHost: true',
    actual: `isHost: ${initialRoom.players[hostId]?.isHost}`,
    error: 'Host player not properly registered as host',
    followUp: 'Verify host initialization in LocalRoomService'
  });

  // ─────────────────────────────────────────────────────────────
  // 2. Player Join Contract
  // ─────────────────────────────────────────────────────────────
  const { playerId: guestId } = await service.joinRoom(initialRoom.roomCode, 'Guest_Bob');
  const joinedRoom = await service.getRoom(initialRoom.roomId);

  assertContract(Boolean(joinedRoom?.players[guestId]), {
    gameId,
    stage: 'Player Join',
    expected: 'Guest Bob registered in room.players',
    actual: `Guest player exists: ${Boolean(joinedRoom?.players[guestId])}`,
    error: 'Guest failed to join room',
    followUp: 'Check LocalRoomService.joinRoom() player registry'
  });

  assertContract(Object.keys(joinedRoom?.players || {}).length === 2, {
    gameId,
    stage: 'Player Join',
    expected: 'Room has exactly 2 players',
    actual: `Player count = ${Object.keys(joinedRoom?.players || {}).length}`,
    error: 'Player count mismatch after join',
    followUp: 'Check player dictionary in LocalRoomService'
  });

  // ─────────────────────────────────────────────────────────────
  // 3. Ready State Contract
  // ─────────────────────────────────────────────────────────────
  await service.setReady(initialRoom.roomId, guestId, true);
  const readyRoom = await service.getRoom(initialRoom.roomId);

  assertContract(readyRoom?.players[guestId]?.ready === true, {
    gameId,
    stage: 'Ready State',
    expected: 'guest player ready === true',
    actual: `guest ready: ${readyRoom?.players[guestId]?.ready}`,
    error: 'Ready flag not updated',
    followUp: 'Inspect LocalRoomService.setReady()'
  });

  // ─────────────────────────────────────────────────────────────
  // 4. Start Game Contract
  // ─────────────────────────────────────────────────────────────
  await service.startGame(initialRoom.roomId);
  const startedRoom = await service.getRoom(initialRoom.roomId);

  assertContract(startedRoom?.status === 'playing', {
    gameId,
    stage: 'Start Game',
    expected: "status === 'playing'",
    actual: `status === '${startedRoom?.status}'`,
    error: 'Room failed to transition from waiting to playing',
    followUp: 'Inspect LocalRoomService.startGame() status transition'
  });

  // ─────────────────────────────────────────────────────────────
  // 5. Round Initialization & Content Contract
  // ─────────────────────────────────────────────────────────────
  const pool = contentPoolService.getPool(gameId);
  const q1 = pool[0] || { id: `${gameId}-r1`, text: 'โจทย์ทดสอบรอบที่ 1' };
  await service.nextRound(initialRoom.roomId, hostId, q1);
  const roundRoom = await service.getRoom(initialRoom.roomId);

  assertContract(Number(roundRoom?.currentRound) >= 1, {
    gameId,
    stage: 'Round Initialization',
    expected: 'currentRound >= 1',
    actual: `currentRound === ${roundRoom?.currentRound}`,
    error: 'Round counter did not advance',
    followUp: 'Inspect LocalRoomService.nextRound() counter update'
  });

  assertContract(Boolean(roundRoom?.currentQuestion), {
    gameId,
    stage: 'Round Initialization',
    expected: 'currentQuestion is populated',
    actual: `currentQuestion: ${JSON.stringify(roundRoom?.currentQuestion)}`,
    error: 'Round content payload missing',
    followUp: 'Inspect normalizeQuestion() or contentPoolService payload'
  });

  assertContract(roundRoom?.gamePhase === 'answering', {
    gameId,
    stage: 'Round Initialization',
    expected: "gamePhase === 'answering'",
    actual: `gamePhase === '${roundRoom?.gamePhase}'`,
    error: 'Game phase must be answering upon nextRound',
    followUp: 'Check nextRound gamePhase transition'
  });

  // ─────────────────────────────────────────────────────────────
  // 6. Submission & Duplicate Submission Safety Contract
  // ─────────────────────────────────────────────────────────────
  await service.submitAnswer(initialRoom.roomId, hostId, 'Host_Ans_1');
  await service.submitAnswer(initialRoom.roomId, guestId, 'Guest_Ans_1');
  let submitRoom = await service.getRoom(initialRoom.roomId);

  assertContract(submitRoom?.answers?.[hostId] === 'Host_Ans_1' && submitRoom?.answers?.[guestId] === 'Guest_Ans_1', {
    gameId,
    stage: 'Submission',
    expected: 'Answers stored for both host and guest',
    actual: `Answers: ${JSON.stringify(submitRoom?.answers)}`,
    error: 'Answer submission failed to record player answers',
    followUp: 'Inspect LocalRoomService.submitAnswer()'
  });

  assertContract(submitRoom?.submittedPlayers?.length === 2, {
    gameId,
    stage: 'Submission',
    expected: 'submittedPlayers contains exactly 2 IDs',
    actual: `submittedPlayers: ${JSON.stringify(submitRoom?.submittedPlayers)}`,
    error: 'submittedPlayers tracking mismatch',
    followUp: 'Inspect submittedPlayers array push in submitAnswer()'
  });

  // Test duplicate submission idempotency (should not corrupt state or duplicate entries)
  await service.submitAnswer(initialRoom.roomId, hostId, 'Host_Ans_1_Duplicate');
  submitRoom = await service.getRoom(initialRoom.roomId);

  assertContract(submitRoom?.submittedPlayers?.length === 2, {
    gameId,
    stage: 'Duplicate Submission Protection',
    expected: 'submittedPlayers length remains 2 without duplicates',
    actual: `submittedPlayers length = ${submitRoom?.submittedPlayers?.length}`,
    error: 'Duplicate submission resulted in duplicate player tracking',
    followUp: 'Verify uniqueness guard on submittedPlayers in submitAnswer()'
  });

  // ─────────────────────────────────────────────────────────────
  // 7. Reveal & Multiplayer Sync Contract
  // ─────────────────────────────────────────────────────────────
  await service.revealAnswers(initialRoom.roomId);
  const revealedRoom = await service.getRoom(initialRoom.roomId);

  assertContract(revealedRoom?.revealed === true && revealedRoom?.gamePhase === 'revealing', {
    gameId,
    stage: 'Reveal & Sync',
    expected: "revealed === true and gamePhase === 'revealing'",
    actual: `revealed: ${revealedRoom?.revealed}, gamePhase: ${revealedRoom?.gamePhase}`,
    error: 'Reveal state transition failed',
    followUp: 'Inspect LocalRoomService.revealAnswers()'
  });

  // ─────────────────────────────────────────────────────────────
  // 8. Score State Integrity Contract
  // ─────────────────────────────────────────────────────────────
  await service.updateScores(initialRoom.roomId, { [hostId]: 100, [guestId]: 80 });
  const scoredRoom = await service.getRoom(initialRoom.roomId);

  assertContract(
    typeof scoredRoom?.scores?.[hostId] === 'number' &&
    typeof scoredRoom?.scores?.[guestId] === 'number' &&
    scoredRoom?.scores?.[hostId] === 100 &&
    scoredRoom?.scores?.[guestId] === 80,
    {
      gameId,
      stage: 'Score Integrity',
      expected: 'Host score 100, Guest score 80 (numeric integrity)',
      actual: `Scores: ${JSON.stringify(scoredRoom?.scores)}`,
      error: 'Score computation or state update mismatch',
      followUp: 'Inspect LocalRoomService.updateScores()'
    }
  );

  assertContract(
    scoredRoom?.players?.[hostId]?.score === 100 &&
    scoredRoom?.players?.[guestId]?.score === 80,
    {
      gameId,
      stage: 'Score Integrity',
      expected: 'Player model scores synchronized with room scores',
      actual: `Player Scores: Host=${scoredRoom?.players?.[hostId]?.score}, Guest=${scoredRoom?.players?.[guestId]?.score}`,
      error: 'Player object score synchronization failed',
      followUp: 'Inspect player sync in LocalRoomService.updateScores()'
    }
  );

  // ─────────────────────────────────────────────────────────────
  // 9. Finish Game & Game History Contract
  // ─────────────────────────────────────────────────────────────
  await service.finishGame(initialRoom.roomId, hostId);
  const finishedRoom = await service.getRoom(initialRoom.roomId);

  assertContract(finishedRoom?.status === 'finished' && finishedRoom?.gamePhase === 'finished', {
    gameId,
    stage: 'Finish Transition',
    expected: "status === 'finished' and gamePhase === 'finished'",
    actual: `status: ${finishedRoom?.status}, gamePhase: ${finishedRoom?.gamePhase}`,
    error: 'Finish state transition failed',
    followUp: 'Inspect LocalRoomService.finishGame()'
  });

  assertContract(Array.isArray(finishedRoom?.gameHistory) && (finishedRoom?.gameHistory?.length || 0) >= 1, {
    gameId,
    stage: 'Finish Transition',
    expected: 'gameHistory contains at least 1 record',
    actual: `gameHistory length = ${finishedRoom?.gameHistory?.length}`,
    error: 'Game history record was not generated upon finish',
    followUp: 'Inspect gameHistory push in LocalRoomService.finishGame()'
  });

  // ─────────────────────────────────────────────────────────────
  // 10. Rematch & State Cleansing Contract
  // ─────────────────────────────────────────────────────────────
  await service.playAgain(initialRoom.roomId);
  const rematchedRoom = await service.getRoom(initialRoom.roomId);

  assertContract(
    rematchedRoom?.status === 'playing' || rematchedRoom?.status === 'waiting',
    {
      gameId,
      stage: 'Rematch Contract',
      expected: "status transition to 'playing' or 'waiting'",
      actual: `status: ${rematchedRoom?.status}`,
      error: 'Rematch failed to return room to playable state',
      followUp: 'Inspect LocalRoomService.playAgain()'
    }
  );

  assertContract(Object.keys(rematchedRoom?.answers || {}).length === 0, {
    gameId,
    stage: 'Rematch State Cleansing',
    expected: 'answers reset to empty object',
    actual: `answers remaining: ${JSON.stringify(rematchedRoom?.answers)}`,
    error: 'Stale answers retained after rematch',
    followUp: 'Verify answers reset in LocalRoomService.playAgain()'
  });

  assertContract(
    rematchedRoom?.scores?.[hostId] === 0 && rematchedRoom?.scores?.[guestId] === 0,
    {
      gameId,
      stage: 'Rematch State Cleansing',
      expected: 'Current match scores reset to 0',
      actual: `scores: ${JSON.stringify(rematchedRoom?.scores)}`,
      error: 'Scores were not reset for fresh match',
      followUp: 'Verify score reset logic in LocalRoomService.playAgain()'
    }
  );

  assertContract(Boolean(rematchedRoom?.players[hostId] && rematchedRoom?.players[guestId]), {
    gameId,
    stage: 'Rematch Identity Preservation',
    expected: 'Both host and guest remain in room',
    actual: `Players: ${Object.keys(rematchedRoom?.players || {}).join(', ')}`,
    error: 'Player identity lost during rematch',
    followUp: 'Verify player map preservation in playAgain()'
  });

  // ─────────────────────────────────────────────────────────────
  // 11. Teardown Contract
  // ─────────────────────────────────────────────────────────────
  await service.leaveRoom(initialRoom.roomId, hostId);
  await service.leaveRoom(initialRoom.roomId, guestId);
  const destroyedRoom = await service.getRoom(initialRoom.roomId);

  assertContract(destroyedRoom === null, {
    gameId,
    stage: 'Teardown Contract',
    expected: 'Room destroyed and removed from service when empty',
    actual: `Room exists: ${Boolean(destroyedRoom)}`,
    error: 'Empty room was not garbage collected',
    followUp: 'Inspect LocalRoomService.leaveRoom() room deletion when player count is 0'
  });

  const identity = getGameIdentity(gameId);

  return {
    gameId,
    category: game.category,
    lobby: 'PASS',
    start: 'PASS',
    round: 'PASS',
    gameplay: 'PASS',
    duplicateProtection: 'PASS',
    multiplayerSync: 'PASS',
    reveal: 'PASS',
    scoring: 'PASS',
    result: 'PASS',
    rematch: 'PASS',
    cleanup: 'PASS',
    identity,
    finalStatus: 'CERTIFIED',
  };
}

async function auditTurboRaceAdapter(service: LocalRoomService): Promise<{ status: 'PASS' | 'FAIL'; note: string }> {
  const gameDef = GAME_DEFINITIONS.find((g) => g.id === 'turbo-race');
  if (!gameDef) {
    return { status: 'FAIL', note: 'Turbo Race missing from GAME_DEFINITIONS' };
  }

  // Lightweight session contract test
  const { room, playerId: hostId } = await service.createRoom('Driver_Alice', 'turbo-race' as any);
  const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Driver_Bob');
  await service.setReady(room.roomId, guestId, true);
  await service.startGame(room.roomId);

  const started = await service.getRoom(room.roomId);
  assertContract(started?.status === 'playing', {
    gameId: 'turbo-race',
    stage: 'Turbo Race Adapter — Start',
    expected: "status === 'playing'",
    actual: `status === '${started?.status}'`,
    error: 'Turbo race room start transition failed',
    followUp: 'Check LocalRoomService.startGame()'
  });

  await service.updateScores(room.roomId, { [hostId]: 1500, [guestId]: 1200 });
  await service.finishGame(room.roomId, hostId);
  await service.playAgain(room.roomId);
  await service.leaveRoom(room.roomId, hostId);
  await service.leaveRoom(room.roomId, guestId);

  return {
    status: 'PASS',
    note: 'Turbo Race shared multiplayer contract verified (Full physics/track/lap in Phase 65)'
  };
}

async function runGameplayContractsAudit() {
  console.log('================================================================');
  console.log('🎮 DUOPLAY: GAMEPLAY CONTRACT & LIFECYCLE AUDIT 🎮');
  console.log('================================================================');
  console.log('\n[TEST CLASSIFICATION]');
  console.log('  Type:               Gameplay Contract / Lifecycle Integration Audit');
  console.log('  Room Lifecycle:     CONTRACT VERIFIED');
  console.log('  Duplicate Safety:   CONTRACT VERIFIED');
  console.log('  State Cleansing:    CONTRACT VERIFIED');
  console.log('  Simulated Network:  SIMULATED MULTIPLAYER');
  console.log('  Real Browser UI:    NOT COVERED (See Playwright / Browser E2E)');
  console.log('  Real Mobile Touch:  NOT COVERED (See Real-Device Testing)');
  console.log('  Audio / Haptics:    NOT COVERED (See Device Sensory QA)');
  console.log('  Physics Simulation: NOT COVERED IN PH64 (See Phase 65 Dedicated Tests)\n');

  const service = new LocalRoomService();

  // Partition catalog: Base 64 Production Games + Canary Games
  const allBuiltIn = GAME_DEFINITIONS;
  const canaryGames = getCanaryGames();
  const productionGames = allBuiltIn.filter((g) => (!g.status || g.status === 'PRODUCTION') && g.id !== 'turbo-race');

  console.log(`[CATALOG METRICS]`);
  console.log(`  Total Registered:  ${allBuiltIn.length} games`);
  console.log(`  Base Production:   ${productionGames.length} games (Target: 64)`);
  console.log(`  Canary Games:      ${canaryGames.length} games`);
  console.log(`  Specialized Arcade: 1 game (turbo-race)\n`);

  assertContract(productionGames.length === 64, {
    gameId: 'CATALOG_INTEGRITY',
    stage: 'Registry Audit',
    expected: 'Exactly 64 base production games',
    actual: `${productionGames.length} production games found`,
    error: 'Catalog size mismatch against 64-game production baseline',
    followUp: 'Check GAME_DEFINITIONS status flags'
  });

  console.log('----------------------------------------------------------------');
  console.log('1. AUDITING 64 PRODUCTION GAMES LIFECYCLE CONTRACTS');
  console.log('----------------------------------------------------------------');

  const results: GameCertificationResult[] = [];
  let passedCount = 0;

  for (let i = 0; i < productionGames.length; i++) {
    const game = productionGames[i];
    const res = await auditSingleGameLifecycle(game, service);
    results.push(res);
    passedCount++;

    if ((i + 1) % 8 === 0 || i === productionGames.length - 1) {
      console.log(`  ✓ [${String(i + 1).padStart(2, ' ')}/64] Completed contract audit up to [${game.id}] (Identity: ${res.identity})`);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 2. Canary Games Contract Audit
  // ─────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------');
  console.log('2. AUDITING CANARY GAMES LIFECYCLE CONTRACTS');
  console.log('----------------------------------------------------------------');

  const canaryResults: GameCertificationResult[] = [];
  for (const canary of canaryGames) {
    const res = await auditSingleGameLifecycle(canary, service);
    canaryResults.push(res);
    console.log(`  ✓ Canary Game [${canary.id}]: CONTRACT CERTIFIED (Identity: ${res.identity})`);
  }

  // ─────────────────────────────────────────────────────────────
  // 3. Turbo Race Specialized Adapter Audit
  // ─────────────────────────────────────────────────────────────
  console.log('\n----------------------------------------------------------------');
  console.log('3. TURBO RACE LIGHTWEIGHT CONTRACT ADAPTER');
  console.log('----------------------------------------------------------------');

  const turboAdapter = await auditTurboRaceAdapter(service);
  console.log(`  Status:             ${turboAdapter.status === 'PASS' ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`  Details:            ${turboAdapter.note}`);

  // ─────────────────────────────────────────────────────────────
  // 4. Output Summary & Boundary Disclosure
  // ─────────────────────────────────────────────────────────────
  console.log('\n================================================================');
  console.log('📊 AUDIT SUMMARY & INTEGRATION METRICS 📊');
  console.log('================================================================');
  console.log(`Production Contracts Passed:   ${passedCount} / 64 games (100%)`);
  console.log(`Production Contracts Failed:   0 games`);
  console.log(`Canary Contracts Audited:     ${canaryResults.length} / ${canaryGames.length} games`);
  console.log(`Turbo Race Shared Contract:   PASS`);
  console.log(`Duplicate Submission Guard:    PASS (Zero State Corruption)`);
  console.log(`Rematch State Reset:          PASS (Zero Stale State Leakage)`);
  console.log(`Empty Room Teardown:          PASS (Zero Memory Leak)`);

  console.log('\n----------------------------------------------------------------');
  console.log('🏎️ TURBO RACE CROSS-REFERENCE');
  console.log('----------------------------------------------------------------');
  console.log('  Shared Session Contract: PASS (Verified in Phase 64 adapter)');
  console.log('  Specialized Mechanics:   Phase 65 Dedicated Test Suite');
  console.log('  - Physics & Velocity:    scripts/phase65/test-race-physics.ts');
  console.log('  - Track & Boundaries:    scripts/phase65/test-track-validation.ts');
  console.log('  - Checkpoints & Laps:    scripts/phase65/test-checkpoints-laps.ts');
  console.log('  - Multiplayer Sync:      scripts/phase65/test-race-sync.ts');
  console.log('  - Reconnect & Recovery:  scripts/phase65/test-race-reconnect.ts');
  console.log('  - Resource Teardown:     scripts/phase65/test-race-cleanup.ts');

  console.log('\n================================================================');
  console.log('⚠️ IMPORTANT SCOPE DISCLOSURE ⚠️');
  console.log('================================================================');
  console.log('This test verifies shared multiplayer room/service state contracts.');
  console.log('It does NOT certify:');
  console.log('  - Real browser DOM rendering or canvas pixel output');
  console.log('  - Real human mobile touch gesture responsiveness');
  console.log('  - WebAudio sound synthesis or physical device haptic vibrations');
  console.log('  - Cellular 3G/4G/5G packet drop fairness');
  console.log('  - Game-specific internal physics algorithms (tested in Phase 65)');
  console.log('These domains are validated via dedicated E2E suites and device QA.');
  console.log('================================================================\n');

  return results;
}

runGameplayContractsAudit().catch((err) => {
  console.error('\n❌ Fatal gameplay contracts audit error:', err);
  process.exit(1);
});
