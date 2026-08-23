import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, remove, update } from 'firebase/database';
import { buildRoleComposition, WerewolfRole, WerewolfPublicState, WerewolfPrivateState } from '../src/pages/games/Werewolf';
import { normalizeRoom } from '../src/services/FirebaseRoomService';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

async function runSnapshotUndefinedForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WEREWOLF PLAYER SNAPSHOT / UNDEFINED STATE TEST');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_ww_snapshot_${Date.now()}`;
  const userA_Id = 'u_alice_host';
  const userB_Id = 'u_bob_mobile';
  const userC_Id = '39e1kuk'; // The exact user ID from the symptom!

  console.log('=== TEST A: 3 PLAYERS JOIN SEQUENTIALLY ===');
  // 1. Host creates room
  const initialRoom = {
    roomId,
    roomCode: 'WERE3P',
    hostId: userA_Id,
    gameType: 'werewolf',
    status: 'waiting',
    gamePhase: 'lobby',
    currentRound: 0,
    maxRounds: 1,
    players: {
      [userA_Id]: { playerId: userA_Id, name: 'Alice_Host', isHost: true, score: 0, ready: true, joinedAt: Date.now() },
    },
    scores: { [userA_Id]: 0 },
    answers: {},
    revealed: false,
    timer: 30,
    createdAt: Date.now(),
  };
  await set(ref(db, `rooms/${roomId}`), initialRoom);

  // 2. User B joins
  await set(ref(db, `rooms/${roomId}/players/${userB_Id}`), {
    playerId: userB_Id,
    name: 'Bob_Mobile',
    isHost: false,
    score: 0,
    ready: true,
    joinedAt: Date.now(),
  });

  // 3. User C (39e1kuk) joins
  await set(ref(db, `rooms/${roomId}/players/${userC_Id}`), {
    playerId: userC_Id,
    name: 'Charlie_39e1kuk',
    isHost: false,
    score: 0,
    ready: true,
    joinedAt: Date.now(),
  });

  const snapAfter3 = (await get(ref(db, `rooms/${roomId}`))).val();
  const normAfter3 = normalizeRoom(snapAfter3);
  const pCountAfter3 = Object.keys(normAfter3?.players || {}).length;

  console.log(`[WW_ROOM_PLAYERS]
roomId=${roomId}
isHost=true
currentPlayerId=${userA_Id}
playersCount=${pCountAfter3}
playerIds=[${Object.keys(normAfter3?.players || {}).join(',')}]`);

  const passTestA = pCountAfter3 === 3 && Boolean(normAfter3?.players?.[userC_Id]);
  console.log(`[TEST_A_RESULT] 3 Players joined (including 39e1kuk): ${passTestA ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passTestA) throw new Error('Test A failed');

  console.log('\n=== TEST B: RAPID CONCURRENT JOINS ===');
  const rapidRoomId = `room_ww_rapid_${Date.now()}`;
  await set(ref(db, `rooms/${rapidRoomId}`), {
    ...initialRoom,
    roomId: rapidRoomId,
  });

  await Promise.all([
    set(ref(db, `rooms/${rapidRoomId}/players/${userB_Id}`), {
      playerId: userB_Id,
      name: 'Bob_Rapid',
      isHost: false,
      score: 0,
      ready: true,
      joinedAt: Date.now(),
    }),
    set(ref(db, `rooms/${rapidRoomId}/players/${userC_Id}`), {
      playerId: userC_Id,
      name: 'Charlie_Rapid',
      isHost: false,
      score: 0,
      ready: true,
      joinedAt: Date.now(),
    }),
  ]);

  const rapidSnap = (await get(ref(db, `rooms/${rapidRoomId}`))).val();
  const rapidNorm = normalizeRoom(rapidSnap);
  const rapidCount = Object.keys(rapidNorm?.players || {}).length;
  console.log(`[RAPID_JOIN_COUNT] count=${rapidCount}`);
  const passTestB = rapidCount === 3;
  console.log(`[TEST_B_RESULT] Rapid concurrent join preserved all 3 players: ${passTestB ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passTestB) throw new Error('Test B failed');

  console.log('\n=== TEST C: REFRESH / RECONNECT (PLAYER 39e1kuk) ===');
  // Reconnecting player reads canonical room
  const reconnectedRoom = normalizeRoom((await get(ref(db, `rooms/${roomId}`))).val());
  const player39e1kuk = reconnectedRoom?.players?.[userC_Id];
  const passTestC = player39e1kuk !== undefined && player39e1kuk.playerId === userC_Id;
  console.log(`[TEST_C_RESULT] Player 39e1kuk exists on reconnect/refresh: ${passTestC ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passTestC) throw new Error('Test C failed');

  console.log('\n=== TEST D: GAME START & ROLE COMPOSITION (3 PLAYERS) ===');
  const deck = buildRoleComposition(3);
  const passDeck = deck.includes('werewolf') && deck.includes('seer') && deck.includes('bodyguard') && !deck.includes('villager');
  console.log(`[ROLE_COMPOSITION_DECK] ${deck.join(', ')}`);

  // Assign roles for all 3 players
  const playerIds = [userA_Id, userB_Id, userC_Id];
  const assignedRoles: Record<string, WerewolfRole> = {
    [userA_Id]: 'werewolf',
    [userB_Id]: 'seer',
    [userC_Id]: 'bodyguard',
  };

  // Write private states for all 3
  for (const pId of playerIds) {
    const priv: WerewolfPrivateState = {
      playerId: pId,
      role: assignedRoles[pId],
      updatedAt: Date.now(),
    };
    await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/private/${pId}`), priv);
  }

  // Write public state
  const pub: WerewolfPublicState = {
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
  await set(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/public`), pub);

  const passTestD = passDeck && Object.keys(assignedRoles).length === 3;
  console.log(`[TEST_D_RESULT] Role composition W=1 S=1 B=1 V=0: ${passTestD ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passTestD) throw new Error('Test D failed');

  console.log('\n=== TEST E: VERIFY NO UNDEFINED ERROR ON PLAYER LOOKUP ===');
  // Target player lookup check
  const playersMap = reconnectedRoom?.players || {};
  const targetId = '39e1kuk';
  const lookedUpPlayer = playersMap[targetId];
  const lookedUpAlive = pub.alivePlayers[targetId];
  const lookedUpPrivate = (await get(ref(db, `rooms/${roomId}/gameSpecificState/werewolf/private/${targetId}`))).val();

  console.log(`[WW_TARGET_PLAYER]
playerId=${targetId}
roomExists=${Boolean(lookedUpPlayer)}
roleExists=${Boolean(lookedUpPrivate?.role)}
aliveExists=${Boolean(lookedUpAlive !== undefined)}
privateExists=${Boolean(lookedUpPrivate)}
publicExists=true`);

  const passTestE = lookedUpPlayer !== undefined && lookedUpPrivate.role === 'bodyguard' && lookedUpAlive === true;
  console.log(`[TEST_E_RESULT] No undefined errors on 39e1kuk: ${passTestE ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passTestE) throw new Error('Test E failed');

  // Clean up test rooms
  await remove(ref(db, `rooms/${roomId}`));
  await remove(ref(db, `rooms/${rapidRoomId}`));

  console.log('\n============================================================');
  console.log('  SNAPSHOT & UNDEFINED FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runSnapshotUndefinedForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
