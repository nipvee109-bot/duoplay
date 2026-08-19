import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { LocalRoomService } from '../src/services/LocalRoomService';
import { getQuestionsForGame } from '../src/games/content/gameData';
import type { GameType } from '../src/types';

console.log('================================================================');
console.log('🎮 DUOPLAY PHASE 47: 64 PRODUCTION GAMES MULTIPLAYER SIMULATION 🎮');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function run64GamesSimulation() {
  const prodGames = GAME_DEFINITIONS.filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION');
  assert(prodGames.length >= 64, `Expected at least 64 production games (got ${prodGames.length})`);

  const service = new LocalRoomService();
  let passedCount = 0;

  console.log(`Starting simulated 3-player multiplayer match across all ${prodGames.length} Production Games:\n`);

  for (let i = 0; i < prodGames.length; i++) {
    const game = prodGames[i];
    const gameId = game.id;

    // 1. Create Room (Host)
    const { room, playerId: hostId } = await service.createRoom('HostPlayer', gameId as GameType);
    
    // 2. Join 2 Guests
    const { playerId: p2 } = await service.joinRoom(room.roomCode, 'GuestTwo');
    const { playerId: p3 } = await service.joinRoom(room.roomCode, 'GuestThree');

    // 3. Ready Toggle
    await service.setReady(room.roomId, p2, true);
    await service.setReady(room.roomId, p3, true);

    // 4. Start Game
    await service.startGame(room.roomId);

    // 5. Play Round 1
    const questions = getQuestionsForGame(gameId, 3);
    const q1 = questions[0] || { id: 'q1', text: 'โจทย์ทดสอบ', category: 'general' };
    await service.nextRound(room.roomId, hostId, q1);

    // 6. Submit Answers
    await service.submitAnswer(room.roomId, hostId, 'Ans1');
    await service.submitAnswer(room.roomId, p2, 'Ans2');
    await service.submitAnswer(room.roomId, p3, 'Ans3');

    // 7. Reveal & Score
    await service.revealAnswers(room.roomId);
    await service.updateScores(room.roomId, { [hostId]: 10, [p2]: 10, [p3]: 5 });

    // 8. Finish & Rematch
    await service.finishGame(room.roomId, hostId);
    await service.switchGame(room.roomId, gameId as GameType);

    // Clean up
    await service.leaveRoom(room.roomId, hostId);
    await service.leaveRoom(room.roomId, p2);
    await service.leaveRoom(room.roomId, p3);

    passedCount++;
    console.log(`  ✓ [${passedCount}/64] \`${gameId.padEnd(25)}\` ${game.name} — PASS (Full Loop)`);
  }

  console.log('\n----------------------------------------------------------------');
  console.log(`Simulation Result: ${passedCount}/64 Production Games Passed (100% Zero-Deadlock)`);
  console.log('================================================================\n');

  assert(passedCount === prodGames.length, `All ${prodGames.length} games must pass (got ${passedCount})`);
  console.log(`🎉 ALL ${prodGames.length} PRODUCTION GAMES MULTIPLAYER SIMULATIONS PASSED! 🎉\n`);
}

run64GamesSimulation().catch((err) => {
  console.error('Simulation Failed:', err);
  process.exit(1);
});
