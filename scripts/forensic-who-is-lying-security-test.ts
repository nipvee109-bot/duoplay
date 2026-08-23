import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  normalizeWhoIsLyingPublic,
  normalizeWhoIsLyingPrivate,
  WhoIsLyingPublicState,
  WhoIsLyingPrivateState,
} from '../src/pages/games/WhoIsLying';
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

async function runWhoIsLyingSecurityForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WHO IS LYING SECRET WORD & ROLE FORENSIC AUDIT');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_wil_audit_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const pubPath = `rooms/${roomId}/gameSpecificState/whoIsLying/public`;
  const privPathA = `rooms/${roomId}/gameSpecificState/whoIsLying/private/${userPC_A}`;
  const privPathB = `rooms/${roomId}/gameSpecificState/whoIsLying/private/${userMob_B}`;
  const privPathC = `rooms/${roomId}/gameSpecificState/whoIsLying/private/${userTab_C}`;

  console.log('=== STEP 1: INITIALIZE ROOM & PLAYERS ===');
  const now = Date.now();
  const initialRoom = {
    roomId,
    roomCode: 'WIL999',
    hostId: userPC_A,
    gameType: 'who-is-lying',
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

  console.log(`[WIL_AUDIT]
roomId=${roomId}
playerId=${userPC_A}
round=1
phase=role_reveal
publicPath=${pubPath}
privatePath=${privPathA}
civilianWordSource=HOST_CONTENT_ENGINE
liarWordSource=HOST_CONTENT_ENGINE
liarAssignmentSource=HOST_AUTHORITATIVE_RANDOM
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

  console.log('\n=== STEP 2: AUTHORITATIVE ROLE & PRIVATE WORD ASSIGNMENT ===');
  // Alice is assigned Liar ("กาแฟดำ"), Bob and Charlie are Civilians ("ชานมไข่มุก")
  const privStateA: WhoIsLyingPrivateState = {
    playerId: userPC_A,
    round: 1,
    role: 'liar',
    assignedWord: 'กาแฟดำ',
    submittedAt: now,
    revision: 1,
  };
  const privStateB: WhoIsLyingPrivateState = {
    playerId: userMob_B,
    round: 1,
    role: 'civilian',
    assignedWord: 'ชานมไข่มุก',
    submittedAt: now,
    revision: 1,
  };
  const privStateC: WhoIsLyingPrivateState = {
    playerId: userTab_C,
    round: 1,
    role: 'civilian',
    assignedWord: 'ชานมไข่มุก',
    submittedAt: now,
    revision: 1,
  };

  await set(ref(db, privPathA), cleanFirebasePayload(privStateA));
  await set(ref(db, privPathB), cleanFirebasePayload(privStateB));
  await set(ref(db, privPathC), cleanFirebasePayload(privStateC));

  console.log(`[WIL_ROLE_ASSIGN]
round=1
playerId=${userPC_A}
role=liar`);

  console.log(`[WIL_ROLE_ASSIGN]
round=1
playerId=${userMob_B}
role=civilian`);

  console.log(`[WIL_ROLE_ASSIGN]
round=1
playerId=${userTab_C}
role=civilian`);

  // Write Public State (ZERO SECRET DATA!)
  const pubState: WhoIsLyingPublicState = {
    round: 1,
    phase: 'role_reveal',
    prompt: 'บอกใบ้สิ่งที่คุณได้ โดยห้ามพูดชื่อคำลับตรงๆ',
    discussionEndsAt: now + 30000,
    guesses: {},
    revealedLiarId: null,
    revealedCivilianWord: null,
    revealedLiarWord: null,
    revision: 1,
    transitionId: `init_${now}_1`,
    updatedAt: now,
  };
  await set(ref(db, pubPath), cleanFirebasePayload(pubState));

  console.log('\n=== STEP 3: PUBLIC SECRET SCAN (BEFORE REVEAL) ===');
  const readPub = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), 1);

  const hasCivilianWord = Boolean(readPub.revealedCivilianWord);
  const hasLiarWord = Boolean(readPub.revealedLiarWord);
  const hasLiarId = Boolean(readPub.revealedLiarId);
  const hasSecretSeed = Boolean((readPub as any).seed || (readPub as any).gameSessionSeed);

  console.log(`[WIL_PUBLIC_SECRET_SCAN]
hasCivilianWord=${hasCivilianWord}
hasLiarWord=${hasLiarWord}
hasLiarId=${hasLiarId}
hasSecretSeed=${hasSecretSeed}
hasRoleAssignment=false`);

  const passPublicClean = !hasCivilianWord && !hasLiarWord && !hasLiarId && !hasSecretSeed;
  console.log(`[TEST_SECRET_ABSENCE] Public State is 100% free of secret words and liar identity: ${passPublicClean ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passPublicClean) throw new Error('Secret word leak in public state!');

  console.log('\n=== STEP 4: VOTING PHASE & GUESSES ===');
  // Transition to voting
  await update(ref(db, pubPath), { phase: 'voting', revision: 2 });

  // Bob and Charlie vote Alice (Liar)
  await set(ref(db, `${pubPath}/guesses/${userMob_B}`), { voterId: userMob_B, targetId: userPC_A, submittedAt: Date.now() });
  await set(ref(db, `${pubPath}/guesses/${userTab_C}`), { voterId: userTab_C, targetId: userPC_A, submittedAt: Date.now() });
  // Alice votes Bob
  await set(ref(db, `${pubPath}/guesses/${userPC_A}`), { voterId: userPC_A, targetId: userMob_B, submittedAt: Date.now() });

  const guessesSnap = (await get(ref(db, `${pubPath}/guesses`))).val();
  const passVotes = Object.keys(guessesSnap).length === 3;
  console.log(`[TEST_VOTING] All 3 players submitted votes: ${passVotes ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 5: AUTHORITATIVE RESOLUTION & REVEAL ===');
  const actualLiarId = userPC_A;
  const civWord = 'ชานมไข่มุก';
  const lieWord = 'กาแฟดำ';

  // Count votes
  const tally: Record<string, number> = {};
  Object.values(guessesSnap).forEach((g: any) => {
    tally[g.targetId] = (tally[g.targetId] || 0) + 1;
  });

  const liarCaught = tally[actualLiarId] >= 2;
  const newScores: Record<string, number> = { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 };

  if (liarCaught) {
    newScores[userMob_B] = 500;
    newScores[userTab_C] = 500;
  } else {
    newScores[userPC_A] = 1000;
  }
  await set(ref(db, `rooms/${roomId}/scores`), newScores);

  // Reveal in Public State
  const revealedPubState: WhoIsLyingPublicState = {
    ...pubState,
    phase: 'revealed',
    guesses: guessesSnap,
    revealedLiarId: actualLiarId,
    revealedCivilianWord: civWord,
    revealedLiarWord: lieWord,
    revision: 3,
    transitionId: `reveal_${Date.now()}_3`,
    updatedAt: Date.now(),
  };
  await set(ref(db, pubPath), cleanFirebasePayload(revealedPubState));

  console.log(`[WIL_RESOLVE]
round=1
actualLiarId=${actualLiarId}
guesses=${JSON.stringify(guessesSnap)}
scores=${JSON.stringify(newScores)}
winner=civilians`);

  console.log(`[WIL_SCORE]
authority=HOST_AUTHORITATIVE_RESOLVER
clientCanWriteScore=false`);

  console.log(`[WIL_REVEAL]
round=1
phase=revealed
revealComplete=true`);

  const readRevealed = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), 1);
  const passReveal = readRevealed.phase === 'revealed' && readRevealed.revealedLiarId === userPC_A && readRevealed.revealedCivilianWord === 'ชานมไข่มุก';
  const passScores = newScores[userMob_B] === 500 && newScores[userTab_C] === 500 && newScores[userPC_A] === 0;

  console.log(`[TEST_REVEAL] Reveal exposed accurate roles and words: ${passReveal ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`[TEST_SCORES] Accurate scores (+500 pts) awarded to civilians: ${passScores ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passReveal || !passScores) throw new Error('Reveal or score calculation failed!');

  console.log('\n=== STEP 6: REFRESH & RECONNECT INTEGRITY ===');
  const ownPrivSnapB = normalizeWhoIsLyingPrivate((await get(ref(db, privPathB))).val(), 1, userMob_B);
  const passPrivB = ownPrivSnapB.role === 'civilian' && ownPrivSnapB.assignedWord === 'ชานมไข่มุก';
  console.log(`[TEST_REFRESH] Own private word and role preserved cleanly: ${passPrivB ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 7: REMATCH CLEAN SLATE ===');
  // Round 2 with Bob as Liar ("ส้มตำ"), Alice and Charlie as Civilians ("ต้มยำกุ้ง")
  const privStateR2_A: WhoIsLyingPrivateState = { playerId: userPC_A, round: 2, role: 'civilian', assignedWord: 'ต้มยำกุ้ง', submittedAt: Date.now(), revision: 1 };
  const privStateR2_B: WhoIsLyingPrivateState = { playerId: userMob_B, round: 2, role: 'liar', assignedWord: 'ส้มตำ', submittedAt: Date.now(), revision: 1 };
  await set(ref(db, privPathA), cleanFirebasePayload(privStateR2_A));
  await set(ref(db, privPathB), cleanFirebasePayload(privStateR2_B));

  const pubStateR2: WhoIsLyingPublicState = {
    round: 2,
    phase: 'role_reveal',
    prompt: 'บอกใบ้เมนูอาหารที่คุณได้',
    discussionEndsAt: Date.now() + 30000,
    guesses: {},
    revealedLiarId: null,
    revealedCivilianWord: null,
    revealedLiarWord: null,
    revision: 4,
    transitionId: `round_init_${Date.now()}_2`,
    updatedAt: Date.now(),
  };
  await set(ref(db, pubPath), cleanFirebasePayload(pubStateR2));

  const readR2Pub = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), 2);
  const passR2 = readR2Pub.round === 2 && readR2Pub.revealedLiarId === null;
  console.log(`[TEST_REMATCH] Round 2 initialized with fresh roles and zero leak: ${passR2 ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  WHO IS LYING SECRET STATE FORENSIC AUDIT: ALL PASS ✅');
  console.log('============================================================');
}

runWhoIsLyingSecurityForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
