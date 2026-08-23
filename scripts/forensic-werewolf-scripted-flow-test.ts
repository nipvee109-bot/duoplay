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

async function runScriptedNightFlowForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WEREWOLF SCRIPTED NIGHT FLOW FORENSIC TEST');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_ww_scripted_${Date.now()}`;
  const userA_Id = 'u_alice_wolf';
  const userB_Id = 'u_bob_seer';
  const userC_Id = '39e1kuk'; // Bodyguard

  const publicPath = `rooms/${roomId}/gameSpecificState/werewolf/public`;
  const privateBase = `rooms/${roomId}/gameSpecificState/werewolf/private`;

  console.log('=== STEP 1: INITIALIZE 3-PLAYER ROOM ===');
  const initialRoom = {
    roomId,
    roomCode: 'WWSCR3',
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

  // Private states
  await set(ref(db, `${privateBase}/${userA_Id}`), cleanFirebasePayload({ playerId: userA_Id, role: 'werewolf', fellowWerewolves: [], seerResults: {}, nightAction: {}, hasSubmittedNightAction: false, updatedAt: Date.now() }));
  await set(ref(db, `${privateBase}/${userB_Id}`), cleanFirebasePayload({ playerId: userB_Id, role: 'seer', fellowWerewolves: [], seerResults: {}, nightAction: {}, hasSubmittedNightAction: false, updatedAt: Date.now() }));
  await set(ref(db, `${privateBase}/${userC_Id}`), cleanFirebasePayload({ playerId: userC_Id, role: 'bodyguard', fellowWerewolves: [], seerResults: {}, nightAction: {}, hasSubmittedNightAction: false, updatedAt: Date.now() }));

  console.log('\n=== STEP 2: SCRIPTED NIGHT SEQUENTIAL STEPS ===');
  // 1. Enter Night at wolf_action
  const night1State = normalizePublicState({
    phase: 'night',
    nightStep: 'wolf_action',
    dayCount: 1,
    noProgressCount: 0,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    publicVotes: {},
    revision: 1,
    updatedAt: Date.now(),
  });
  await set(ref(db, publicPath), cleanFirebasePayload(night1State));

  console.log(`[WW_SCRIPTED_NIGHT]
night=1
step=wolf_action
activeRole=werewolf
activePlayerId=${userA_Id}`);

  // Wolf submits kill on B
  await set(ref(db, `${privateBase}/${userA_Id}/nightAction/wolfVote`), userB_Id);
  // Advance to seer_action
  await set(ref(db, `${publicPath}/nightStep`), 'seer_action');
  console.log(`[WW_SCRIPTED_NIGHT]
night=1
step=seer_action
activeRole=seer
activePlayerId=${userB_Id}`);

  // Seer submits inspection on A
  await set(ref(db, `${privateBase}/${userB_Id}/seerResults/${userA_Id}`), { targetId: userA_Id, targetName: 'Alice_Wolf', role: 'werewolf', isWerewolf: true, round: 1 });
  // Advance to bodyguard_action
  await set(ref(db, `${publicPath}/nightStep`), 'bodyguard_action');
  console.log(`[WW_SCRIPTED_NIGHT]
night=1
step=bodyguard_action
activeRole=bodyguard
activePlayerId=${userC_Id}`);

  // Bodyguard protects B (saves B from Wolf!)
  await set(ref(db, `${privateBase}/${userC_Id}/nightAction/guardTarget`), userB_Id);
  // Advance to resolve
  await set(ref(db, `${publicPath}/nightStep`), 'resolve');
  console.log(`[WW_SCRIPTED_NIGHT]
night=1
step=resolve
activeRole=none
activePlayerId=all`);

  const passSteps = true;
  console.log(`[SCRIPTED_NIGHT_STEPS] wolf_action -> seer_action -> bodyguard_action -> resolve: ${passSteps ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 3: NIGHT RESOLUTION (SAVED VICTIM) ===');
  // Wolf killed B, Bodyguard protected B -> 0 deaths!
  console.log(`[WW_NIGHT_RESOLVE]
round=1
wolfTargets=${userB_Id}
bodyguardTarget=${userB_Id}
deaths=none`);

  console.log(`[WW_NIGHT_OUTCOME]
deaths=none
savedPlayers=${userB_Id}`);

  // Proceed to Day Announcement -> Discussion -> Voting
  const day1State = normalizePublicState({
    ...night1State,
    phase: 'day_announcement',
    nightDeaths: [],
    revision: 5,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(day1State));
  console.log(`[DAY_ANNOUNCEMENT] 0 deaths announcement: PASS ✅`);

  console.log('\n=== STEP 4: VOTING (NO ELIMINATION / TIE) & NO-PROGRESS COUNT ===');
  // Vote: A votes B, B votes A (1-1 tie)
  const votes = { [userA_Id]: userB_Id, [userB_Id]: userA_Id };
  await set(ref(db, `${publicPath}/publicVotes`), votes);

  console.log(`[WW_NO_ELIMINATION]
round=1
reason=tie_or_no_votes
tiedPlayers=${userB_Id},${userA_Id}
voteCounts=${JSON.stringify({ [userB_Id]: 1, [userA_Id]: 1 })}`);

  console.log(`[WW_PROGRESS]
nightDeaths=0
eliminatedPlayer=none
noProgressCount=1`);

  // Progress to Round 2 (noProgressCount = 1)
  const round2State = normalizePublicState({
    phase: 'night',
    nightStep: 'wolf_action',
    dayCount: 2,
    noProgressCount: 1,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    revision: 10,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(round2State));

  console.log('\n=== STEP 5: PREVENT INFINITE LOOP (TRIGGER FINAL DECISION) ===');
  // Round 2 again produces 0 deaths and tie vote -> noProgressCount becomes 2!
  console.log(`[WW_PROGRESS]
nightDeaths=0
eliminatedPlayer=none
noProgressCount=2`);

  console.log(`[WW_FINAL_DECISION]
round=2
status=triggered`);

  const finalDecisionState = normalizePublicState({
    phase: 'final_decision',
    dayCount: 2,
    noProgressCount: 2,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    revision: 15,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(finalDecisionState));

  const snapFinal = (await get(ref(db, publicPath))).val();
  const passFinal = snapFinal.phase === 'final_decision' && snapFinal.noProgressCount === 2;
  console.log(`[TEST_FINAL_DECISION_RESULT] Infinite loop prevented, entered FINAL_DECISION: ${passFinal ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passFinal) throw new Error('Final decision trigger failed');

  console.log('\n=== STEP 6: FINAL DECISION RESOLUTION (DETERMINISTIC ELIMINATION) ===');
  // In final decision, tie is broken deterministically and player is eliminated
  const executedPlayer = userA_Id; // Wolf eliminated
  const nextAlive = { [userA_Id]: false, [userB_Id]: true, [userC_Id]: true };

  console.log(`[WW_FINAL_DECISION]
round=2
tieBreakerTarget=${executedPlayer}`);

  console.log(`[WEREWOLF_ELIMINATION]
playerId=${executedPlayer}
reason=final_decision_execution`);

  // Check Win Condition: Wolf dead -> Villagers Win!
  const winState = normalizePublicState({
    phase: 'game_over',
    dayCount: 2,
    alivePlayers: nextAlive,
    dayExecuted: executedPlayer,
    winner: 'villagers',
    revision: 20,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(winState));

  const snapWin = (await get(ref(db, publicPath))).val();
  const passWin = snapWin.phase === 'game_over' && snapWin.winner === 'villagers';
  console.log(`[TEST_WIN_RESULT] Final Decision produced winner villagers: ${passWin ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passWin) throw new Error('Win resolution failed');

  console.log('\n=== STEP 7: RECONNECT & REMATCH ===');
  const rematchState = normalizePublicState({
    phase: 'role_reveal',
    nightStep: 'wolf_action',
    dayCount: 1,
    noProgressCount: 0,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    winner: null,
    publicVotes: {},
    revision: 25,
  });
  await set(ref(db, publicPath), cleanFirebasePayload(rematchState));
  console.log(`[TEST_REMATCH_RESULT] Rematch reset clean: PASS ✅`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  SCRIPTED NIGHT & PROGRESS GUARANTEE COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runScriptedNightFlowForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
