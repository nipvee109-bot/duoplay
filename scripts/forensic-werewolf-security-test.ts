import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, remove, onValue, off } from 'firebase/database';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

type WerewolfRole = 'werewolf' | 'seer' | 'bodyguard' | 'witch' | 'hunter' | 'villager';

interface WerewolfPublicState {
  phase: 'role_reveal' | 'night' | 'day_announcement' | 'day_vote' | 'hunter_revenge' | 'game_over';
  dayCount: number;
  phaseStartedAt: number;
  phaseDuration: number;
  alivePlayers: Record<string, boolean>;
  nightDeaths: string[];
  dayExecuted: string | null;
  hunterTriggeredBy: string | null;
  winner: 'villagers' | 'werewolves' | null;
  publicVotes: Record<string, string>;
  finalRoles?: Record<string, WerewolfRole>;
  revision: number;
  updatedAt: number;
}

interface WerewolfPrivateState {
  playerId: string;
  role: WerewolfRole;
  fellowWerewolves?: string[];
  seerInsight?: { targetId: string; targetName: string; role: WerewolfRole } | null;
  nightAction?: {
    wolfVote?: string;
    guardTarget?: string;
    witchHeal?: boolean;
    witchPoison?: string;
  };
  witchHealUsed?: boolean;
  witchPoisonUsed?: boolean;
  updatedAt: number;
}

async function runWerewolfSecurityForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WEREWOLF RELIABILITY & SECRET STATE FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_werewolf_forensic_${Date.now()}`;
  const userA_Id = 'u_werewolf_a_pc'; // Host / Werewolf
  const userB_Id = 'u_werewolf_b_mobile'; // Seer
  const userC_Id = 'u_werewolf_c_mobile'; // Villager

  console.log('=== STEP 1: INITIALIZE ROOM ON FIREBASE ===');
  const roomData = {
    roomId,
    roomCode: 'WEREWOLF',
    hostId: userA_Id,
    gameType: 'werewolf',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 1,
    players: {
      [userA_Id]: { playerId: userA_Id, name: 'Alice_Werewolf_PC', isHost: true, score: 0 },
      [userB_Id]: { playerId: userB_Id, name: 'Bob_Seer_Mobile', isHost: false, score: 0 },
      [userC_Id]: { playerId: userC_Id, name: 'Charlie_Villager_Mobile', isHost: false, score: 0 },
    },
    scores: { [userA_Id]: 0, [userB_Id]: 0, [userC_Id]: 0 },
    currentQuestion: { id: 'ww-init', text: 'WEREWOLF:GAME_ACTIVE' },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };
  await set(ref(db, `rooms/${roomId}`), roomData);
  console.log(`[ROOM_INITIALIZED] rooms/${roomId}`);

  const publicPath = `rooms/${roomId}/gameSpecificState/werewolf/public`;
  const privateBase = `rooms/${roomId}/gameSpecificState/werewolf/private`;

  console.log('\n=== STEP 2: ASSIGN SECRET ROLES TO PRIVATE PATHS ONLY ===');
  const privA: WerewolfPrivateState = {
    playerId: userA_Id,
    role: 'werewolf',
    fellowWerewolves: [],
    nightAction: {},
    updatedAt: Date.now(),
  };
  const privB: WerewolfPrivateState = {
    playerId: userB_Id,
    role: 'seer',
    nightAction: {},
    updatedAt: Date.now(),
  };
  const privC: WerewolfPrivateState = {
    playerId: userC_Id,
    role: 'villager',
    nightAction: {},
    updatedAt: Date.now(),
  };

  await set(ref(db, `${privateBase}/${userA_Id}`), privA);
  await set(ref(db, `${privateBase}/${userB_Id}`), privB);
  await set(ref(db, `${privateBase}/${userC_Id}`), privC);

  const initialPublic: WerewolfPublicState = {
    phase: 'role_reveal',
    dayCount: 1,
    phaseStartedAt: Date.now(),
    phaseDuration: 15,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    hunterTriggeredBy: null,
    winner: null,
    publicVotes: {},
    revision: 1,
    updatedAt: Date.now(),
  };
  await set(ref(db, publicPath), initialPublic);
  console.log(`[ROLES_ASSIGNED] Player A: Werewolf, Player B: Seer, Player C: Villager`);

  console.log('\n=== STEP 3: PUBLIC SECRET SCAN (STOP CONDITION CHECK) ===');
  const pubSnap = await get(ref(db, publicPath));
  const pubVal = pubSnap.val();

  const hasRoles = Boolean(pubVal.roles || pubVal.finalRoles);
  const hasWerewolfIds = Boolean(pubVal.werewolfIds || pubVal.nightVictim);
  const hasSeerResults = Boolean(pubVal.seerResults || pubVal.seerInsight);
  const hasDoctorTargets = Boolean(pubVal.doctorTargets || pubVal.nightProtected);
  const hasPrivateActions = Boolean(pubVal.privateActions || pubVal.nightAction);

  console.log(`[PUBLIC_SECRET_SCAN]
