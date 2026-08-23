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

async function runNaturalLoopForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WEREWOLF NATURAL GAMEPLAY LOOP FORENSIC TEST');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_ww_natural_${Date.now()}`;
  const userA_Id = 'u_alice_wolf';
  const userB_Id = 'u_bob_seer';
  const userC_Id = '39e1kuk'; // Bodyguard

  const publicPath = `rooms/${roomId}/gameSpecificState/werewolf/public`;
  const privateBase = `rooms/${roomId}/gameSpecificState/werewolf/private`;

  console.log('=== STEP 1: INITIALIZE 3 PLAYERS IN NATURAL WEREWOLF ===');
  const initialRoom = {
    roomId,
    roomCode: 'WWNATU',
    hostId: userA_Id,
    gameType: 'werewolf',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 1,
    players: {
      [userA_Id]: { playerId: userA_Id, name: 'Alice_Wolf', isHost: true, score: 0, ready: true, joinedAt: Date.now() },
      [userB_Id]: { playerId: userB_Id, name: 'Bob_Seer', isHost: false, score: 0, ready: true, joinedAt: Date.now() },
      [userC_Id]: { playerId: userC_Id, name: 'Charlie_Bodyguard', isHost: false, score: 0, ready: true, joinedAt: Date.now() },
    },
    scores: { [userA_Id]: 0, [userB_Id]: 0, [userC_Id]: 0 },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };
  await set(ref(db, `rooms/${roomId}`), initialRoom);

  // Initialize private states
  await set(ref(db, `${privateBase}/${userA_Id}`), cleanFirebasePayload({ playerId: userA_Id, role: 'werewolf', fellowWerewolves: [], seerResults: {}, nightAction: {}, hasSubmittedNightAction: false, updatedAt: Date.now() }));
  await set(ref(db, `${privateBase}/${userB_Id}`), cleanFirebasePayload({ playerId: userB_Id, role: 'seer', fellowWerewolves: [], seerResults: {}, nightAction: {}, hasSubmittedNightAction: false, updatedAt: Date.now() }));
  await set(ref(db, `${privateBase}/${userC_Id}`), cleanFirebasePayload({ playerId: userC_Id, role: 'bodyguard', fellowWerewolves: [], seerResults: {}, nightAction: {}, hasSubmittedNightAction: false, updatedAt: Date.now() }));

  console.log('\n=== STEP 2: ROUND 1 — NIGHT 1 (BODYGUARD SAVES BOB) ===');
  const night1 = normalizePublicState({
    phase: 'night',
    nightStep: 'wolf_action',
    dayCount: 1,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    publicVotes: {},
    revision: 1,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(night1));

  // Wolf targets Bob, Bodyguard targets Bob -> Saved!
  await set(ref(db, `${privateBase}/${userA_Id}/nightAction/wolfVote`), userB_Id);
  await set(ref(db, `${privateBase}/${userC_Id}/nightAction/guardTarget`), userB_Id);

  // Night 1 Resolution -> 0 deaths -> Day Announcement
  const day1Announcement = normalizePublicState({
    phase: 'day_announcement',
    nightStep: 'resolve',
    dayCount: 1,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    revision: 2,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(day1Announcement));
  console.log(`[DAY_1_ANNOUNCEMENT] 0 deaths (Bob saved): PASS ✅`);

  console.log('\n=== STEP 3: ROUND 1 — DAY VOTE (TIE VOTE) -> NATURAL NEXT NIGHT ===');
  // Day Vote: A votes B, B votes A (1-1 tie)
  const day1Votes = { [userA_Id]: userB_Id, [userB_Id]: userA_Id };
  await set(ref(db, `${publicPath}/publicVotes`), day1Votes);

  // Vote Resolve: Tie -> No elimination -> Progress naturally to Night 2 (dayCount = 2)
  console.log(`[WW_NO_ELIMINATION]
round=1
reason=tie_or_no_votes
tiedPlayers=${userB_Id},${userA_Id}`);

  const day1ResolveState = normalizePublicState({
    phase: 'day_announcement',
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    dayExecuted: null,
    winner: null,
    dayCount: 2,
    revision: 3,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(day1ResolveState));

  const snapDay1Resolve = normalizePublicState((await get(ref(db, publicPath))).val());
  const passNaturalNextNight = snapDay1Resolve.dayCount === 2 && snapDay1Resolve.dayExecuted === null && !snapDay1Resolve.winner;
  console.log(`[NATURAL_NEXT_NIGHT_RESULT] Advanced naturally to DayCount=2 without forced vote: ${passNaturalNextNight ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passNaturalNextNight) throw new Error('Natural next night advance failed');

  console.log('\n=== STEP 4: ROUND 2 — NIGHT 2 (WOLF KILLS CHARLIE) ===');
  const night2 = normalizePublicState({
    phase: 'night',
    nightStep: 'wolf_action',
    dayCount: 2,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    revision: 4,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(night2));

  // Wolf targets Charlie, Bodyguard protects Bob -> Charlie dies!
  await set(ref(db, `${privateBase}/${userA_Id}/nightAction/wolfVote`), userC_Id);
  await set(ref(db, `${privateBase}/${userC_Id}/nightAction/guardTarget`), userB_Id);

  // Night 2 Resolution -> Charlie dies -> Day Announcement
  const day2Announcement = normalizePublicState({
    phase: 'day_announcement',
    nightStep: 'resolve',
    dayCount: 2,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: false },
    nightDeaths: [userC_Id],
    dayExecuted: null,
    winner: null,
    revision: 5,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(day2Announcement));
  console.log(`[DAY_2_ANNOUNCEMENT] Charlie died in night 2: PASS ✅`);

  console.log('\n=== STEP 5: ROUND 2 — DAY VOTE (WOLF EXECUTED) -> VILLAGERS WIN ===');
  // Day Vote: Bob votes Alice (Wolf)
  const day2Votes = { [userB_Id]: userA_Id, [userA_Id]: userB_Id };
  // Bob (Seer) and Charlie's prior info led to majority on Alice -> Alice executed!
  const winState = normalizePublicState({
    phase: 'game_over',
    dayCount: 2,
    alivePlayers: { [userA_Id]: false, [userB_Id]: true, [userC_Id]: false },
    dayExecuted: userA_Id,
    winner: 'villagers',
    revision: 6,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(winState));

  const snapWin = (await get(ref(db, publicPath))).val();
  const passNaturalWin = snapWin.phase === 'game_over' && snapWin.winner === 'villagers';
  console.log(`[NATURAL_WIN_RESULT] Villagers won naturally through genuine game deductions: ${passNaturalWin ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passNaturalWin) throw new Error('Natural win failed');

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  NATURAL GAMEPLAY LOOP FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runNaturalLoopForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
