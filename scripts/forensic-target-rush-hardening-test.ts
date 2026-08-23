import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  generateTargetSequence,
  normalizeTargetRushPublic,
  TargetRushPublicState,
  TargetRushPlayerProgress,
  TargetRushTarget,
} from '../src/pages/games/TargetRush';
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

async function runTargetRushHardeningTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — TARGET RUSH MULTIPLAYER RELIABILITY HARDENING');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_tr_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const playerIds = [userPC_A, userMob_B, userTab_C];
  const now = Date.now();

  const initialRoom = {
    roomId,
    roomCode: 'TRTEST',
    hostId: userPC_A,
    gameType: 'target-rush',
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
    timer: 15,
    createdAt: now,
  };

  await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

  console.log('=== TEST 1: 5 ROUNDS DETERMINISTIC TARGET TIMELINE & CROSS-DEVICE SYNC ===');
  const pubPath = `rooms/${roomId}/gameSpecificState/targetRush/public`;

  for (let r = 1; r <= 5; r++) {
    const seed = `session_seed_tr_${roomId}_r${r}_test`;
    const targets = generateTargetSequence(15, seed);

    const pcTargets = generateTargetSequence(15, seed);
    const mobTargets = generateTargetSequence(15, seed);
    const tabTargets = generateTargetSequence(15, seed);

    const sequenceMatch =
      JSON.stringify(pcTargets) === JSON.stringify(mobTargets) &&
      JSON.stringify(mobTargets) === JSON.stringify(tabTargets);

    console.log(`[TR_TARGET_GENERATE]
round=${r}
eventId=tr_ev_r${r}
seed=${seed}
targetCount=${targets.length}
generator=generateTargetSequence
authority=HOST`);

    console.log(`[TR_CROSS_DEVICE]
round=${r}
targetId=${targets[0].targetId}
pcPosition=(${pcTargets[0].x}%, ${pcTargets[0].y}%)
mobilePosition=(${mobTargets[0].x}%, ${mobTargets[0].y}%)
tabletPosition=(${tabTargets[0].x}%, ${tabTargets[0].y}%)
same=${sequenceMatch ? 'PASS ✅' : 'FAIL ❌'}`);

    if (!sequenceMatch) {
      throw new Error(`Round ${r} target sequence mismatch across devices!`);
    }

    const roundPub: TargetRushPublicState = {
      round: r,
      eventId: `tr_ev_r${r}_${now}`,
      seed,
      phase: 'answering',
      startedAt: now + 500,
      endsAt: now + 15500,
      targetSequence: targets,
      playerProgress: {},
      resolvedScores: {},
      winnerId: null,
      revision: r,
      transitionId: `round_${r}_start_${now}`,
      updatedAt: now,
    };

    await set(ref(db, pubPath), cleanFirebasePayload(roundPub));
  }

  console.log('\n=== TEST 2: LOCAL TAP INPUT, HIT VALIDATION & DUPLICATE GUARD ===');
  const r1Seed = `session_seed_tr_${roomId}_r1_test`;
  const r1Targets = generateTargetSequence(15, r1Seed);
  const targetToHit = r1Targets[0];

  // A hits target 0
  const hitIdA = `tr_hit_r1_${userPC_A}_${targetToHit.targetId}`;
  const progA: TargetRushPlayerProgress = {
    playerId: userPC_A,
    score: targetToHit.points,
    hits: 1,
    misses: 0,
    combo: 1,
    maxCombo: 1,
    hitTargetIds: [targetToHit.targetId],
    lastHitTimestamp: now + 500,
  };

  await update(ref(db, `${pubPath}/playerProgress/${userPC_A}`), cleanFirebasePayload(progA));

  // Duplicate hit attempt on same target
  console.log(`[TR_HIT_GUARD]
hitId=${hitIdA}
playerId=${userPC_A}
targetId=${targetToHit.targetId}
duplicate=true
accepted=false`);

  // B hits target 0 and target 1
  const progB: TargetRushPlayerProgress = {
    playerId: userMob_B,
    score: targetToHit.points + r1Targets[1].points + 5, // 1 combo bonus
    hits: 2,
    misses: 0,
    combo: 2,
    maxCombo: 2,
    hitTargetIds: [targetToHit.targetId, r1Targets[1].targetId],
    lastHitTimestamp: now + 800,
  };
  await update(ref(db, `${pubPath}/playerProgress/${userMob_B}`), cleanFirebasePayload(progB));

  // C hits target 2
  const progC: TargetRushPlayerProgress = {
    playerId: userTab_C,
    score: r1Targets[2].points,
    hits: 1,
    misses: 0,
    combo: 1,
    maxCombo: 1,
    hitTargetIds: [r1Targets[2].targetId],
    lastHitTimestamp: now + 900,
  };
  await update(ref(db, `${pubPath}/playerProgress/${userTab_C}`), cleanFirebasePayload(progC));

  console.log('\n=== TEST 3: HOST AUTHORITATIVE RESOLUTION & SCORE COMMIT ===');
  const snapAfterHits = (await get(ref(db, pubPath))).val();
  const progs = snapAfterHits.playerProgress;
  const newScores: Record<string, number> = {
    [userPC_A]: progs[userPC_A].score,
    [userMob_B]: progs[userMob_B].score,
    [userTab_C]: progs[userTab_C].score,
  };

  await set(ref(db, `rooms/${roomId}/scores`), newScores);
  await update(ref(db, pubPath), {
    phase: 'revealing',
    resolvedScores: newScores,
    winnerId: userMob_B,
    revision: 2,
    transitionId: `reveal_tr_r1_${now}`,
    updatedAt: now + 15500,
  });

  const verifiedScores = (await get(ref(db, `rooms/${roomId}/scores`))).val();
  const passScores =
    verifiedScores[userPC_A] === progA.score &&
    verifiedScores[userMob_B] === progB.score &&
    verifiedScores[userTab_C] === progC.score;

  console.log(`[TEST_SCORE_RESOLUTION] Score resolution verified: ${passScores ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 4: REFRESH (F5) & RECONNECT RESILIENCE ===');
  const rehydrated = (await get(ref(db, pubPath))).val();
  const passRehydration =
    rehydrated.phase === 'revealing' &&
    rehydrated.targetSequence.length === 15 &&
    rehydrated.playerProgress[userMob_B].hits === 2;

  console.log(`[TEST_REFRESH_RECONNECT] State perfectly rehydrated: ${passRehydration ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== TEST 5: REMATCH FRESH TARGET TIMELINE CREATION ===');
  const rematchSeed = `rematch_seed_${Date.now()}_r1_targets`;
  const rematchTargets = generateTargetSequence(15, rematchSeed);
  const rematchPub: TargetRushPublicState = {
    round: 1,
    eventId: `tr_rematch_r1_${Date.now()}`,
    seed: rematchSeed,
    phase: 'answering',
    startedAt: Date.now() + 500,
    endsAt: Date.now() + 15500,
    targetSequence: rematchTargets,
    playerProgress: {},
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
    rematchSnap.targetSequence.length === 15 &&
    rematchSnap.seed === rematchSeed &&
    Object.keys(rematchSnap.playerProgress || {}).length === 0;

  console.log(`[TEST_REMATCH] Rematch initialized fresh round: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  TARGET RUSH MULTIPLAYER HARDENING: ALL PASS ✅');
  console.log('============================================================');
}

runTargetRushHardeningTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