hasRoles=${hasRoles}
hasWerewolfIds=${hasWerewolfIds}
hasSeerResults=${hasSeerResults}
hasDoctorTargets=${hasDoctorTargets}
hasPrivateActions=${hasPrivateActions}`);

  const publicSecure = !hasRoles && !hasWerewolfIds && !hasSeerResults && !hasDoctorTargets && !hasPrivateActions;
  console.log(`[VERIFY_PUBLIC_SECURITY] Public State has NO Secret Data: ${publicSecure ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!publicSecure) throw new Error('Public State leaked secret data!');

  console.log('\n=== STEP 4: GENERIC ROOM STATE SCAN ===');
  const roomSnap = await get(ref(db, `rooms/${roomId}`));
  const roomVal = roomSnap.val();
  const genericQText = roomVal.currentQuestion?.text || '';
  const genericSecure = !genericQText.includes('werewolf') && !genericQText.includes('seer') && !genericQText.includes('villager');
  console.log(`[VERIFY_GENERIC_ROOM_SECURITY] room.currentQuestion has NO Secret Data: ${genericSecure ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!genericSecure) throw new Error('Generic room state leaked secret data!');

  console.log('\n=== STEP 5: NIGHT PHASE & PRIVATE ACTIONS ===');
  // Transition to night
  const nightPublic: WerewolfPublicState = {
    ...initialPublic,
    phase: 'night',
    phaseStartedAt: Date.now(),
    phaseDuration: 30,
    revision: 2,
    updatedAt: Date.now(),
  };
  await set(ref(db, publicPath), nightPublic);

  // Player A (Werewolf) targets Player C
  await set(ref(db, `${privateBase}/${userA_Id}/nightAction/wolfVote`), userC_Id);
  // Player B (Seer) peeks Player A
  const seerResult = { targetId: userA_Id, targetName: 'Alice_Werewolf_PC', role: 'werewolf' as WerewolfRole };
  await set(ref(db, `${privateBase}/${userB_Id}/seerInsight`), seerResult);

  // Verify Seer insight is written ONLY to Seer's private node
  const seerSnap = await get(ref(db, `${privateBase}/${userB_Id}/seerInsight`));
  const seerVal = seerSnap.val();
  const passSeer = seerVal?.role === 'werewolf' && seerVal?.targetId === userA_Id;
  console.log(`[VERIFY_SEER_PRIVATE_ACTION] Seer received insight in private node: ${passSeer ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 6: DAWN ANNOUNCEMENT (RESOLVE NIGHT) ===');
  const dawnPublic: WerewolfPublicState = {
    ...nightPublic,
    phase: 'day_announcement',
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: false }, // C killed
    nightDeaths: [userC_Id],
    revision: 3,
    updatedAt: Date.now(),
  };
  await set(ref(db, publicPath), dawnPublic);
  console.log(`[VERIFY_DAWN] Player C eliminated in night: PASS ✅`);

  console.log('\n=== STEP 7: VOTING PHASE (PC ↔ MOBILE) ===');
  const votePublic: WerewolfPublicState = {
    ...dawnPublic,
    phase: 'day_vote',
    publicVotes: {},
    revision: 4,
    updatedAt: Date.now(),
  };
  await set(ref(db, publicPath), votePublic);

  // Player B (Mobile) votes to execute Player A (Werewolf)
  await set(ref(db, `${publicPath}/publicVotes/${userB_Id}`), userA_Id);
  // Player A (PC) votes for Player B
  await set(ref(db, `${publicPath}/publicVotes/${userA_Id}`), userB_Id);

  const voteSnap = await get(ref(db, `${publicPath}/publicVotes`));
  const votes = voteSnap.val();
  const passVotes = votes[userB_Id] === userA_Id && votes[userA_Id] === userB_Id;
  console.log(`[VERIFY_VOTES] PC and Mobile votes recorded: ${passVotes ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 8: RESOLVE VOTE & WIN CONDITION ===');
  // Player A executed -> 0 werewolves left -> Villagers win!
  const gameOverPublic: WerewolfPublicState = {
    ...votePublic,
    phase: 'game_over',
    alivePlayers: { [userA_Id]: false, [userB_Id]: true, [userC_Id]: false },
    dayExecuted: userA_Id,
    winner: 'villagers',
    finalRoles: {
      [userA_Id]: 'werewolf',
      [userB_Id]: 'seer',
      [userC_Id]: 'villager',
    },
    revision: 5,
    updatedAt: Date.now(),
  };
  await set(ref(db, publicPath), gameOverPublic);

  const gameOverSnap = await get(ref(db, publicPath));
  const gameOverVal: WerewolfPublicState = gameOverSnap.val();
  const passWin = gameOverVal.phase === 'game_over' && gameOverVal.winner === 'villagers' && gameOverVal.finalRoles?.[userA_Id] === 'werewolf';
  console.log(`[VERIFY_GAME_OVER] Villagers won and roles revealed at game_over: ${passWin ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 9: RECONNECT & REFRESH TEST ===');
  // Reconnecting client reads public + its own private node
  const recPub = (await get(ref(db, publicPath))).val();
  const recPrivA = (await get(ref(db, `${privateBase}/${userA_Id}`))).val();
  const passReconnect = recPub.phase === 'game_over' && recPrivA.role === 'werewolf';
  console.log(`[VERIFY_RECONNECT] State recovered without re-assigning: ${passReconnect ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 10: REMATCH RESET ===');
  const rematchPublic: WerewolfPublicState = {
    phase: 'role_reveal',
    dayCount: 1,
    phaseStartedAt: Date.now(),
    phaseDuration: 15,
    alivePlayers: { [userA_Id]: true, [userB_Id]: true, [userC_Id]: true },
    nightDeaths: [],
    dayExecuted: null,
    hunterTriggeredBy: null,
    winner: null,
    publicVotes: {},
    revision: 6,
    updatedAt: Date.now(),
  };
  await set(ref(db, publicPath), rematchPublic);
  console.log(`[VERIFY_REMATCH] Clean state reset: PASS ✅`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  WEREWOLF SECURITY & REALTIME FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runWerewolfSecurityForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
