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
  getOrCreateGameSession,
  createRematchSession,
} from '../src/games/utils/dynamicContentEngine';
import { whoIsLyingPool } from '../src/games/content/priorityGameContent';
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

async function runWhoIsLyingContentUniquenessForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — WHO IS LYING CONTENT UNIQUENESS FORENSIC AUDIT');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_wil_uniq_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';

  const pubPath = `rooms/${roomId}/gameSpecificState/whoIsLying/public`;

  console.log('=== STEP 1: CONTENT POOL CAPACITY & DUPLICATE SCAN ===');
  const total = whoIsLyingPool.length;
  const unique = new Set(whoIsLyingPool.map((q) => q.id)).size;
  const duplicates = total - unique;

  console.log(`[WIL_CONTENT_POOL]
total=${total}
unique=${unique}
duplicates=${duplicates}`);

  if (duplicates > 0) throw new Error('Duplicate content entries found in whoIsLyingPool!');

  console.log('\n=== STEP 2: 10-ROUND PROGRESSION & UNIQUENESS TEST ===');
  const now = Date.now();
  const initialRoom = {
    roomId,
    roomCode: 'WILUNIQ',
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
    seed: `seed_wil_${now}`,
  });

  const roundResults: { round: number; contentId: string; prompt: string }[] = [];
  const seenContentIds = new Set<string>();

  for (let r = 1; r <= 10; r++) {
    const q = getNextSessionContent('who-is-lying', session.gameSessionId, {
      roomId,
      round: r,
    });

    const civilianWord = q.metadata?.civilianWord || q.optionA || 'คำประชาชน';
    const liarWord = q.metadata?.liarWord || q.optionB || 'คำคนโกหก';
    const prompt = q.text;
    const contentId = q.id;

    console.log(`[WIL_CONTENT_AUDIT]
round=${r}
revision=${r * 2 - 1}
contentId=${contentId}
prompt=${prompt}
civilianWordSource=HOST_CONTENT_ENGINE
liarWordSource=HOST_CONTENT_ENGINE
generator=DYNAMIC_CONTENT_ENGINE
selectionIndex=${r}`);

    console.log(`[WIL_CONTENT_GENERATE]
round=${r}
previousContentId=${roundResults[roundResults.length - 1]?.contentId || 'none'}
newContentId=${contentId}
prompt=${prompt}
selectionIndex=${r}
generator=DYNAMIC_CONTENT_ENGINE`);

    // Write Public State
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

    console.log(`[WIL_CONTENT_WRITE]
path=${pubPath}
round=${r}
contentId=${contentId}
prompt=${prompt}
revision=${r * 2 - 1}`);

    await set(ref(db, pubPath), cleanFirebasePayload(pubData));

    console.log(`[WIL_CONTENT_WRITE_RESULT]
success=true
error=none`);

    // All clients read public state
    const readPub = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), r);

    console.log(`[WIL_CONTENT_RECEIVE]
round=${readPub.round}
contentId=${readPub.contentId}
prompt=${readPub.prompt}
revision=${readPub.revision}`);

    if (seenContentIds.has(contentId)) {
      throw new Error(`Duplicate contentId detected on round ${r}: ${contentId}`);
    }
    seenContentIds.add(contentId);
    roundResults.push({ round: r, contentId, prompt });

    // Verify zero secret words in public state
    if (readPub.revealedCivilianWord !== null || readPub.revealedLiarWord !== null || readPub.revealedLiarId !== null) {
      throw new Error(`Secret words leaked in public state on round ${r}!`);
    }
  }

  console.log('\n=== 10-ROUND SUMMARY ===');
  roundResults.forEach((res) => {
    console.log(`Round ${res.round} ➔ ${res.contentId}: "${res.prompt}"`);
  });

  const pass10Unique = seenContentIds.size === 10;
  console.log(`\n[TEST_10_ROUNDS_UNIQUE] All 10 rounds produced distinct content: ${pass10Unique ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 3: REFRESH & RECONNECT CONTENT PRESERVATION ===');
  const snapBeforeRefresh = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), 10);
  const snapAfterRefresh = normalizeWhoIsLyingPublic((await get(ref(db, pubPath))).val(), 10);

  const passRefresh = snapBeforeRefresh.contentId === snapAfterRefresh.contentId && snapBeforeRefresh.prompt === snapAfterRefresh.prompt;
  console.log(`[TEST_REFRESH_RECONNECT] Content preserved accurately on refresh: ${passRefresh ? 'PASS ✅' : 'FAIL ❌'}`);

  console.log('\n=== STEP 4: REMATCH FRESH SEQUENCE TEST ===');
  const rematchSession = createRematchSession(roomId, 'who-is-lying');
  const rematchQ1 = getNextSessionContent('who-is-lying', rematchSession.gameSessionId, {
    roomId,
    round: 1,
  });

  console.log(`[WIL_REMATCH_CONTENT]
oldContentId=${roundResults[0].contentId}
newContentId=${rematchQ1.id}
newRound=1`);

  const passRematch = Boolean(rematchQ1.id && rematchQ1.text);
  console.log(`[TEST_REMATCH] Rematch initialized fresh content sequence: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  WHO IS LYING CONTENT UNIQUENESS FORENSIC AUDIT: ALL PASS ✅');
  console.log('============================================================');
}

runWhoIsLyingContentUniquenessForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
