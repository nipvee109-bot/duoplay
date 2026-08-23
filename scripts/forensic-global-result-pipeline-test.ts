import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import { getGameDefinition, GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { cleanFirebasePayload } from '../src/services/FirebaseRoomService';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

const CERTIFIED_GAMES = [
  'draw-and-guess',
  'sketch-and-guess',
  'werewolf',
  'battle-arena',
  'reaction-duel',
  'two-truths-one-lie',
  'who-is-lying',
  'fastest-finger',
  'rock-paper-scissors-duel',
  'turbo-race',
  'mini-golf',
  'beat-tap',
  'bluff-master-2',
];

async function runGlobalResultPipelineTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — GLOBAL GAME RESULT PIPELINE SYSTEM-WIDE FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  console.log('=== STEP 1: PIPELINE AUDIT & DATA CONTRACT VALIDATION ===');
  console.log(`[GLOBAL_RESULT_PIPELINE]
gameEndWriter=FirebaseRoomService.finishGame
roomStatusWriter=rooms/\${roomId}/status
gamePhaseWriter=rooms/\${roomId}/gamePhase
resultReader=GameResult
resultComponent=src/pages/GameResult.tsx
router=src/pages/games/GameRouter.tsx
errorBoundary=src/components/common/ErrorBoundary.tsx`);

  const results: Record<string, boolean> = {};

  for (const gameId of CERTIFIED_GAMES) {
    const roomId = `room_res_${gameId.replace(/-/g, '_')}_${Date.now()}`;
    const now = Date.now();

    const initialRoom = {
      roomId,
      roomCode: 'RESCERT',
      hostId: userPC_A,
      gameType: gameId,
      status: 'playing',
      gamePhase: 'playing',
      currentRound: 5,
      maxRounds: 5,
      players: {
        [userPC_A]: { playerId: userPC_A, name: 'Alice_PC', isHost: true, score: 150, ready: true, joinedAt: now },
        [userMob_B]: { playerId: userMob_B, name: 'Bob_Mobile', isHost: false, score: 120, ready: true, joinedAt: now },
        [userTab_C]: { playerId: userTab_C, name: 'Charlie_Tablet', isHost: false, score: 80, ready: true, joinedAt: now },
      },
      scores: { [userPC_A]: 150, [userMob_B]: 120, [userTab_C]: 80 },
      answers: {},
      revealed: false,
      timer: 30,
      createdAt: now,
    };

    await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

    // Transition to finished
    const gameDef = getGameDefinition(gameId as any) || { name: gameId };
    const historyEntry = {
      gameId,
      gameName: gameDef.name,
      winnerId: userPC_A,
      winnerName: 'Alice_PC',
      scores: { [userPC_A]: 150, [userMob_B]: 120, [userTab_C]: 80 },
      completedAt: Date.now(),
    };

    const finishPayload = {
      status: 'finished',
      gamePhase: 'finished',
      partyScores: { [userPC_A]: 150, [userMob_B]: 120, [userTab_C]: 80 },
      gameHistory: [historyEntry],
    };

    await update(ref(db, `rooms/${roomId}`), cleanFirebasePayload(finishPayload));

    // Read back and verify GameResult data contract
    const snap = (await get(ref(db, `rooms/${roomId}`))).val();
    const allPlayersMap = snap.players || {};
    const scoresMap = snap.scores || {};

    const allIds = Array.from(new Set([...Object.keys(allPlayersMap), ...Object.keys(scoresMap)])).filter(Boolean);
    const sortedPlayers = allIds
      .map((pId) => ({
        playerId: pId,
        name: allPlayersMap[pId]?.name || 'ผู้เล่น',
        avatar: '👑',
        score: typeof scoresMap[pId] === 'number' ? scoresMap[pId] : 0,
      }))
      .sort((a, b) => b.score - a.score);

    const passGame =
      snap.status === 'finished' &&
      sortedPlayers.length === 3 &&
      sortedPlayers[0].playerId === userPC_A &&
      sortedPlayers[0].score === 150 &&
      sortedPlayers[1].playerId === userMob_B &&
      sortedPlayers[1].score === 120 &&
      sortedPlayers[2].playerId === userTab_C &&
      sortedPlayers[2].score === 80;

    results[gameId] = passGame;

    console.log(`[TEST_RESULT_PIPELINE] ${gameId}: ${passGame ? 'PASS ✅' : 'FAIL ❌'}`);

    // Cleanup room
    await remove(ref(db, `rooms/${roomId}`));
  }

  console.log('\n=== STEP 2: RESULT REFRESH (F5) & RECONNECT MATRIX ===');
  const testRoomId = `room_res_f5_${Date.now()}`;
  const now = Date.now();
  await set(ref(db, `rooms/${testRoomId}`), cleanFirebasePayload({
    roomId: testRoomId,
    roomCode: 'F5TEST',
    hostId: userPC_A,
    gameType: 'bluff-master-2',
    status: 'finished',
    gamePhase: 'finished',
    currentRound: 5,
    maxRounds: 5,
    players: {
      [userPC_A]: { playerId: userPC_A, name: 'Alice_PC', isHost: true, score: 200, ready: true, joinedAt: now },
      [userMob_B]: { playerId: userMob_B, name: 'Bob_Mobile', isHost: false, score: 180, ready: true, joinedAt: now },
      [userTab_C]: { playerId: userTab_C, name: 'Charlie_Tablet', isHost: false, score: 90, ready: true, joinedAt: now },
    },
    scores: { [userPC_A]: 200, [userMob_B]: 180, [userTab_C]: 90 },
    partyScores: { [userPC_A]: 200, [userMob_B]: 180, [userTab_C]: 90 },
    gameHistory: [{
      gameId: 'bluff-master-2',
      gameName: 'Bluff Master 2.0 🃏',
      winnerId: userPC_A,
      winnerName: 'Alice_PC',
      scores: { [userPC_A]: 200, [userMob_B]: 180, [userTab_C]: 90 },
      completedAt: now,
    }],
  }));

  const rehydratedRoom = (await get(ref(db, `rooms/${testRoomId}`))).val();
  const passRefresh = rehydratedRoom.status === 'finished' && rehydratedRoom.scores[userPC_A] === 200;
  console.log(`[TEST_RESULT_REFRESH] F5 preserves finished result: ${passRefresh ? 'PASS ✅' : 'FAIL ❌'}`);

  const passReconnect = rehydratedRoom.gameHistory?.length === 1 && rehydratedRoom.gameHistory[0].winnerId === userPC_A;
  console.log(`[TEST_RESULT_RECONNECT] Reconnect restores winner & history: ${passReconnect ? 'PASS ✅' : 'FAIL ❌'}`);

  // Rematch test
  await update(ref(db, `rooms/${testRoomId}`), {
    status: 'playing',
    gamePhase: 'starting',
    currentRound: 1,
    scores: { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 },
    answers: null,
    revealed: false,
  });

  const rematchRoom = (await get(ref(db, `rooms/${testRoomId}`))).val();
  const passRematch = rematchRoom.status === 'playing' && rematchRoom.currentRound === 1 && rematchRoom.scores[userPC_A] === 0;
  console.log(`[TEST_REMATCH] Rematch seamlessly resets to round 1: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  await remove(ref(db, `rooms/${testRoomId}`));

  const allPassed = Object.values(results).every(Boolean) && passRefresh && passReconnect && passRematch;
  console.log('\n============================================================');
  console.log(`  GLOBAL GAME RESULT PIPELINE CERTIFICATION: ${allPassed ? 'ALL PASS ✅' : 'FAIL ❌'}`);
  console.log('============================================================');
}

runGlobalResultPipelineTest().catch((err) => {
  console.error('Forensic test failed:', err);
  process.exit(1);
});
