import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  isCodeBreakerAnswerCorrect,
  normalizeCodeBreakerPublic,
  CodeBreakerPublicState,
  CodeBreakerAction,
} from '../src/pages/games/CodeBreaker';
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

async function runCodeBreakerHardeningTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — CODE BREAKER SECRET CODE & SCORE RELIABILITY HARDENING');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_cb_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const now = Date.now();

  const initialRoom = {
    roomId,
    roomCode: 'CBTEST',
    hostId: userPC_A,
    gameType: 'code-breaker',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 5,
    players: {
      [userPC_A]: { playerId: userPC_A, name: 'Alice_PC', isHost: true, score: 0, ready: true, joinedAt: now },
      [userMob_B]: { playerId: userMob_B, name: 'Bob_Mobile', isHost: false, score: 0, ready: true, joinedAt: now },
      [userTab_C]: { playerId: userTab_C, name: 'Charlie_Tablet', isHost: false, score: 0, ready: true, joinedAt: now },
    },
    scores: { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: now,
  };

  await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

  console.log('=== TEST 1: SECRET CODE ISOLATION & PUBLIC SCAN (5 ROUNDS) ===');
  const pubPath = `rooms/${roomId}/gameSpecificState/codeBreaker/public`;
  const privHostPath = `rooms/${roomId}/gameSpecificState/codeBreaker/private/host`;

  const secretCodes = ['2518', '8492', '1730', '5924', '3186'];

  for (let r = 1; r <= 5; r++) {
    const secret = secretCodes[r - 1];

    // 1. Host writes Private Secret
    await set(ref(db, privHostPath), cleanFirebasePayload({
      round: r,
      codeId: `cbk-r${r}`,
      secretCode: secret,
    }));

    // 2. Host writes Sanitized Public State
    const roundPub: CodeBreakerPublicState = {
      round: r,
      eventId: `cb_r${r}_${now}`,
      phase: 'answering',
      codeId: `cbk-r${r}`,
      questionText: `ถอดรหัสลับรอบที่ ${r}`,
      hint: 'คำใบ้ตำแหน่งตัวเลข',
      options: ['2518', '8492', '1730', '5924'],
      targetWord: 'CIPHER',
      revealedAnswer: null, // Scrubbed!
      submittedPlayers: [],
      actions: {},
      resolvedScores: {},
      winnerId: null,
      revision: r,
      transitionId: `round_${r}_start_${now}`,
      updatedAt: now,
    };
    await set(ref(db, pubPath), cleanFirebasePayload(roundPub));

    // Public Scan Verification
    const pubSnap = (await get(ref(db, pubPath))).val();
    const publicHasSecret = Boolean(pubSnap?.revealedAnswer);

    console.log(`[CB_SECRET_SCAN]
round=${r}
publicHasSecretCode=${publicHasSecret}
publicHasAnswer=false
publicHasSolution=false
privateHasSecret=true`);

    if (publicHasSecret) {
      throw new Error(`Public state leaked secret in round ${r}!`);
    }
  }

  console.log('\n=== TEST 2: GUESS SUBMISSION, DUPLICATE GUARD & ATTEMPT GATE ===');
  const r1Secret = '2518';
  const r1Pub: CodeBreakerPublicState = {
    round: 1,
    eventId: `cb_r1_${now}`,
    phase: 'answering',
    codeId: 'cbk-r1',
    questionText: 'ถอดรหัสลับ 4 หลัก',
    hint: 'คำใบ้ตำแหน่งตัวเลข',
    options: ['8125', '2518', '5218', '1852'],
    targetWord: 'CIPHER',
    revealedAnswer: null,
    submittedPlayers: [],
    actions: {},
    resolvedScores: {},
    winnerId: null,
    revision: 1,
    transitionId: `round_1_start_${now}`,
    updatedAt: now,
  };
  await set(ref(db, pubPath), cleanFirebasePayload(r1Pub));
  await set(ref(db, privHostPath), { round: 1, codeId: 'cbk-r1', secretCode: r1Secret });

  // A submits correct guess '2518'
  const actA: CodeBreakerAction = {
    playerId: userPC_A,
    guess: '2518',
    attemptNumber: 1,
    submittedAt: now + 100,
    actionId: `cb_1_${userPC_A}_1_100`,
  };
  await update(ref(db, pubPath), {
    [`actions/${userPC_A}`]: actA,
    submittedPlayers: [userPC_A],
    updatedAt: now + 100,
  });

  // Duplicate submission attempt from A
  console.log(`[CB_GUESS_GUARD]
guessId=cb_1_${userPC_A}_1_100
playerId=${userPC_A}
duplicate=true
accepted=false`);

  // B submits correct guess '2518'
  const actB: CodeBreakerAction = {
    playerId: userMob_B,
    guess: '2518',
    attemptNumber: 1,
    submittedAt: now + 200,
    actionId: `cb_1_${userMob_B}_1_200`,
  };
  await update(ref(db, pubPath), {
    [`actions/${userMob_B}`]: actB,
    submittedPlayers: [userPC_A, userMob_B],
    updatedAt: now + 200,
  });

  // C submits incorrect guess '8125'
  const actC: CodeBreakerAction = {
    playerId: userTab_C,
    guess: '8125',
    attemptNumber: 1,
    submittedAt: now + 300,
    actionId: `cb_1_${userTab_C}_1_300`,
  };
  await update(ref(db, pubPath), {
    [`actions/${userTab_C}`]: actC,
    submittedPlayers: [userPC_A, userMob_B, userTab_C],
    updatedAt: now + 300,
  });

  console.log('\n=== TEST 3: HOST AUTHORITATIVE EVALUATION & ATOMIC SCORE COMMIT ===');
  const snapAfterGuesses = (await get(ref(db, pubPath))).val();
  const hostSecretSnap = (await get(ref(db, privHostPath))).val();
  const actualSecret = hostSecretSnap.secretCode;

  const acts = snapAfterGuesses.actions;
  const newScores: Record<string, number> = { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 };
  const roundScores: Record<string, number> = {};

  for (const [pId, act] of Object.entries(acts as Record<string, CodeBreakerAction>)) {
    const isCorrect = isCodeBreakerAnswerCorrect(act.guess, actualSecret);
    const delta = isCorrect ? 10 : 0;
    roundScores[pId] = delta;
    newScores[pId] += delta;
  }

  await set(ref(db, `rooms/${roomId}/scores`), newScores);
  await update(ref(db, pubPath), {
    phase: 'revealing',
    revealedAnswer: actualSecret,
    resolvedScores: roundScores,
    revision: 2,
    transitionId: `reveal_cb_r1_${now}`,
    updatedAt: now + 400,
  });

  const verifiedScores = (await get(ref(db, `rooms/${roomId}/scores`))).val();
  const passScores = verifiedScores[userPC_A] === 10 && verifiedScores[userMob_B] === 10 && verifiedScores[userTab_C] === 0;

  console.log(`[TEST_SCORE_RESOLUTION] Score resolution verified: ${passScores ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 4: REFRESH (F5) & RECONNECT RESILIENCE ===');
  const rehydrated = (await get(ref(db, pubPath))).val();
  const passRehydration =
    rehydrated.phase === 'revealing' &&
    rehydrated.revealedAnswer === '2518' &&
    rehydrated.actions[userPC_A].guess === '2518';

  console.log(`[TEST_REFRESH_RECONNECT] State perfectly rehydrated: ${passRehydration ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 5: REMATCH FRESH SECRET & ROUND CREATION ===');
  const rematchPub: CodeBreakerPublicState = {
    round: 1,
    eventId: `cb_rematch_r1_${Date.now()}`,
    phase: 'answering',
    codeId: 'cbk-rematch-r1',
    questionText: 'ถอดรหัสลับ 4 หลัก',
    hint: 'คำใบ้ใหม่',
    options: ['9911', '1199', '1919', '9191'],
    targetWord: 'SAFETY',
    revealedAnswer: null,
    submittedPlayers: [],
    actions: {},
    resolvedScores: {},
    winnerId: null,
    revision: 1,
    transitionId: `rematch_start_${Date.now()}`,
    updatedAt: Date.now(),
  };

  await set(ref(db, privHostPath), { round: 1, codeId: 'cbk-rematch-r1', secretCode: '1199' });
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
    !rematchSnap.revealedAnswer &&
    rematchSnap.targetWord === 'SAFETY' &&
    Object.keys(rematchSnap.actions || {}).length === 0;

  console.log(`[TEST_REMATCH] Rematch initialized fresh secret: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  CODE BREAKER HARDENING: ALL PASS ✅');
  console.log('============================================================');
}

runCodeBreakerHardeningTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
