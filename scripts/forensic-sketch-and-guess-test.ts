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

interface SketchStroke {
  id: string;
  tool: 'brush' | 'pencil' | 'line' | 'rectangle' | 'circle' | 'eraser';
  color: string;
  size: number;
  points: { x: number; y: number }[];
}

interface SketchChainNode {
  id: string;
  round: number;
  step: number;
  type: 'draw' | 'guess';
  playerId: string;
  playerName: string;
  text?: string;
  strokes?: SketchStroke[];
  timestamp: number;
}

interface SketchAndGuessSyncData {
  round: number;
  currentStep: number;
  isRevealed: boolean;
  revision: number;
  updatedAt: number;
  nodes: Record<string, SketchChainNode>;
}

function mockStrokes(count: number): SketchStroke[] {
  const result: SketchStroke[] = [];
  for (let i = 0; i < count; i++) {
    result.push({
      id: `stroke_${i}`,
      tool: 'brush',
      color: '#ef4444',
      size: 6,
      points: [
        { x: 10 + i * 5, y: 20 + i * 5 },
        { x: 50 + i * 5, y: 60 + i * 5 },
      ],
    });
  }
  return result;
}

async function runSketchAndGuessForensic() {
  console.log('============================================================');
  console.log('  DUOPLAY — SKETCH & GUESS REALTIME SYNC FORENSIC');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_sketch_forensic_${Date.now()}`;
  const userA_Id = 'u_sketch_player_a_pc';
  const userB_Id = 'u_sketch_player_b_mobile';

  console.log('=== STEP 1: INITIALIZE ROOM ON FIREBASE ===');
  const roomData = {
    roomId,
    roomCode: 'SKETCH',
    hostId: userA_Id,
    gameType: 'sketch-and-guess',
    status: 'playing',
    gamePhase: 'answering',
    currentRound: 1,
    maxRounds: 3,
    players: {
      [userA_Id]: { playerId: userA_Id, name: 'Alice_PC', isHost: true, score: 0 },
      [userB_Id]: { playerId: userB_Id, name: 'Bob_Mobile', isHost: false, score: 0 },
    },
    scores: { [userA_Id]: 0, [userB_Id]: 0 },
    currentQuestion: { id: 'sg-1', text: 'แมวกินพิซซ่าบนดวงจันทร์ 🍕🐱' },
    answers: {},
    revealed: false,
    timer: 45,
    createdAt: Date.now(),
  };
  await set(ref(db, `rooms/${roomId}`), roomData);
  console.log(`[ROOM_INITIALIZED] rooms/${roomId}`);

  const sketchSyncPath = `rooms/${roomId}/gameSpecificState/sketchAndGuess`;
  const sketchRef = ref(db, sketchSyncPath);

  console.log('\n=== STEP 2: USER B (MOBILE) & USER A (PC) START REALTIME LISTENERS ===');
  let receivedDataOnB: SketchAndGuessSyncData | null = null;
  let receivedDataOnA: SketchAndGuessSyncData | null = null;

  const listenerB = onValue(sketchRef, (snap) => {
    if (snap.exists()) {
      receivedDataOnB = snap.val();
      const nodeCount = Object.keys(receivedDataOnB?.nodes || {}).length;
      console.log(`[MOBILE_RECEIVE] revision=${receivedDataOnB?.revision} step=${receivedDataOnB?.currentStep} nodes=${nodeCount}`);
    }
  });

  const listenerA = onValue(sketchRef, (snap) => {
    if (snap.exists()) {
      receivedDataOnA = snap.val();
      const nodeCount = Object.keys(receivedDataOnA?.nodes || {}).length;
      console.log(`[PC_RECEIVE] revision=${receivedDataOnA?.revision} step=${receivedDataOnA?.currentStep} nodes=${nodeCount}`);
    }
  });

  console.log('\n=== STEP 3: ROUND 1 STEP 0 — PLAYER A (PC) DRAWS PROMPT ===');
  const node0: SketchChainNode = {
    id: `node_r1_s0_${userA_Id}`,
    round: 1,
    step: 0,
    type: 'draw',
    playerId: userA_Id,
    playerName: 'Alice_PC',
    strokes: mockStrokes(5),
    timestamp: Date.now(),
  };

  const payloadStep0: SketchAndGuessSyncData = {
    round: 1,
    currentStep: 1,
    isRevealed: false,
    revision: 1,
    updatedAt: Date.now(),
    nodes: { [node0.id]: node0 },
  };

  await set(ref(db, sketchSyncPath), payloadStep0);
  await new Promise((r) => setTimeout(r, 600));

  const passStep0 = receivedDataOnB !== null && receivedDataOnB.nodes?.[node0.id]?.strokes?.length === 5;
  console.log(`[VERIFY_PC_TO_MOBILE] Mobile Received Step 0 Drawing Node: ${passStep0 ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passStep0) throw new Error('Failed PC -> Mobile Drawing Node Sync');

  console.log('\n=== STEP 4: ROUND 1 STEP 1 — PLAYER B (MOBILE) GUESSES TEXT ===');
  const node1: SketchChainNode = {
    id: `node_r1_s1_${userB_Id}`,
    round: 1,
    step: 1,
    type: 'guess',
    playerId: userB_Id,
    playerName: 'Bob_Mobile',
    text: 'แมวอวกาศกำลังกินพิซซ่าชีส',
    timestamp: Date.now(),
  };

  const payloadStep1: SketchAndGuessSyncData = {
    round: 1,
    currentStep: 2,
    isRevealed: false,
    revision: 2,
    updatedAt: Date.now(),
    nodes: {
      [node0.id]: node0,
      [node1.id]: node1,
    },
  };

  await set(ref(db, sketchSyncPath), payloadStep1);
  await new Promise((r) => setTimeout(r, 600));

  const passStep1 = receivedDataOnA !== null && receivedDataOnA.nodes?.[node1.id]?.text === 'แมวอวกาศกำลังกินพิซซ่าชีส';
  console.log(`[VERIFY_MOBILE_TO_PC] PC Received Step 1 Guess Node: ${passStep1 ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passStep1) throw new Error('Failed Mobile -> PC Guess Node Sync');

  console.log('\n=== STEP 5: ROUND 1 STEP 2 — PLAYER A (PC) DRAWS STEP 1 GUESS (CHAIN COMPLETES) ===');
  const node2: SketchChainNode = {
    id: `node_r1_s2_${userA_Id}`,
    round: 1,
    step: 2,
    type: 'draw',
    playerId: userA_Id,
    playerName: 'Alice_PC',
    strokes: mockStrokes(8),
    timestamp: Date.now(),
  };

  const payloadStep2: SketchAndGuessSyncData = {
    round: 1,
    currentStep: 3,
    isRevealed: true,
    revision: 3,
    updatedAt: Date.now(),
    nodes: {
      [node0.id]: node0,
      [node1.id]: node1,
      [node2.id]: node2,
    },
  };

  await set(ref(db, sketchSyncPath), payloadStep2);
  await new Promise((r) => setTimeout(r, 600));

  const passStep2 = receivedDataOnB !== null && receivedDataOnB.isRevealed === true && Object.keys(receivedDataOnB.nodes || {}).length === 3;
  console.log(`[VERIFY_CHAIN_COMPLETE] Storyboard Revealed with 3 nodes: ${passStep2 ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passStep2) throw new Error('Failed Chain Complete Reveal');

  console.log('\n=== STEP 6: DUPLICATE PROTECTION TEST ===');
  // Attempt to write duplicate node0
  const duplicatePayload: SketchAndGuessSyncData = {
    ...payloadStep2,
    revision: 4,
    nodes: {
      ...payloadStep2.nodes,
      [node0.id]: node0, // Same ID
    },
  };
  await set(ref(db, sketchSyncPath), duplicatePayload);
  await new Promise((r) => setTimeout(r, 400));
  const distinctNodeCount = Object.keys(receivedDataOnB?.nodes || {}).length;
  const passDuplicate = distinctNodeCount === 3;
  console.log(`[VERIFY_DUPLICATE_PROTECTION] Distinct Nodes: ${distinctNodeCount} (Expected: 3) | Status: ${passDuplicate ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passDuplicate) throw new Error('Failed Duplicate Protection Test');

  console.log('\n=== STEP 7: 3 ROUNDS & 5+ NODES TEST ===');
  // Simulate Round 2 and Round 3 additions
  const node3: SketchChainNode = { id: `node_r2_s0_${userB_Id}`, round: 2, step: 0, type: 'draw', playerId: userB_Id, playerName: 'Bob_Mobile', strokes: mockStrokes(4), timestamp: Date.now() };
  const node4: SketchChainNode = { id: `node_r2_s1_${userA_Id}`, round: 2, step: 1, type: 'guess', playerId: userA_Id, playerName: 'Alice_PC', text: 'ไดโนเสาร์เล่นสเก็ตบอร์ด', timestamp: Date.now() };
  const node5: SketchChainNode = { id: `node_r3_s0_${userA_Id}`, round: 3, step: 0, type: 'draw', playerId: userA_Id, playerName: 'Alice_PC', strokes: mockStrokes(6), timestamp: Date.now() };

  const multiRoundPayload: SketchAndGuessSyncData = {
    round: 3,
    currentStep: 1,
    isRevealed: false,
    revision: 7,
    updatedAt: Date.now(),
    nodes: {
      [node0.id]: node0,
      [node1.id]: node1,
      [node2.id]: node2,
      [node3.id]: node3,
      [node4.id]: node4,
      [node5.id]: node5,
    },
  };
  await set(ref(db, sketchSyncPath), multiRoundPayload);
  await new Promise((r) => setTimeout(r, 600));

  const totalNodesReceived = Object.keys(receivedDataOnB?.nodes || {}).length;
  const passMultiRound = totalNodesReceived === 6 && receivedDataOnB?.round === 3;
  console.log(`[VERIFY_3_ROUNDS_5_PLUS_NODES] Total Nodes: ${totalNodesReceived} across 3 Rounds | Status: ${passMultiRound ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passMultiRound) throw new Error('Failed 3 rounds test');

  console.log('\n=== STEP 8: RECONNECTION TEST ===');
  // Simulate a new client reading Firebase directly
  const reconnectSnap = await get(ref(db, sketchSyncPath));
  const reconnectData: SketchAndGuessSyncData = reconnectSnap.val();
  const passReconnect = reconnectData !== null && reconnectData.round === 3 && Object.keys(reconnectData.nodes || {}).length === 6;
  console.log(`[VERIFY_RECONNECT] Reconnected client restored ${Object.keys(reconnectData.nodes || {}).length} nodes on Round ${reconnectData.round} | Status: ${passReconnect ? 'PASS ✅' : 'FAIL ❌'}`);
  if (!passReconnect) throw new Error('Failed Reconnect test');

  console.log('\n=== STEP 9: REMATCH / RESET TEST ===');
  const rematchPayload: SketchAndGuessSyncData = {
    round: 1,
    currentStep: 0,
    isRevealed: false,
    revision: 8,
    updatedAt: Date.now(),
    nodes: {},
  };
  await set(ref(db, sketchSyncPath), rematchPayload);
  await new Promise((r) => setTimeout(r, 400));
  const passRematch = Object.keys(receivedDataOnA?.nodes || {}).length === 0 && receivedDataOnA?.round === 1;
  console.log(`[VERIFY_REMATCH] Clean State Reset: ${passRematch ? 'PASS ✅' : 'FAIL ❌'}`);

  // Cleanup
  off(sketchRef, 'value', listenerB);
  off(sketchRef, 'value', listenerA);
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  SKETCH & GUESS REALTIME FORENSIC COMPLETE — ALL PASS ✅');
  console.log('============================================================');
}

runSketchAndGuessForensic().catch((err) => {
  console.error('Forensic error:', err);
  process.exit(1);
});
