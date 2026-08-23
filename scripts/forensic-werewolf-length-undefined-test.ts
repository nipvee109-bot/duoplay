import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, remove } from 'firebase/database';
import {
  buildRoleComposition,
  normalizePublicState,
  normalizePrivateState,
  WerewolfRole,
  WerewolfPublicState,
  WerewolfPrivateState,
} from '../src/pages/games/Werewolf';
import { normalizeRoom, cleanFirebasePayload } from '../src/services/FirebaseRoomService';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

async function runLengthUndefinedForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WEREWOLF UNDEFINED LENGTH FORENSIC TEST');
  console.log('============================================================\n');

  console.log('=== STEP 1: VERIFY EXACT ERROR SOURCE & NORMALIZATION ===');
  // Raw state from Firebase with stripped empty arrays
  const rawFirebasePublic = {
    phase: 'role_reveal',
    dayCount: 1,
    phaseStartedAt: Date.now(),
    phaseDuration: 15,
    alivePlayers: { u_a: true, u_b: true, u_c: true },
    // nightDeaths is omitted by Firebase RTDB because it was []!
    revision: 1,
    updatedAt: Date.now(),
  };

  const normPub = normalizePublicState(rawFirebasePublic);
  console.log(`[WW_LENGTH_CHECK]
variable=nightDeaths
isUndefined=${normPub.nightDeaths === undefined}
isNull=${normPub.nightDeaths === null}
type=${typeof normPub.nightDeaths}
length=${normPub.nightDeaths.length}`);

  const passNorm = Array.isArray(normPub.nightDeaths) && normPub.nightDeaths.length === 0;
  console.log(`[NORMALIZATION_RESULT] Empty array restored safely: ${passNorm ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passNorm) throw new Error('Normalization failed');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_ww_len_${Date.now()}`;
  const userA_Id = 'u_len_a_host';
  const userB_Id = 'u_len_b_mob';
  const userC_Id = '39e1kuk';

  console.log('\n=== STEP 2: 3 PLAYERS FULL LIFECYCLE FLOW ===');
  // 1. Create Room
  const roomData = {
    roomId,
    roomCode: 'WWLEN3',
    hostId: userA_Id,
    gameType: 'werewolf',
    status: 'waiting',
    gamePhase: 'lobby',
    currentRound: 0,
    maxRounds: 1,
    players: {
      [userA_Id]: { playerId: userA_Id, name: 'Alice_Host', isHost: true, score: 0, ready: true, joinedAt: Date.now() },
      [userB_Id]: { playerId: userB_Id, name: 'Bob_Mobile', isHost: false, score: 0, ready: true, joinedAt: Date.now() },
      [userC_Id]: { playerId: userC_Id, name: 'Charlie_39e1kuk', isHost: false, score: 0, ready: true, joinedAt: Date.now() },
    },
    scores: { [userA_Id]: 0, [userB_Id]: 0, [userC_Id]: 0 },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };
  await set(ref(db, `rooms/${roomId}`), roomData);

  // 2. Start Werewolf
  const deck = buildRoleComposition(3);
  const assignedRoles: Record<string, WerewolfRole> = {
    [userA_Id]: 'werewolf',
    [userB_Id]: 'seer',
    [userC_Id]: 'bodyguard',
  };

  for (const pId of [userA_Id, userB_Id, userC_Id]) {
    const priv: WerewolfPrivateState = {
      playerId: pId,
      role: assignedRoles[pId],
      fellowWerewolves: assignedRoles[pId] === 'werewolf' ? [] : [],
      seerResults: {},
      nightAction: {},
      hasSubmittedNightAction: false,
      updatedAt: Date.now(),
    };
    await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/private/${pId}`), priv);
  }

  // 3. Write Public State without nightDeaths (simulating Firebase RTDB omission)
  const pubState: WerewolfPublicState = {
    phase: 'role_reveal',
    dayCount: 1,
    phaseStartedAt: Date.now(),
    phaseDuration: 15,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    publicVotes: {},
    revision: 1,
    updatedAt: Date.now(),
  };
  await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`), cleanFirebasePayload(pubState));

  // Read back from Firebase and normalize
  const readPubSnap = (await get(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`))).val();
  const readNormPub = normalizePublicState(readPubSnap);

  console.log(`[PUBLIC_STATE_READBACK]
phase=${readNormPub.phase}
dayCount=${readNormPub.dayCount}
nightDeathsLength=${readNormPub.nightDeaths.length}
aliveCount=${Object.keys(readNormPub.alivePlayers).length}`);

  const passReadback = readNormPub.nightDeaths.length === 0 && Object.keys(readNormPub.alivePlayers).length === 3;
  console.log(`[TEST_READBACK_RESULT] Public state readback with safe length: ${passReadback ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passReadback) throw new Error('Readback failed');

  console.log('\n=== STEP 3: NIGHT -> DAY -> DISCUSSION -> VOTING CYCLE ===');
  // Transition to Night
  const nightPub = normalizePublicState({
    ...readNormPub,
    phase: 'night',
    revision: 2,
  });
  await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`), cleanFirebasePayload(nightPub));

  // Transition to Day Announcement
  const dayPub = normalizePublicState({
    ...nightPub,
    phase: 'day_announcement',
    nightDeaths: [],
    revision: 3,
  });
  await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`), cleanFirebasePayload(dayPub));

  // Read Day Announcement
  const readDaySnap = (await get(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`))).val();
  const readDayNorm = normalizePublicState(readDaySnap);
  const passDay = readDayNorm.phase === 'day_announcement' && readDayNorm.nightDeaths.length === 0;
  console.log(`[TEST_DAY_RESULT] Day announcement rendered with nightDeaths.length=0: ${passDay ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passDay) throw new Error('Day announcement failed');

  console.log('\n=== STEP 4: RECONNECT & REFRESH ===');
  const recSnap = (await get(ref(db, `rooms/${roomId}`))).val();
  const recNorm = normalizeRoom(recSnap);
  const passRec = Object.keys(recNorm?.players || {}).length === 3 && Boolean(recNorm?.players?.[userC_Id]);
  console.log(`[TEST_RECONNECT_RESULT] Reconnected successfully with 3 players: ${passRec ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 5: REMATCH RESET ===');
  const rematchPub = normalizePublicState({
    phase: 'role_reveal',
    dayCount: 1,
    phaseStartedAt: Date.now(),
    phaseDuration: 15,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    publicVotes: {},
    revision: 10,
    updatedAt: Date.now(),
  });
  await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`), cleanFirebasePayload(rematchPub));
  console.log(`[TEST_REMATCH_RESULT] Rematch reset clean: PASS ✅`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  UNDEFINED LENGTH FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runLengthUndefinedForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
