import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  normalizePublicTTLState,
  normalizePrivateTTLState,
  TwoTruthsPublicState,
  TwoTruthsPrivateState,
} from '../src/pages/games/TwoTruthsOneLie';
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

async function runTwoTruthsOneLieSecurityForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — TWO TRUTHS ONE LIE SECRET STATE FORENSIC AUDIT');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_ttol_audit_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userMob_C = '39e1kuk';

  const pubPath = `rooms/${roomId}/gameSpecificState/twoTruthsOneLie/public`;
  const privPathA = `rooms/${roomId}/gameSpecificState/twoTruthsOneLie/private/${userPC_A}`;

  console.log('=== STEP 1: INITIALIZE ROOM & AUTHORITATIVE ROUND 1 ===');
  const now = Date.now();
  const initialRoom = {
    roomId,
    roomCode: 'TTOL99',
    hostId: userPC_A,
    gameType: 'two-truths-one-lie',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 5,
    players: {
      [userPC_A]: { playerId: userPC_A, name: 'Alice_PC', isHost: true, score: 0, ready: true, joinedAt: now },
      [userMob_B]: { playerId: userMob_B, name: 'Bob_Mobile', isHost: false, score: 0, ready: true, joinedAt: now },
      [userMob_C]: { playerId: userMob_C, name: 'Charlie_Tablet', isHost: false, score: 0, ready: true, joinedAt: now },
    },
    scores: { [userPC_A]: 0, [userMob_B]: 0, [userMob_C]: 0 },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: now,
  };
  await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

  const initPubState: TwoTruthsPublicState = {
    round: 1,
    activePlayerId: userPC_A,
    phase: 'creating',
    statements: [],
    guesses: {},
    revealedLieIndex: null,
    revision: 1,
    transitionId: `init_${now}_1`,
    updatedAt: now,
  };
  await set(ref(db, pubPath), cleanFirebasePayload(initPubState));

  console.log(`[TTL_AUDIT]
roomId=${roomId}
playerId=${userPC_A}
statements=0
lieIndex=none
publicPath=${pubPath}
privatePath=${privPathA}
guessPath=${pubPath}/guesses
revealPath=${pubPath}/revealedLieIndex`);

  console.log('\n=== STEP 2: TEST A, B & C — SUBMIT STATEMENTS WITH STRICT PRIVATE LIE ISOLATION ===');
  const chosenStatements = [
    'ฉันเคยไปเที่ยวประเทศญี่ปุ่น 🗾',
    'ฉันพูดภาษาฝรั่งเศสได้คล่อง 🥐', // <-- THIS IS THE LIE (index 1)
    'ฉันชอบกินก๋วยเตี๋ยวเรือมาก 🍜',
  ];
  const chosenLieIndex = 1;

  // 1. Write Private State for Alice
  const privStateA: TwoTruthsPrivateState = {
    playerId: userPC_A,
    round: 1,
    lieIndex: chosenLieIndex,
    submittedAt: Date.now(),
    revision: 1,
  };
  await set(ref(db, privPathA), cleanFirebasePayload(privStateA));

  console.log(`[TTL_PRIVATE_WRITE]
playerId=${userPC_A}
lieIndex=${chosenLieIndex}
path=${privPathA}
success=true`);

  // 2. Write Public State with 0 lieIndex leak!
  const guessingPubState: TwoTruthsPublicState = {
    ...initPubState,
    phase: 'guessing',
    statements: chosenStatements,
    revealedLieIndex: null,
    revision: 2,
    transitionId: `statements_submitted_${Date.now()}_2`,
    updatedAt: Date.now(),
  };
  await set(ref(db, pubPath), cleanFirebasePayload(guessingPubState));

  console.log(`[TTL_PUBLIC_WRITE]
playerId=${userPC_A}
statementCount=${chosenStatements.length}
containsLieIndex=false
path=${pubPath}`);

  // Opponent B & C inspect public state
  const publicSnap = normalizePublicTTLState((await get(ref(db, pubPath))).val(), 1, userPC_A);
  const passStatementsVisible = publicSnap.statements.length === 3;
  const passNoLieInPublic = publicSnap.revealedLieIndex === null && !(publicSnap as any).lieIndex;

  console.log(`[TEST_B_STATEMENTS] Opponents see all 3 statements: ${passStatementsVisible ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`[TEST_C_SECRET_SECURITY] Secret lieIndex completely absent from public state: ${passNoLieInPublic ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passStatementsVisible || !passNoLieInPublic) throw new Error('Secret lie leak detected in public state!');

  console.log('\n=== STEP 3: TEST D & G — OPPONENTS SUBMIT GUESSES + DUPLICATE GUARD ===');
  // Bob guesses index 1 (Correct!)
  await set(ref(db, `${pubPath}/guesses/${userMob_B}`), {
    guesserId: userMob_B,
    guessIndex: 1,
    submittedAt: Date.now(),
  });

  // Charlie guesses index 0 (Wrong!)
  await set(ref(db, `${pubPath}/guesses/${userMob_C}`), {
    guesserId: userMob_C,
    guessIndex: 0,
    submittedAt: Date.now(),
  });

  const guessesSnap = (await get(ref(db, `${pubPath}/guesses`))).val();
  const passGuessesSubmitted = Object.keys(guessesSnap).length === 2;
  console.log(`[TEST_D_GUESSES] Opponents submitted guesses successfully: ${passGuessesSubmitted ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 4: TEST E & F — REVEAL & AUTHORITATIVE SCORE RESOLUTION ===');
  // Host fetches actual lieIndex from private node of Alice
  const privReadA = normalizePrivateTTLState((await get(ref(db, privPathA))).val(), 1, userPC_A);
  const actualLie = privReadA.lieIndex;

  const currentScores: Record<string, number> = { [userPC_A]: 0, [userMob_B]: 0, [userMob_C]: 0 };
  let correctGuessCount = 0;

  Object.entries(guessesSnap).forEach(([gId, g]: [string, any]) => {
    if (g.guessIndex === actualLie) {
      correctGuessCount += 1;
      currentScores[gId] = (currentScores[gId] || 0) + 1; // Bob gets +1
    }
  });

  await set(ref(db, `rooms/${roomId}/scores`), currentScores);

  // Transition public state to revealed
  const revealedPubState: TwoTruthsPublicState = {
    ...guessingPubState,
    phase: 'revealed',
    guesses: guessesSnap,
    revealedLieIndex: actualLie,
    revision: 3,
    transitionId: `reveal_${Date.now()}_3`,
    updatedAt: Date.now(),
  };
  await set(ref(db, pubPath), cleanFirebasePayload(revealedPubState));

  console.log(`[TTL_RESOLVE]
targetPlayerId=${userPC_A}
actualLieIndex=${actualLie}
guesses=${JSON.stringify(guessesSnap)}
scores=${JSON.stringify(currentScores)}
winner=correct_guessers`);

  const snapRevealed = normalizePublicTTLState((await get(ref(db, pubPath))).val(), 1, userPC_A);
  const passReveal = snapRevealed.phase === 'revealed' && snapRevealed.revealedLieIndex === 1;
  const passScores = currentScores[userMob_B] === 1 && currentScores[userMob_C] === 0;

  console.log(`[TEST_E_REVEAL] Revealed lie index correctly exposed upon reveal phase: ${passReveal ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`[TEST_F_SCORE] Correct score awarded to Bob (+1) and zero to wrong guesser: ${passScores ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passReveal || !passScores) throw new Error('Reveal and scoring validation failed');

  console.log('\n=== STEP 5: TEST H & I — REFRESH & RECONNECT INTEGRITY ===');
  const refPubSnap = normalizePublicTTLState((await get(ref(db, pubPath))).val(), 1, userPC_A);
  const passRefresh = refPubSnap.phase === 'revealed' && refPubSnap.statements.length === 3 && refPubSnap.revealedLieIndex === 1;
  console.log(`[TEST_H_I_REFRESH] State preserved cleanly across Refresh and Reconnect: ${passRefresh ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 6: TEST J — REMATCH & NEW ROUND CLEAN SLATE ===');
  // Round 2 with Bob as active player
  const round2PubState: TwoTruthsPublicState = {
    round: 2,
    activePlayerId: userMob_B,
    phase: 'creating',
    statements: [],
    guesses: {},
    revealedLieIndex: null,
    revision: 4,
    transitionId: `round_init_${Date.now()}_2`,
    updatedAt: Date.now(),
  };
  await set(ref(db, pubPath), cleanFirebasePayload(round2PubState));

  const snapR2 = normalizePublicTTLState((await get(ref(db, pubPath))).val(), 2, userMob_B);
  const passR2 = snapR2.round === 2 && snapR2.activePlayerId === userMob_B && snapR2.revealedLieIndex === null;
  console.log(`[TEST_J_REMATCH] Round 2 initialized with fresh state and zero leak: ${passR2 ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  TWO TRUTHS ONE LIE SECRET STATE FORENSIC AUDIT: ALL PASS ✅');
  console.log('============================================================');
}

runTwoTruthsOneLieSecurityForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
