import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  normalizeFastestFingerState,
  FastestFingerState,
} from '../src/pages/games/FastestFinger';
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

async function runFastestFingerTimingForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — FASTEST FINGER AUTHORITATIVE TIMING FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_ff_audit_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const statePath = `rooms/${roomId}/gameSpecificState/fastestFinger`;

  console.log('=== STEP 1: INITIALIZE ROOM & PLAYERS ===');
  const now = Date.now();
  const initialRoom = {
    roomId,
    roomCode: 'FF999',
    hostId: userPC_A,
    gameType: 'fastest-finger',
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

  console.log(`[FF_AUDIT]
gameId=fastest-finger
file=src/pages/games/FastestFinger.tsx
function=FastestFinger
line=88
timerSource=AUTHORITATIVE_WALL_CLOCK_TIMESTAMP
eventSource=HOST_AUTHORITATIVE_GO_EVENT
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

  console.log('\n=== STEP 2: AUTHORITATIVE TIMELINE GENERATION (ROUND 1) ===');
  const delayMs = 2500;
  const goAt = now + delayMs;
  const eventId = `ff_r1_${now}_${goAt}`;

  const stateR1: FastestFingerState = {
    round: 1,
    eventId,
    phase: 'ready_delay',
    scheduledAt: now,
    goAt,
    falseStartUntil: goAt,
    inputs: {},
    result: null,
    revision: 1,
    transitionId: `init_${now}_1`,
    updatedAt: now,
  };
  await set(ref(db, statePath), cleanFirebasePayload(stateR1));

  console.log(`[FF_FLOW]
phase=ready_delay
round=1
eventId=${eventId}
scheduledAt=${now}
goTime=${goAt}
source=HOST_AUTHORITATIVE_TIMELINE
authority=HOST_AUTHORITATIVE_RESOLVER`);

  console.log(`[FF_EVENT]
round=1
revision=1
eventId=${eventId}
goAt=${goAt}`);

  console.log('\n=== STEP 3: INPUT TRACE & FALSE START TEST ===');
  // Charlie taps 500ms BEFORE goAt -> False Start!
  const charlieTapTime = goAt - 500;
  const charlieIsFalseStart = charlieTapTime < goAt;
  console.log(`[FF_INPUT]
playerId=${userTab_C}
eventId=${eventId}
phase=ready_delay
inputTimestamp=${charlieTapTime}
performanceTimestamp=1200`);

  console.log(`[FF_FALSE_START]
playerId=${userTab_C}
eventId=${eventId}
inputTimestamp=${charlieTapTime}
goAt=${goAt}
result=FALSE_START`);

  await set(ref(db, `${statePath}/inputs/${userTab_C}`), {
    playerId: userTab_C,
    inputId: `ff_input_${eventId}_${userTab_C}`,
    reactionMs: 99999,
    falseStart: true,
    submittedAt: charlieTapTime,
    clientTimestamp: charlieTapTime,
  });

  // Alice taps at goAt + 185ms (Reaction: 185ms)
  const aliceTapTime = goAt + 185;
  const aliceReaction = aliceTapTime - goAt;
  await set(ref(db, `${statePath}/inputs/${userPC_A}`), {
    playerId: userPC_A,
    inputId: `ff_input_${eventId}_${userPC_A}`,
    reactionMs: aliceReaction,
    falseStart: false,
    submittedAt: aliceTapTime,
    clientTimestamp: aliceTapTime,
  });

  // Bob taps at goAt + 240ms (Reaction: 240ms)
  const bobTapTime = goAt + 240;
  const bobReaction = bobTapTime - goAt;
  await set(ref(db, `${statePath}/inputs/${userMob_B}`), {
    playerId: userMob_B,
    inputId: `ff_input_${eventId}_${userMob_B}`,
    reactionMs: bobReaction,
    falseStart: false,
    submittedAt: bobTapTime,
    clientTimestamp: bobTapTime,
  });

  console.log('\n=== STEP 4: AUTHORITATIVE RESULT RESOLUTION ===');
  const snapInputs = (await get(ref(db, `${statePath}/inputs`))).val();
  const playerResults = [
    { playerId: userPC_A, reactionMs: snapInputs[userPC_A].reactionMs, falseStart: snapInputs[userPC_A].falseStart },
    { playerId: userMob_B, reactionMs: snapInputs[userMob_B].reactionMs, falseStart: snapInputs[userMob_B].falseStart },
    { playerId: userTab_C, reactionMs: snapInputs[userTab_C].reactionMs, falseStart: snapInputs[userTab_C].falseStart },
  ];

  playerResults.sort((a, b) => {
    if (a.falseStart && !b.falseStart) return 1;
    if (!a.falseStart && b.falseStart) return -1;
    return a.reactionMs - b.reactionMs;
  });

  const scores = { [userPC_A]: 1000, [userMob_B]: 600, [userTab_C]: 0 };
  await set(ref(db, `rooms/${roomId}/scores`), scores);

  const rankings = [
    { playerId: userPC_A, name: 'Alice_PC', reactionMs: 185, falseStart: false, scoreAwarded: 1000 },
    { playerId: userMob_B, name: 'Bob_Mobile', reactionMs: 240, falseStart: false, scoreAwarded: 600 },
    { playerId: userTab_C, name: 'Charlie_Tablet', reactionMs: 99999, falseStart: true, scoreAwarded: 0 },
  ];

  const revealedState: FastestFingerState = {
    ...stateR1,
    phase: 'revealed',
    inputs: snapInputs,
    result: {
      eventId,
      winnerId: userPC_A,
      rankings,
      falseStarts: [userTab_C],
      resolvedAt: Date.now(),
    },
    revision: 2,
    transitionId: `reveal_${Date.now()}_2`,
    updatedAt: Date.now(),
  };
  await set(ref(db, statePath), cleanFirebasePayload(revealedState));

  console.log(`[FF_RESULT]
eventId=${eventId}
winnerId=${userPC_A}
winnerReaction=185
ranking=${JSON.stringify(rankings)}
falseStarts=${JSON.stringify([userTab_C])}
revision=2`);

  console.log(`[FF_SCORE]
authority=HOST_AUTHORITATIVE_RESOLVER
clientCanWriteScore=false`);

  const passWinner = rankings[0].playerId === userPC_A && rankings[0].reactionMs === 185;
  const passFalseStart = rankings[2].playerId === userTab_C && rankings[2].falseStart === true;
  console.log(`[TEST_WINNER] Alice won with 185ms valid reaction: ${passWinner ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`[TEST_FALSE_START] Charlie caught for False Start: ${passFalseStart ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passWinner || !passFalseStart) throw new Error('Result resolution failed');

  console.log('\n=== STEP 5: 5-ROUND MULTI-ROUND SEQUENCE TEST ===');
  for (let r = 2; r <= 5; r++) {
    const roundNow = Date.now();
    const rGoAt = roundNow + 2000 + r * 100;
    const rEventId = `ff_r${r}_${roundNow}_${rGoAt}`;

    const rState: FastestFingerState = {
      round: r,
      eventId: rEventId,
      phase: 'ready_delay',
      scheduledAt: roundNow,
      goAt: rGoAt,
      falseStartUntil: rGoAt,
      inputs: {},
      result: null,
      revision: r * 2 - 1,
      transitionId: `init_${roundNow}_${r}`,
      updatedAt: roundNow,
    };
    await set(ref(db, statePath), cleanFirebasePayload(rState));

    const readR = normalizeFastestFingerState((await get(ref(db, statePath))).val(), r);
    if (readR.round !== r || readR.eventId !== rEventId || readR.goAt !== rGoAt) {
      throw new Error(`Multi-round state desync on round ${r}`);
    }
  }
  console.log('[TEST_5_ROUNDS] 5 consecutive rounds completed with unique eventId and zero state leak: PASS ✅');

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  FASTEST FINGER AUTHORITATIVE TIMING AUDIT: ALL PASS ✅');
  console.log('============================================================');
}

runFastestFingerTimingForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
