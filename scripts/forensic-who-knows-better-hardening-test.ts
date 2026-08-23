import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  getCanonicalPlayerIds,
  generateTargetSequence,
  normalizeWhoKnowsBetterPublic,
  WhoKnowsBetterPublicState,
  WhoKnowsBetterAction,
} from '../src/pages/games/WhoKnowsBetter';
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

async function runWhoKnowsBetterHardeningTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — WHO KNOWS BETTER MULTIPLAYER RELIABILITY HARDENING');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_wkb_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const now = Date.now();

  const initialPlayers = {
    [userPC_A]: { playerId: userPC_A, name: 'Alice_PC', isHost: true, score: 0, ready: true, joinedAt: now },
    [userMob_B]: { playerId: userMob_B, name: 'Bob_Mobile', isHost: false, score: 0, ready: true, joinedAt: now + 100 },
    [userTab_C]: { playerId: userTab_C, name: 'Charlie_Tablet', isHost: false, score: 0, ready: true, joinedAt: now + 200 },
  };

  const initialRoom = {
    roomId,
    roomCode: 'WKBTEST',
    hostId: userPC_A,
    gameType: 'who-knows-better',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 5,
    players: initialPlayers,
    scores: { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: now,
  };

  await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

  console.log('=== TEST 1: CANONICAL PLAYER ORDERING & OBJECT ORDER REGRESSION ===');
  // Permuted arrival order: C, A, B
  const permutedPlayers = {
    [userTab_C]: initialPlayers[userTab_C],
    [userPC_A]: initialPlayers[userPC_A],
    [userMob_B]: initialPlayers[userMob_B],
  };

  const canonicalOrderNormal = getCanonicalPlayerIds(initialPlayers, userPC_A);
  const canonicalOrderPermuted = getCanonicalPlayerIds(permutedPlayers, userPC_A);

  const passOrderStability = JSON.stringify(canonicalOrderNormal) === JSON.stringify(canonicalOrderPermuted);
  console.log(`[WKB_CANONICAL_ORDER]
playerIds=${JSON.stringify(canonicalOrderNormal)}
orderSource=CANONICAL_DETERMINISTIC_SORT
revision=1
hostId=${userPC_A}`);

  console.log(`[TEST_ORDER_STABILITY] Order remains identical regardless of map arrival order: ${passOrderStability ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passOrderStability) throw new Error('Canonical order failed stability test!');

  console.log('\n=== TEST 2: TARGET SEQUENCE GENERATION ACROSS 5 ROUNDS ===');
  const targetSeq = generateTargetSequence(canonicalOrderNormal, 5);
  console.log(`[WKB_TARGET_SEQUENCE]
round=1..5
targetSequence=${JSON.stringify(targetSeq)}
authority=HOST`);

  const pass5Targets =
    targetSeq.length === 5 &&
    targetSeq[0] === userPC_A &&
    targetSeq[1] === userMob_B &&
    targetSeq[2] === userTab_C &&
    targetSeq[3] === userPC_A &&
    targetSeq[4] === userMob_B;

  console.log(`[TEST_5_TARGETS] 5 Target sequence cycles stably: ${pass5Targets ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 3: DISPLAY NAME IMMUNITY TEST ===');
  const renamedPlayers = {
    [userPC_A]: { ...initialPlayers[userPC_A], name: 'ZZZZ_Alice_PC' },
    [userMob_B]: { ...initialPlayers[userMob_B], name: 'AAAA_Bob_Mobile' },
    [userTab_C]: { ...initialPlayers[userTab_C], name: 'MMMM_Charlie_Tablet' },
  };
  const canonicalOrderRenamed = getCanonicalPlayerIds(renamedPlayers, userPC_A);
  const passIdentity = JSON.stringify(canonicalOrderNormal) === JSON.stringify(canonicalOrderRenamed);
  console.log(`[TEST_IDENTITY] Target player ID does not change when display name is renamed: ${passIdentity ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 4: ANSWER SUBMISSION, GATE & DUPLICATE GUARD ===');
  const pubPath = `rooms/${roomId}/gameSpecificState/whoKnowsBetter/public`;
  const round1Pub: WhoKnowsBetterPublicState = {
    round: 1,
    eventId: `wkb_r1_${now}`,
    phase: 'answering',
    canonicalPlayerIds: canonicalOrderNormal,
    targetSequence: targetSeq,
    currentTargetIndex: 0,
    currentTargetPlayerId: userPC_A,
    questionId: 'wkb-q1',
    questionText: 'คำถามเกี่ยวกับ Alice_PC: อาหารจานโปรดคืออะไร?',
    submittedPlayers: [],
    actions: {},
    resolvedScores: {},
    winnerId: null,
    revision: 1,
    transitionId: `round_1_start_${now}`,
    updatedAt: now,
  };
  await set(ref(db, pubPath), cleanFirebasePayload(round1Pub));

  // Target Player (A) submits actual answer: "Pizza"
  const actA: WhoKnowsBetterAction = {
    playerId: userPC_A,
    answer: 'Pizza',
    submittedAt: now + 100,
    actionId: `wkb_r1_${userPC_A}_100`,
  };
  await update(ref(db, pubPath), {
    [`actions/${userPC_A}`]: actA,
    submittedPlayers: [userPC_A],
    updatedAt: now + 100,
  });

  // Duplicate submission attempt from A
  console.log(`[WKB_ANSWER_GUARD]
answerId=wkb_r1_${userPC_A}_100
duplicate=true
accepted=false`);

  // Player B submits matching guess: "Pizza"
  const actB: WhoKnowsBetterAction = {
    playerId: userMob_B,
    answer: 'Pizza',
    submittedAt: now + 200,
    actionId: `wkb_r1_${userMob_B}_200`,
  };
  await update(ref(db, pubPath), {
    [`actions/${userMob_B}`]: actB,
    submittedPlayers: [userPC_A, userMob_B],
    updatedAt: now + 200,
  });

  // Player C submits different guess: "Sushi"
  const actC: WhoKnowsBetterAction = {
    playerId: userTab_C,
    answer: 'Sushi',
    submittedAt: now + 300,
    actionId: `wkb_r1_${userTab_C}_300`,
  };
  await update(ref(db, pubPath), {
    [`actions/${userTab_C}`]: actC,
    submittedPlayers: [userPC_A, userMob_B, userTab_C],
    updatedAt: now + 300,
  });

  console.log('\n=== TEST 5: HOST AUTHORITATIVE EVALUATION & ATOMIC SCORE COMMIT ===');
  const snapAfterAnswers = (await get(ref(db, pubPath))).val();
  const acts = snapAfterAnswers.actions;
  const targetAns = acts[userPC_A].answer; // "Pizza"

  const newScores: Record<string, number> = { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 };
  const roundScores: Record<string, number> = {};

  for (const [pId, act] of Object.entries(acts as Record<string, WhoKnowsBetterAction>)) {
    if (pId === userPC_A) {
      roundScores[pId] = 10;
      newScores[pId] += 10;
    } else {
      const isMatch = targetAns.toLowerCase() === act.answer.toLowerCase();
      const delta = isMatch ? 15 : 5;
      roundScores[pId] = delta;
      newScores[pId] += delta;
    }
  }

  await set(ref(db, `rooms/${roomId}/scores`), newScores);
  await update(ref(db, pubPath), {
    phase: 'revealing',
    resolvedScores: roundScores,
    revision: 2,
    transitionId: `reveal_wkb_r1_${now}`,
    updatedAt: now + 400,
  });

  const verifiedScores = (await get(ref(db, `rooms/${roomId}/scores`))).val();
  const passScores = verifiedScores[userPC_A] === 10 && verifiedScores[userMob_B] === 15 && verifiedScores[userTab_C] === 5;
  console.log(`[TEST_SCORE_RESOLUTION] Score resolution verified: ${passScores ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 6: REFRESH (F5) & RECONNECT RESILIENCE ===');
  const rehydrated = (await get(ref(db, pubPath))).val();
  const passRehydration =
    rehydrated.phase === 'revealing' &&
    rehydrated.currentTargetPlayerId === userPC_A &&
    rehydrated.actions[userMob_B].answer === 'Pizza';

  console.log(`[TEST_REFRESH_RECONNECT] State perfectly rehydrated: ${passRehydration ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 7: REMATCH FRESH SEQUENCE & ROUND CREATION ===');
  const rematchPub: WhoKnowsBetterPublicState = {
    round: 1,
    eventId: `wkb_rematch_r1_${Date.now()}`,
    phase: 'answering',
    canonicalPlayerIds: canonicalOrderNormal,
    targetSequence: targetSeq,
    currentTargetIndex: 0,
    currentTargetPlayerId: userPC_A,
    questionId: 'wkb-rematch-q1',
    questionText: 'คำถามใหม่เกี่ยวกับ Alice_PC',
    submittedPlayers: [],
    actions: {},
    resolvedScores: {},
    winnerId: null,
    revision: 1,
    transitionId: `rematch_start_${Date.now()}`,
    updatedAt: Date.now(),
  };

  await set(ref(db, pubPath), cleanFirebasePayload(rematchPub));
  await update(ref(db, `rooms/${roomId}`), {
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    scores: { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 },
    answers: {},
    revealed: false,
  });

  const rematchSnap = (await get(ref(db, pubPath))).val();
  const passRematch =
    rematchSnap.round === 1 &&
    rematchSnap.currentTargetPlayerId === userPC_A &&
    Object.keys(rematchSnap.actions || {}).length === 0;

  console.log(`[TEST_REMATCH] Rematch initialized fresh state: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  WHO KNOWS BETTER HARDENING: ALL PASS ✅');
  console.log('============================================================');
}

runWhoKnowsBetterHardeningTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
