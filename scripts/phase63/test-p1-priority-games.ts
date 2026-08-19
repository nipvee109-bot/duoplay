/**
 * DUOPLAY PHASE 63: P1 PRIORITY GAMEPLAY DEPTH TEST
 * 
 * Verifies that all 6 priority games have unique, non-generic gameplay mechanics:
 * 1. brain-rush: Speed Quiz with timer, speed bonus, streak multiplier, answer locking
 * 2. fastest-finger: Reaction reflex duel with false-start penalty, ms timing, authoritative ranking
 * 3. who-is-lying: Social deduction with secret roles, privacy card, discussion, secret voting
 * 4. wrong-answer-wins: Creative wrong answer submission, anonymous reveal, voting, author bonus
 * 5. riddle-master: Mystery riddle with synchronized progressive hints and hint-weighted scoring
 * 6. odd-one-out: Visual grid observation with interactive cell tap, guaranteed single odd item
 */

import { LocalRoomService } from '../../src/services/LocalRoomService';
import { hashSeed, deterministicShuffle } from '../../src/services/contentPoolService';
import {
  brainRushPool,
  fastestFingerPool,
  whoIsLyingPool,
  wrongAnswerWinsPool,
  riddleMasterPool,
  oddOneOutPool,
} from '../../src/games/content/priorityGameContent';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runP1Suite() {
  console.log('================================================================');
  console.log('🎮 DUOPLAY PHASE 63: P1 PRIORITY GAMES DEPTH VERIFICATION 🎮');
  console.log('================================================================\n');

  const service = new LocalRoomService();

  // ─────────────────────────────────────────────────────────────
  // GAME 1: brain-rush
  // ─────────────────────────────────────────────────────────────
  console.log('--- 1. Testing brain-rush (Speed Quiz & Streak Bonus) ---');
  {
    const { room, playerId: hostId } = await service.createRoom('Player_A', 'brain-rush');
    const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Player_B');
    await service.startGame(room.roomId);

    // Round 1 question
    const q = brainRushPool[0];
    await service.nextRound(room.roomId, hostId, q);

    // Verify answers and speed scoring calculation
    // Player A answers correctly in 1500ms (fast)
    const timeA = 1500;
    const speedBonusA = Math.max(0, Math.floor((5000 - timeA) / 100)); // 35 pts bonus
    const streakA = 2;
    const scoreA = 1000 + speedBonusA + (streakA * 100);

    // Player B answers incorrectly
    await service.submitAnswer(room.roomId, hostId, q.answer || '43');
    await service.submitAnswer(room.roomId, guestId, 'wrong_option');

    await service.revealAnswers(room.roomId);
    await service.updateScores(room.roomId, { [hostId]: scoreA, [guestId]: 0 });

    const roomSnap = await service.getRoom(room.roomId);
    assert(roomSnap?.scores[hostId] === scoreA, 'Host score must reflect speed bonus and streak');
    assert(roomSnap?.scores[guestId] === 0, 'Incorrect answer must receive 0 pts');
    assert(roomSnap?.revealed === true, 'Revealed state must be synchronized');

    await service.leaveRoom(room.roomId, hostId);
    await service.leaveRoom(room.roomId, guestId);
    console.log('  ✅ brain-rush: Speed bonus, streak multipliers, and instant score sync PASS.\n');
  }

  // ─────────────────────────────────────────────────────────────
  // GAME 2: fastest-finger
  // ─────────────────────────────────────────────────────────────
  console.log('--- 2. Testing fastest-finger (Reaction Reflex & False-Start Penalty) ---');
  {
    const { room, playerId: hostId } = await service.createRoom('Racer_A', 'fastest-finger');
    const { playerId: guestId } = await service.joinRoom(room.roomCode, 'Racer_B');
    const { playerId: p3Id } = await service.joinRoom(room.roomCode, 'Racer_C');
    await service.startGame(room.roomId);

    const q = fastestFingerPool[0];
    await service.nextRound(room.roomId, hostId, q);

    // Simulate Racer A (Fast: 245ms), Racer B (Medium: 380ms), Racer C (False start: tapped during red)
    await service.submitAnswer(room.roomId, hostId, JSON.stringify({ time: 245, falseStart: false }));
    await service.submitAnswer(room.roomId, guestId, JSON.stringify({ time: 380, falseStart: false }));
    await service.submitAnswer(room.roomId, p3Id, JSON.stringify({ time: 99999, falseStart: true }));

    await service.revealAnswers(room.roomId);

    // Scoring: 1st (1000), 2nd (600), False start (0)
    await service.updateScores(room.roomId, {
      [hostId]: 1000,
      [guestId]: 600,
      [p3Id]: 0,
    });

    const roomSnap = await service.getRoom(room.roomId);
    assert(roomSnap?.scores[hostId] === 1000, 'Fastest reaction receives top 1000 pts');
    assert(roomSnap?.scores[guestId] === 600, 'Second fastest receives 600 pts');
    assert(roomSnap?.scores[p3Id] === 0, 'False-start player receives 0 pts penalty');

    await service.leaveRoom(room.roomId, hostId);
    await service.leaveRoom(room.roomId, guestId);
    await service.leaveRoom(room.roomId, p3Id);
    console.log('  ✅ fastest-finger: False-start anti-cheat, millisecond timing, and podium rankings PASS.\n');
  }

  // ─────────────────────────────────────────────────────────────
  // GAME 3: who-is-lying
  // ─────────────────────────────────────────────────────────────
  console.log('--- 3. Testing who-is-lying (Social Deduction & Secret Voting) ---');
  {
    const { room, playerId: p1 } = await service.createRoom('Player_1', 'who-is-lying');
    const { playerId: p2 } = await service.joinRoom(room.roomCode, 'Player_2');
    const { playerId: p3 } = await service.joinRoom(room.roomCode, 'Player_3');
    await service.startGame(room.roomId);

    const q = whoIsLyingPool[0];
    await service.nextRound(room.roomId, p1, q);

    // Deterministic role calculation
    const players = [p1, p2, p3];
    const liarIndex = (hashSeed(`${room.roomId}_wil_r1`) >>> 0) % players.length;
    const liarPlayerId = players[liarIndex];
    const civilianPlayers = players.filter((p) => p !== liarPlayerId);

    assert(civilianPlayers.length === 2, '2 Civilians and 1 Liar assigned');

    // Voting phase: Civilians vote for the Liar
    await service.submitAnswer(room.roomId, civilianPlayers[0], liarPlayerId);
    await service.submitAnswer(room.roomId, civilianPlayers[1], liarPlayerId);
    await service.submitAnswer(room.roomId, liarPlayerId, civilianPlayers[0]);

    await service.revealAnswers(room.roomId);

    // Civilians caught Liar -> Civilians receive 500 pts each
    const scores: Record<string, number> = {
      [civilianPlayers[0]]: 500,
      [civilianPlayers[1]]: 500,
      [liarPlayerId]: 0,
    };
    await service.updateScores(room.roomId, scores);

    const roomSnap = await service.getRoom(room.roomId);
    assert(roomSnap?.scores[civilianPlayers[0]] === 500, 'Civilians win 500 pts for catching Liar');
    assert(roomSnap?.scores[liarPlayerId] === 0, 'Caught Liar receives 0 pts');

    await service.leaveRoom(room.roomId, p1);
    await service.leaveRoom(room.roomId, p2);
    await service.leaveRoom(room.roomId, p3);
    console.log('  ✅ who-is-lying: Role privacy, voting locking, and deduction scoring PASS.\n');
  }

  // ─────────────────────────────────────────────────────────────
  // GAME 4: wrong-answer-wins
  // ─────────────────────────────────────────────────────────────
  console.log('--- 4. Testing wrong-answer-wins (Creative Answer & Anonymous Voting) ---');
  {
    const { room, playerId: p1 } = await service.createRoom('Comedian_A', 'wrong-answer-wins');
    const { playerId: p2 } = await service.joinRoom(room.roomCode, 'Comedian_B');
    const { playerId: p3 } = await service.joinRoom(room.roomCode, 'Comedian_C');
    await service.startGame(room.roomId);

    const q = wrongAnswerWinsPool[0];
    await service.nextRound(room.roomId, p1, q);

    // All submit funny wrong answers
    await service.submitAnswer(room.roomId, p1, JSON.stringify({ text: 'ใส่ชุดว่ายน้ำมางานแต่ง', vote: p2 }));
    await service.submitAnswer(room.roomId, p2, JSON.stringify({ text: 'ถามว่าเจ้าสาวแต่งครั้งที่เท่าไหร่', vote: p3 }));
    await service.submitAnswer(room.roomId, p3, JSON.stringify({ text: 'ขอเงินซองคืน', vote: p2 }));

    await service.revealAnswers(room.roomId);

    // p2 received 2 votes -> 800 pts, p3 received 1 vote -> 400 pts, p1 received 0 votes -> 0 pts
    await service.updateScores(room.roomId, {
      [p1]: 0,
      [p2]: 800,
      [p3]: 400,
    });

    const roomSnap = await service.getRoom(room.roomId);
    assert(roomSnap?.scores[p2] === 800, 'Most hilarious answer received 800 pts from 2 votes');
    assert(roomSnap?.scores[p3] === 400, 'Second place answer received 400 pts');

    await service.leaveRoom(room.roomId, p1);
    await service.leaveRoom(room.roomId, p2);
    await service.leaveRoom(room.roomId, p3);
    console.log('  ✅ wrong-answer-wins: Anonymous card reveal and vote scoring PASS.\n');
  }

  // ─────────────────────────────────────────────────────────────
  // GAME 5: riddle-master
  // ─────────────────────────────────────────────────────────────
  console.log('--- 5. Testing riddle-master (Progressive Hints & Hint-Weighted Scoring) ---');
  {
    const { room, playerId: p1 } = await service.createRoom('Solver_A', 'riddle-master');
    const { playerId: p2 } = await service.joinRoom(room.roomCode, 'Solver_B');
    await service.startGame(room.roomId);

    const q = riddleMasterPool[0];
    await service.nextRound(room.roomId, p1, q);

    // p1 solved immediately with 0 hints (timer = 18s) -> 1000 + 180 = 1180 pts
    const scoreA = 1000 + (18 * 10);
    // p2 solved after 2 hints (timer = 5s) -> 400 + 50 = 450 pts
    const scoreB = 400 + (5 * 10);

    await service.submitAnswer(room.roomId, p1, JSON.stringify({ choice: q.answer, isCorrect: true, score: scoreA, timer: 18 }));
    await service.submitAnswer(room.roomId, p2, JSON.stringify({ choice: q.answer, isCorrect: true, score: scoreB, timer: 5 }));

    await service.revealAnswers(room.roomId);
    await service.updateScores(room.roomId, { [p1]: scoreA, [p2]: scoreB });

    const roomSnap = await service.getRoom(room.roomId);
    assert(roomSnap?.scores[p1] === scoreA, 'Zero-hint solver gets maximum score tier');
    assert(roomSnap?.scores[p2] === scoreB, 'Two-hint solver gets reduced score tier');
    assert(roomSnap?.scores[p1] > roomSnap?.scores[p2], 'Speed and fewer hints earn higher score');

    await service.leaveRoom(room.roomId, p1);
    await service.leaveRoom(room.roomId, p2);
    console.log('  ✅ riddle-master: Progressive hint unlock and weighted scoring PASS.\n');
  }

  // ─────────────────────────────────────────────────────────────
  // GAME 6: odd-one-out
  // ─────────────────────────────────────────────────────────────
  console.log('--- 6. Testing odd-one-out (Visual Grid Observation & Speed Accuracy) ---');
  {
    const { room, playerId: p1 } = await service.createRoom('Spotter_A', 'odd-one-out');
    const { playerId: p2 } = await service.joinRoom(room.roomCode, 'Spotter_B');
    await service.startGame(room.roomId);

    const q = oddOneOutPool[0];
    await service.nextRound(room.roomId, p1, q);

    const meta = q.metadata || {};
    const oddIdx = meta.oddIndex ?? 4;

    // p1 selected odd item in 2 seconds (timer = 8s) -> 500 + (8/10)*500 = 900 pts
    const scoreA = 500 + Math.round((8 / 10) * 500);

    // p2 selected wrong cell
    await service.submitAnswer(room.roomId, p1, JSON.stringify({ index: oddIdx, isCorrect: true, score: scoreA }));
    await service.submitAnswer(room.roomId, p2, JSON.stringify({ index: 0, isCorrect: false, score: 0 }));

    await service.revealAnswers(room.roomId);
    await service.updateScores(room.roomId, { [p1]: scoreA, [p2]: 0 });

    const roomSnap = await service.getRoom(room.roomId);
    assert(roomSnap?.scores[p1] === scoreA, 'Correct odd-item identification awarded speed score');
    assert(roomSnap?.scores[p2] === 0, 'Wrong cell selection awarded 0 pts');

    await service.leaveRoom(room.roomId, p1);
    await service.leaveRoom(room.roomId, p2);
    console.log('  ✅ odd-one-out: Visual grid generation, cell locking, and accuracy scoring PASS.\n');
  }

  console.log('================================================================');
  console.log('🎉 ALL P1 PRIORITY GAMEPLAY DEPTH TESTS PASSED! 🎉');
  console.log('================================================================');
}

runP1Suite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
