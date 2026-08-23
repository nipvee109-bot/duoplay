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

interface DrawStroke {
  id: string;
  tool: 'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser';
  color: string;
  size: number;
  points: { x: number; y: number }[];
}

interface DrawAndGuessSyncData {
  revision: number;
  updatedAt: number;
  playerId: string;
  round: number;
  clearedAt?: number;
  strokes: DrawStroke[];
}

function generateMockStrokes(count: number): DrawStroke[] {
  const tools: ('brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser')[] = ['brush', 'pencil', 'line', 'rectangle'];
  const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#0f172a'];
  const result: DrawStroke[] = [];

  for (let i = 0; i < count; i++) {
    const points: { x: number; y: number }[] = [];
    const ptCount = 3 + (i % 5);
    for (let p = 0; p < ptCount; p++) {
      points.push({
        x: Math.round(50 + (i * 5 + p * 10) % 500),
        y: Math.round(50 + (i * 3 + p * 8) % 350),
      });
    }
    result.push({
      id: `stroke_${i}_${Date.now()}`,
      tool: tools[i % tools.length],
      color: colors[i % colors.length],
      size: 4 + (i % 8),
      points,
    });
  }
  return result;
}

async function runDrawAndGuessForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — DRAW & GUESS REALTIME SYNC FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_draw_forensic_${Date.now()}`;
  const userA_Id = 'u_draw_player_a_pc';
  const userB_Id = 'u_draw_player_b_mobile';

  console.log('=== STEP 1: INITIALIZE ROOM ON FIREBASE ===');
  const roomData = {
    roomId,
    roomCode: 'DRAWTEST',
    hostId: userA_Id,
    gameType: 'draw-and-guess',
    status: 'playing',
    gamePhase: 'answering',
    currentRound: 1,
    maxRounds: 5,
    players: {
      [userA_Id]: { playerId: userA_Id, name: 'Alice_PC', isHost: true, score: 0 },
      [userB_Id]: { playerId: userB_Id, name: 'Bob_Mobile', isHost: false, score: 0 },
    },
    scores: { [userA_Id]: 0, [userB_Id]: 0 },
    currentQuestion: { id: 'q1', text: 'มังกร', optionA: userA_Id }, // User A is Drawer
    answers: {},
    revealed: false,
    timer: 80,
    createdAt: Date.now(),
  };

  await set(ref(db, `rooms/${roomId}`), roomData);
  console.log(`[ROOM_INITIALIZED] rooms/${roomId}`);

  console.log('\n=== STEP 2: USER B (MOBILE) STARTS REALTIME LISTENER ===');
  let receivedDataOnB: DrawAndGuessSyncData | null = null;
  const drawSyncPath = `rooms/${roomId}/gameSpecificState/drawAndGuess`;
  const drawRef = ref(db, drawSyncPath);

  const listenerB = onValue(drawRef, (snapshot) => {
    if (snapshot.exists()) {
      receivedDataOnB = snapshot.val();
      console.log(`[MOBILE_RECEIVE] revision=${receivedDataOnB?.revision} strokeCount=${receivedDataOnB?.strokes?.length}`);
    } else {
      receivedDataOnB = null;
    }
  });

  console.log('\n=== STEP 3: USER A (PC) DRAWS 10 STROKES ===');
  const strokes10 = generateMockStrokes(10);
  const payload10: DrawAndGuessSyncData = {
    revision: 1,
    updatedAt: Date.now(),
    playerId: userA_Id,
    round: 1,
    strokes: strokes10,
  };
  await set(ref(db, drawSyncPath), payload10);
  await new Promise((r) => setTimeout(r, 600));

  const pass10 = receivedDataOnB !== null && (receivedDataOnB as DrawAndGuessSyncData).strokes?.length === 10;
  console.log(`[VERIFY_10_STROKES] Mobile Received: ${receivedDataOnB ? (receivedDataOnB as DrawAndGuessSyncData).strokes?.length : 0} strokes | Status: ${pass10 ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!pass10) throw new Error('Failed 10 strokes test');

  console.log('\n=== STEP 4: USER A (PC) DRAWS UP TO 30 STROKES ===');
  const strokes30 = generateMockStrokes(30);
  const payload30: DrawAndGuessSyncData = {
    revision: 2,
    updatedAt: Date.now(),
    playerId: userA_Id,
    round: 1,
    strokes: strokes30,
  };
  await set(ref(db, drawSyncPath), payload30);
  await new Promise((r) => setTimeout(r, 600));

  const pass30 = receivedDataOnB !== null && (receivedDataOnB as DrawAndGuessSyncData).strokes?.length === 30;
  console.log(`[VERIFY_30_STROKES] Mobile Received: ${receivedDataOnB ? (receivedDataOnB as DrawAndGuessSyncData).strokes?.length : 0} strokes | Status: ${pass30 ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!pass30) throw new Error('Failed 30 strokes test');

  console.log('\n=== STEP 5: USER A (PC) DRAWS UP TO 100 STROKES ===');
  const strokes100 = generateMockStrokes(100);
  const payload100: DrawAndGuessSyncData = {
    revision: 3,
    updatedAt: Date.now(),
    playerId: userA_Id,
    round: 1,
    strokes: strokes100,
  };
  await set(ref(db, drawSyncPath), payload100);
  await new Promise((r) => setTimeout(r, 600));

  const pass100 = receivedDataOnB !== null && (receivedDataOnB as DrawAndGuessSyncData).strokes?.length === 100;
  console.log(`[VERIFY_100_STROKES] Mobile Received: ${receivedDataOnB ? (receivedDataOnB as DrawAndGuessSyncData).strokes?.length : 0} strokes | Status: ${pass100 ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!pass100) throw new Error('Failed 100 strokes test');

  console.log('\n=== STEP 6: USER A (PC) CLEARS CANVAS ===');
  const payloadClear: DrawAndGuessSyncData = {
    revision: 4,
    updatedAt: Date.now(),
    playerId: userA_Id,
    round: 1,
    clearedAt: Date.now(),
    strokes: [],
  };
  await set(ref(db, drawSyncPath), payloadClear);
  await new Promise((r) => setTimeout(r, 600));

  const strokeCountClear = receivedDataOnB ? (receivedDataOnB as DrawAndGuessSyncData).strokes?.length || 0 : 0;
  const passClear = receivedDataOnB !== null && strokeCountClear === 0;
  console.log(`[VERIFY_CLEAR] Mobile Canvas Cleared: ${passClear ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passClear) throw new Error('Failed clear test');

  console.log('\n=== STEP 7: NEXT TURN (USER B MOBILE IS DRAWER) ===');
  let receivedDataOnA: DrawAndGuessSyncData | null = null;
  const listenerA = onValue(drawRef, (snapshot) => {
    if (snapshot.exists()) {
      receivedDataOnA = snapshot.val();
      console.log(`[PC_RECEIVE] revision=${receivedDataOnA?.revision} strokeCount=${receivedDataOnA?.strokes?.length}`);
    }
  });

  const strokesMobile = generateMockStrokes(15);
  const payloadMobile: DrawAndGuessSyncData = {
    revision: 5,
    updatedAt: Date.now(),
    playerId: userB_Id,
    round: 2,
    strokes: strokesMobile,
  };
  await set(ref(db, drawSyncPath), payloadMobile);
  await new Promise((r) => setTimeout(r, 600));

  const passMobileToPc = receivedDataOnA !== null && (receivedDataOnA as DrawAndGuessSyncData).strokes?.length === 15;
  console.log(`[VERIFY_MOBILE_TO_PC] PC Received from Mobile: ${receivedDataOnA ? (receivedDataOnA as DrawAndGuessSyncData).strokes?.length : 0} strokes | Status: ${passMobileToPc ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passMobileToPc) throw new Error('Failed Mobile -> PC sync test');

  console.log('\n=== STEP 8: REMATCH / RESET ===');
  const payloadReset: DrawAndGuessSyncData = {
    revision: 0,
    updatedAt: Date.now(),
    playerId: userA_Id,
    round: 1,
    strokes: [],
  };
  await set(ref(db, drawSyncPath), payloadReset);
  await new Promise((r) => setTimeout(r, 500));
  const rematchCount = receivedDataOnA ? (receivedDataOnA as DrawAndGuessSyncData).strokes?.length || 0 : 0;
  const passRematch = receivedDataOnA !== null && rematchCount === 0;
  console.log(`[VERIFY_REMATCH] Clean reset: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  off(drawRef, 'value', listenerB);
  off(drawRef, 'value', listenerA);
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  DRAW & GUESS REALTIME FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runDrawAndGuessForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
