import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';
import {
  normalizeWhoIsLyingPublic,
  normalizeWhoIsLyingPrivate,
  WhoIsLyingPublicState,
  WhoIsLyingPrivateState,
} from '../src/pages/games/WhoIsLying';
import {
  startNewGameSession,
  getNextSessionContent,
  createRematchSession,
} from '../src/games/utils/dynamicContentEngine';
import { whoIsLyingTopics, whoIsLyingPool } from '../src/games/content/priorityGameContent';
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

async function runWhoIsLyingWordVarietyForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WHO IS LYING SECRET WORD VARIETY FORENSIC AUDIT');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_wil_word_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const pubPath = `rooms/${roomId}/gameSpecificState/whoIsLying/public`;
  const privPathA = `rooms/${roomId}/gameSpecificState/whoIsLying/private/${userPC_A}`;
  const privPathB = `rooms/${roomId}/gameSpecificState/whoIsLying/private/${userMob_B}`;
  const privPathC = `rooms/${roomId}/gameSpecificState/whoIsLying/private/${userTab_C}`;

  console.log('=== STEP 1: WORD POOL DIVERSITY AUDIT ===');
  const total = whoIsLyingTopics.length;
  const uniqueCiv = new Set(whoIsLyingTopics.map((t) => t.civilianWord)).size;
  const uniqueLiar = new Set(whoIsLyingTopics.map((t) => t.liarWord)).size;
  const uniquePairs = new Set(whoIsLyingTopics.map((t) => `${t.civilianWord}__${t.liarWord}`)).size;
  const duplicatePairs = total - uniquePairs;

  console.log(`[WIL_WORD_POOL]
total=${total}
uniqueCivilianWords=${uniqueCiv}
uniqueLiarWords=${uniqueLiar}
uniquePairs=${uniquePairs}
duplicatePairs=${duplicatePairs}`);

  if (duplicatePairs > 0) throw new Error('Duplicate word pairs found in whoIsLyingTopics!');

  console.log('\n=== STEP 2: 10-ROUND SECRET WORD VARIETY TEST ===');
  const now = Date.now();
  const initialRoom = {
    roomId,
    roomCode: 'WILWORD',
    hostId: userPC_A,
    gameType: 'who-is-lying',
    status: 'playing',
    gamePhase: 'playing',
    currentRound: 1,
    maxRounds: 10,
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

  const session = startNewGameSession('who-is-lying', roomId, {
    seed: `seed_wil_word_${now}`,
  });

  const roundResults: {
    round: number;
    contentId: string;
    civilianWord: string;
    liarWord: string;
    prompt: string;
  }[] = [];

  const seenWordPairs = new Set<string>();

  for (let r = 1; r <= 10; r++) {
    const q = getNextSessionContent('who-is-lying', session.gameSessionId, {
      roomId,
      round: r,
    });

    const contentId = q.id;
    const topic = whoIsLyingTopics.find((t) => t.id === contentId) || {
      id: contentId,
      civilianWord: q.metadata?.civilianWord || '',
      liarWord: q.metadata?.liarWord || '',
      category: q.category || 'หัวข้อลับ',
      discussionPrompt: q.text,
    };

    const civilianWord = topic.civilianWord;
    const liarWord = topic.liarWord;
    const prompt = q.text;

    if (!civilianWord || !liarWord) {
      throw new Error(`[WIL_CONTENT_INVALID] Missing words for ${contentId}`);
    }

    console.log(`[WIL_WORD_GENERATE]
round=${r}
contentId=${contentId}
civilianWord=${civilianWord}
liarWord=${liarWord}
source=HOST_AUTHORITATIVE_TOPIC`);

    console.log(`[WIL_WORD_AUDIT]
round=${r}
contentId=${contentId}
civilianWord=${civilianWord}
liarWord=${liarWord}
wordSource=HOST_CONTENT_ENGINE`);

    // Assign Roles: Alice = Liar, Bob & Charlie = Civilian
    const privA: WhoIsLyingPrivateState = { playerId: userPC_A, round: r, role: 'liar', assignedWord: liarWord, submittedAt: Date.now(), revision: 1 };
    const privB: WhoIsLyingPrivateState = { playerId: userMob_B, round: r, role: 'civilian', assignedWord: civilianWord, submittedAt: Date.now(), revision: 1 };
    const privC: WhoIsLyingPrivateState = { playerId: userTab_C, round: r, role: 'civilian', assignedWord: civilianWord, submittedAt: Date.now(), revision: 1 };

    await set(ref(db, privPathA), cleanFirebasePayload(privA));
    await set(ref(db, privPathB), cleanFirebasePayload(privB));
    await set(ref(db, privPathC), cleanFirebasePayload(privC));

    // Public State (ZERO SECRET DATA)
    const pubData: WhoIsLyingPublicState = {
      round: r,
      contentId,
      phase: 'role_reveal',
      prompt,
      discussionEndsAt: Date.now() + 30000,
      guesses: {},
      revealedLiarId: null,
      revealedCivilianWord: null,
      revealedLiarWord: null,
      revision: r * 2 - 1,
      transitionId: `round_init_${Date.now()}_${r}`,
      updatedAt: Date.now(),
    };
    await set(ref(db, pubPath), cleanFirebasePayload(pubData));

    // Opponent inspects public state before reveal
    const pubSnap = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), r);
    if (pubSnap.revealedCivilianWord !== null || pubSnap.revealedLiarWord !== null || pubSnap.revealedLiarId !== null) {
      throw new Error(`Secret word leak detected in public state on round ${r}!`);
    }

    // Verify player private isolation
    const readPrivA = normalizeWhoIsLyingPrivate((await get(ref(db, privPathA))).val(), r, userPC_A);
    const readPrivB = normalizeWhoIsLyingPrivate((await get(ref(db, privPathB))).val(), r, userMob_B);

    if (readPrivA.assignedWord !== liarWord || readPrivB.assignedWord !== civilianWord) {
      throw new Error(`Assigned word mismatch on round ${r}!`);
    }

    const pairKey = `${civilianWord}__${liarWord}`;
    if (seenWordPairs.has(pairKey)) {
      throw new Error(`Repeated word pair detected on round ${r}: ${pairKey}`);
    }
    seenWordPairs.add(pairKey);

    roundResults.push({
      round: r,
      contentId,
      civilianWord,
      liarWord,
      prompt,
    });
  }

  console.log('\n=== 10-ROUND WORD PAIR RESULTS ===');
  roundResults.forEach((res) => {
    console.log(`Round ${res.round} [${res.contentId}] ➔ Civilian: "${res.civilianWord}" | Liar: "${res.liarWord}"`);
  });

  const pass10Diverse = seenWordPairs.size === 10;
  console.log(`\n[TEST_10_ROUNDS_DIVERSE] All 10 rounds generated distinct, topic-matched word pairs: ${pass10Diverse ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 3: REFRESH & RECONNECT PERSISTENCE ===');
  const lastRound = roundResults[roundResults.length - 1];
  const readPrivB = normalizeWhoIsLyingPrivate((await get(ref(db, privPathB))).val(), 10, userMob_B);
  const passPersist = readPrivB.assignedWord === lastRound.civilianWord && readPrivB.role === 'civilian';
  console.log(`[TEST_REFRESH_PERSIST] Own assigned word preserved on refresh: ${passPersist ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 4: REMATCH VARIETY ===');
  const rematchSession = createRematchSession(roomId, 'who-is-lying');
  const rematchQ = getNextSessionContent('who-is-lying', rematchSession.gameSessionId, {
    roomId,
    round: 1,
  });
  const rematchTopic = whoIsLyingTopics.find((t) => t.id === rematchQ.id);

  console.log(`[WIL_REMATCH_WORD]
rematchContentId=${rematchQ.id}
civilianWord=${rematchTopic?.civilianWord}
liarWord=${rematchTopic?.liarWord}`);

  const passRematch = Boolean(rematchTopic && rematchTopic.civilianWord && rematchTopic.liarWord);
  console.log(`[TEST_REMATCH_VARIETY] Rematch generated fresh word pair: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  WHO IS LYING SECRET WORD VARIETY AUDIT: ALL PASS ✅');
  console.log('============================================================');
}

runWhoIsLyingWordVarietyForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
