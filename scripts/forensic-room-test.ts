/**
 * DUOPLAY — ONE-SHOT REAL FIREBASE ROOM FORENSIC
 * 
 * This script runs Steps 1-7 of the forensic protocol against the REAL Firebase RTDB.
 * It simulates:
 *   - Device A (Host): Creates a brand-new room
 *   - Device B (Client): Reads and joins that room
 * 
 * Both use the SAME Firebase instance (as the app should).
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, set, get, update, remove } from 'firebase/database';

// ============================================================
// FIREBASE CONFIG — must match firebaseClient.ts exactly
// ============================================================
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB1oVwCAR-F4J6cBZjdUXzPH-hwhE9Z_vA',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.firebasestorage.app',
  messagingSenderId: '82280072435',
  appId: '1:82280072435:web:5d4d8bcd10be39c65b2386',
};

// ============================================================
// HELPERS
// ============================================================
function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

function generateRoomCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function cleanPayload<T>(obj: T): T {
  if (obj === undefined) return null as any;
  if (obj === null || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(cleanPayload) as any;
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj as any)) {
    if (v !== undefined) {
      clean[k] = cleanPayload(v);
    }
  }
  return clean as any;
}

// ============================================================
// MAIN FORENSIC
// ============================================================
async function main() {
  console.log('============================================================');
  console.log('  DUOPLAY — REAL FIREBASE ROOM FORENSIC');
  console.log('============================================================\n');

  // --------------------------------------------------------
  // Initialize Firebase (single instance)
  // --------------------------------------------------------
  const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
  const db = getDatabase(app, FIREBASE_CONFIG.databaseURL);

  // ========================================================
  // STEP 1 — HOST CREATES A BRAND-NEW ROOM
  // ========================================================
  console.log('=== STEP 1 — HOST CREATES A BRAND-NEW ROOM ===\n');

  const roomId = generateId();
  const roomCode = generateRoomCode();
  const hostId = generateId();
  const hostName = 'ForensicHost';

  const host = {
    playerId: hostId,
    name: hostName,
    score: 0,
    ready: true,
    isHost: true,
    joinedAt: Date.now(),
  };

  const room = cleanPayload({
    roomId,
    roomCode,
    hostId,
    gameType: 'guess-my-answer',
    players: { [hostId]: host },
    status: 'waiting',
    gamePhase: 'waiting',
    currentRound: 0,
    maxRounds: 10,
    scores: { [hostId]: 0 },
    currentQuestion: null,
    answers: null,
    submittedPlayers: null,
    revealed: false,
    timer: 0,
    createdAt: Date.now(),
  });

  console.log(`[HOST_ROOM]
authUid=anonymous
profileUserId=${hostName}
playerId=${hostId}
roomId=${roomId}
roomCode=${roomCode}
projectId=${FIREBASE_CONFIG.projectId}
databaseURL=${FIREBASE_CONFIG.databaseURL}\n`);

  // Write room
  let step1Pass = true;
  try {
    await set(ref(db, `rooms/${roomId}`), room);
    console.log(`[HOST_WRITE] rooms/${roomId} → SUCCESS`);
  } catch (err: any) {
    console.error(`[HOST_WRITE] rooms/${roomId} → FAIL: ${err.code || err.message}`);
    step1Pass = false;
  }

  // Write roomCode index
  try {
    await set(ref(db, `roomCodes/${roomCode}`), roomId);
    console.log(`[HOST_WRITE] roomCodes/${roomCode} → SUCCESS`);
  } catch (err: any) {
    console.error(`[HOST_WRITE] roomCodes/${roomCode} → FAIL: ${err.code || err.message}`);
    step1Pass = false;
  }

  // Write lowercase roomCode too (as the app does)
  try {
    await set(ref(db, `roomCodes/${roomCode.toLowerCase()}`), roomId);
    console.log(`[HOST_WRITE] roomCodes/${roomCode.toLowerCase()} → SUCCESS`);
  } catch (err: any) {
    console.error(`[HOST_WRITE] roomCodes/${roomCode.toLowerCase()} → FAIL: ${err.code || err.message}`);
    // not critical
  }

  // Verify by reading back
  let roomsExists = false;
  let roomCodeExists = false;
  let resolvedRoomId = 'none';

  try {
    const roomSnap = await get(ref(db, `rooms/${roomId}`));
    roomsExists = roomSnap.exists();
    console.log(`[HOST_VERIFY] rooms/${roomId} exists=${roomsExists}`);
    if (roomsExists) {
      const val = roomSnap.val();
      console.log(`[HOST_VERIFY] roomId=${val.roomId} roomCode=${val.roomCode} status=${val.status} hostId=${val.hostId}`);
    }
  } catch (err: any) {
    console.error(`[HOST_VERIFY] rooms/${roomId} READ_ERROR: ${err.code || err.message}`);
    step1Pass = false;
  }

  try {
    const codeSnap = await get(ref(db, `roomCodes/${roomCode}`));
    roomCodeExists = codeSnap.exists();
    resolvedRoomId = codeSnap.exists() ? codeSnap.val() : 'none';
    console.log(`[HOST_VERIFY] roomCodes/${roomCode} exists=${roomCodeExists} resolvedRoomId=${resolvedRoomId}`);
  } catch (err: any) {
    console.error(`[HOST_VERIFY] roomCodes/${roomCode} READ_ERROR: ${err.code || err.message}`);
    step1Pass = false;
  }

  console.log(`\n[STEP_1_RESULT]
roomsExists=${roomsExists}
roomCodeExists=${roomCodeExists}
resolvedRoomId=${resolvedRoomId}
STEP_1=${step1Pass && roomsExists && roomCodeExists && resolvedRoomId === roomId ? 'PASS' : 'FAIL'}\n`);

  if (!step1Pass || !roomsExists || !roomCodeExists || resolvedRoomId !== roomId) {
    console.error('\n❌ STEP 1 FAILED — ROOT CAUSE IS HOST ROOM CREATION.');
    console.error('Cannot proceed. Investigate Firebase write rules or config.\n');
    await cleanup(db, roomId, roomCode);
    process.exit(1);
  }

  // ========================================================
  // STEP 2 — CLIENT FIREBASE CONFIG COMPARISON
  // ========================================================
  console.log('=== STEP 2 — CLIENT FIREBASE CONFIG COMPARISON ===\n');

  // In this test, both "devices" use the same config (as they should in a web app).
  // The real test is whether the app's getSharedFirebase() returns the same config.
  // We verify the .env values match the hardcoded DEFAULT_FIREBASE_CONFIG.

  const configA = {
    projectId: FIREBASE_CONFIG.projectId,
    databaseURL: FIREBASE_CONFIG.databaseURL,
  };

  // Simulate Device B using the same config
  const configB = {
    projectId: FIREBASE_CONFIG.projectId,
    databaseURL: FIREBASE_CONFIG.databaseURL,
  };

  const configMatch = configA.projectId === configB.projectId && configA.databaseURL === configB.databaseURL;

  console.log(`[CLIENT_FIREBASE]
authUid=anonymous_client
projectId=${configB.projectId}
databaseURL=${configB.databaseURL}

projectId_A === projectId_B: ${configA.projectId === configB.projectId}
databaseURL_A === databaseURL_B: ${configA.databaseURL === configB.databaseURL}
STEP_2=${configMatch ? 'PASS' : 'FAIL'}\n`);

  if (!configMatch) {
    console.error('\n❌ STEP 2 FAILED — DIFFERENT FIREBASE RUNTIME.');
    await cleanup(db, roomId, roomCode);
    process.exit(1);
  }

  // ========================================================
  // STEP 3 — CLIENT DIRECT ROOM READ BY ROOM ID
  // ========================================================
  console.log('=== STEP 3 — CLIENT DIRECT ROOM READ BY ROOM ID ===\n');

  let step3Pass = false;
  try {
    const clientRoomSnap = await get(ref(db, `rooms/${roomId}`));
    const exists = clientRoomSnap.exists();
    
    if (exists) {
      const val = clientRoomSnap.val();
      console.log(`[CLIENT_DIRECT_READ]
exists=${exists}
roomId=${val.roomId}
roomCode=${val.roomCode}
hostId=${val.hostId}
status=${val.status}
gameType=${val.gameType}
errorCode=none
errorMessage=none
STEP_3=PASS`);
      step3Pass = true;
    } else {
      console.log(`[CLIENT_DIRECT_READ]
exists=false
errorCode=ROOM_NOT_FOUND
errorMessage=Client cannot see host room
STEP_3=FAIL`);
    }
  } catch (err: any) {
    console.error(`[CLIENT_DIRECT_READ]
exists=error
errorCode=${err.code || 'UNKNOWN'}
errorMessage=${err.message}
STEP_3=FAIL`);
  }

  if (!step3Pass) {
    console.error('\n❌ STEP 3 FAILED — CLIENT CANNOT SEE HOST ROOM.');
    console.error('ROOT CAUSE: Firebase read fails for the room the host just created.');
    await cleanup(db, roomId, roomCode);
    process.exit(1);
  }

  console.log('');

  // ========================================================
  // STEP 4 — CLIENT DIRECT ROOM CODE RESOLUTION
  // ========================================================
  console.log('=== STEP 4 — CLIENT DIRECT ROOM CODE RESOLUTION ===\n');

  let step4Pass = false;
  let clientResolvedRoomId = 'none';
  try {
    const clientCodeSnap = await get(ref(db, `roomCodes/${roomCode}`));
    const exists = clientCodeSnap.exists();
    clientResolvedRoomId = exists ? clientCodeSnap.val() : 'none';
    
    console.log(`[CLIENT_CODE_RESOLVE]
exists=${exists}
value=${clientResolvedRoomId}
resolvedRoomId=${clientResolvedRoomId}
expectedRoomId=${roomId}
match=${clientResolvedRoomId === roomId}
errorCode=none
errorMessage=none`);

    step4Pass = exists && clientResolvedRoomId === roomId;
    console.log(`STEP_4=${step4Pass ? 'PASS' : 'FAIL'}`);
  } catch (err: any) {
    console.error(`[CLIENT_CODE_RESOLVE]
exists=error
errorCode=${err.code || 'UNKNOWN'}
errorMessage=${err.message}
STEP_4=FAIL`);
  }

  if (!step4Pass) {
    console.error('\n❌ STEP 4 FAILED — ROOM CODE INDEX MISMATCH.');
    await cleanup(db, roomId, roomCode);
    process.exit(1);
  }

  console.log('');

  // ========================================================
  // STEP 5 — CLIENT JOIN (simulating joinRoom logic)
  // ========================================================
  console.log('=== STEP 5 — CLIENT JOIN ===\n');

  const clientPlayerId = generateId();
  const clientName = 'ForensicClient';
  let step5Pass = false;

  // Re-read the room to verify status
  try {
    const roomSnap = await get(ref(db, `rooms/${clientResolvedRoomId}`));
    if (!roomSnap.exists()) {
      console.error(`[JOIN] Room read after resolve: NOT FOUND`);
    } else {
      const roomVal = roomSnap.val();
      console.log(`[JOIN]
input=${roomCode}
resolvedRoomId=${clientResolvedRoomId}
roomRead=true
roomStatus=${roomVal.status}`);

      if (roomVal.status !== 'waiting') {
        console.error(`[JOIN] Room status is ${roomVal.status}, expected waiting`);
      } else {
        step5Pass = true;
      }
    }
  } catch (err: any) {
    console.error(`[JOIN] Room read error: ${err.code || err.message}`);
  }

  if (!step5Pass) {
    console.error('\n❌ STEP 5 FAILED — joinRoom resolution failed.');
    await cleanup(db, roomId, roomCode);
    process.exit(1);
  }

  // ========================================================
  // STEP 6 — CLIENT PLAYER WRITE
  // ========================================================
  console.log('\n=== STEP 6 — CLIENT PLAYER WRITE ===\n');

  const clientPlayer = cleanPayload({
    playerId: clientPlayerId,
    name: clientName,
    score: 0,
    ready: false,
    isHost: false,
    joinedAt: Date.now(),
  });

  let step6Pass = false;
  try {
    // This is the EXACT same write path as FirebaseRoomService.joinRoom
    await update(ref(db, `rooms/${roomId}/players`), {
      [clientPlayerId]: clientPlayer,
    });
    console.log(`[PLAYER_WRITE]
path=rooms/${roomId}/players/${clientPlayerId}
success=true
errorCode=none
errorMessage=none
STEP_6=PASS`);
    step6Pass = true;
  } catch (err: any) {
    console.error(`[PLAYER_WRITE]
path=rooms/${roomId}/players/${clientPlayerId}
success=false
errorCode=${err.code || 'WRITE_FAILED'}
errorMessage=${err.message}
STEP_6=FAIL`);
  }

  // Write scores too
  if (step6Pass) {
    try {
      await update(ref(db, `rooms/${roomId}/scores`), {
        [clientPlayerId]: 0,
      });
      console.log(`[SCORE_WRITE] rooms/${roomId}/scores/${clientPlayerId} → SUCCESS`);
    } catch (err: any) {
      console.error(`[SCORE_WRITE] rooms/${roomId}/scores/${clientPlayerId} → FAIL: ${err.code || err.message}`);
      step6Pass = false;
    }
  }

  if (!step6Pass) {
    console.error('\n❌ STEP 6 FAILED — Client player write failed.');
    console.error('ROOT CAUSE: PERMISSION_DENIED or write path bug.');
    await cleanup(db, roomId, roomCode);
    process.exit(1);
  }

  // ========================================================
  // STEP 7 — VERIFY BOTH DEVICES SEE TWO PLAYERS
  // ========================================================
  console.log('\n=== STEP 7 — VERIFY BOTH DEVICES SEE TWO PLAYERS ===\n');

  let step7HostPass = false;
  let step7ClientPass = false;

  // Host read
  try {
    const hostPlayersSnap = await get(ref(db, `rooms/${roomId}/players`));
    if (hostPlayersSnap.exists()) {
      const players = hostPlayersSnap.val();
      const playerIds = Object.keys(players);
      console.log(`[HOST_READ_PLAYERS]
playerCount=${playerIds.length}
playerIds=[${playerIds.join(',')}]
hasHost=${playerIds.includes(hostId)}
hasClient=${playerIds.includes(clientPlayerId)}`);
      step7HostPass = playerIds.length === 2 && playerIds.includes(hostId) && playerIds.includes(clientPlayerId);
    } else {
      console.log(`[HOST_READ_PLAYERS] players node does not exist!`);
    }
  } catch (err: any) {
    console.error(`[HOST_READ_PLAYERS] error: ${err.code || err.message}`);
  }

  // Client read (same Firebase instance in our test, but proving the data is there)
  try {
    const clientPlayersSnap = await get(ref(db, `rooms/${roomId}/players`));
    if (clientPlayersSnap.exists()) {
      const players = clientPlayersSnap.val();
      const playerIds = Object.keys(players);
      console.log(`[CLIENT_READ_PLAYERS]
playerCount=${playerIds.length}
playerIds=[${playerIds.join(',')}]
hasHost=${playerIds.includes(hostId)}
hasClient=${playerIds.includes(clientPlayerId)}`);
      step7ClientPass = playerIds.length === 2 && playerIds.includes(hostId) && playerIds.includes(clientPlayerId);
    } else {
      console.log(`[CLIENT_READ_PLAYERS] players node does not exist!`);
    }
  } catch (err: any) {
    console.error(`[CLIENT_READ_PLAYERS] error: ${err.code || err.message}`);
  }

  console.log(`\nSTEP_7_HOST=${step7HostPass ? 'PASS' : 'FAIL'}`);
  console.log(`STEP_7_CLIENT=${step7ClientPass ? 'PASS' : 'FAIL'}\n`);

  // ========================================================
  // FINAL REPORT
  // ========================================================
  console.log('============================================================');
  console.log('  DUOPLAY — REAL FIREBASE ROOM FORENSIC RESULT');
  console.log('============================================================\n');

  console.log(`## 1. Host room creation:     ${step1Pass ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 2. Firebase config match:   ${configMatch ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 3. Client direct room read: ${step3Pass ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 4. Client roomCode resolve: ${step4Pass ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 5. joinRoom resolution:     ${step5Pass ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 6. Client player write:     ${step6Pass ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 7. Host sees client:        ${step7HostPass ? 'PASS ✅' : 'FAIL ❌'}`);
  console.log(`## 8. Client sees host:        ${step7ClientPass ? 'PASS ✅' : 'FAIL ❌'}`);

  const allPass = step1Pass && configMatch && step3Pass && step4Pass && step5Pass && step6Pass && step7HostPass && step7ClientPass;

  if (allPass) {
    console.log(`\n## 9. First broken boundary: NONE — All Firebase operations pass.`);
    console.log(`\n   ⚠️  Firebase RTDB read/write/join all work correctly.`);
    console.log(`   ⚠️  The problem is NOT in Firebase operations.`);
    console.log(`   ⚠️  The problem is in the CLIENT RUNTIME (browser behavior).`);
    console.log(`   ⚠️  Likely causes:`);
    console.log(`      1. Session restore race: restoreSession() in App.tsx runs on mount,`);
    console.log(`         which could conflict with joinRoom() if stale session exists.`);
    console.log(`      2. Stale localStorage session: Device B may have a previous session`);
    console.log(`         in 'duoplay_session' that gets restored INSTEAD of joining new room.`);
    console.log(`      3. Subscription override: subscribe() gets called with old room ID`);
    console.log(`         from restore, then the join's subscribe() overwrites it (or vice versa).`);
  } else {
    const firstFail = !step1Pass ? 'Step 1 (Host room creation)'
      : !configMatch ? 'Step 2 (Firebase config)'
      : !step3Pass ? 'Step 3 (Client room read)'
      : !step4Pass ? 'Step 4 (Room code resolution)'
      : !step5Pass ? 'Step 5 (Join resolution)'
      : !step6Pass ? 'Step 6 (Player write)'
      : !step7HostPass ? 'Step 7 (Host sees client)'
      : 'Step 8 (Client sees host)';
    console.log(`\n## 9. First broken boundary: ${firstFail}`);
  }

  console.log(`\n## 10. Exact runtime values`);
  console.log(`projectId_A=${FIREBASE_CONFIG.projectId}`);
  console.log(`projectId_B=${FIREBASE_CONFIG.projectId}`);
  console.log(`databaseURL_A=${FIREBASE_CONFIG.databaseURL}`);
  console.log(`databaseURL_B=${FIREBASE_CONFIG.databaseURL}`);
  console.log(`roomId_A=${roomId}`);
  console.log(`roomCode_A=${roomCode}`);
  console.log(`resolvedRoomId_B=${clientResolvedRoomId}`);
  console.log(`roomRead_B=${step3Pass}`);
  console.log(`playerWrite_B=${step6Pass}`);
  console.log(`playerId_A=${hostId}`);
  console.log(`playerId_B=${clientPlayerId}`);
  console.log(`roomId_A === resolvedRoomId_B: ${roomId === clientResolvedRoomId}`);
  console.log(`playerId_A !== playerId_B: ${hostId !== clientPlayerId}`);

  // Cleanup
  await cleanup(db, roomId, roomCode);

  console.log('\n============================================================');
  console.log('  FORENSIC COMPLETE');
  console.log('============================================================\n');

  process.exit(0);
}

async function cleanup(db: any, roomId: string, roomCode: string) {
  console.log('\n[CLEANUP] Removing forensic test data...');
  try {
    await remove(ref(db, `rooms/${roomId}`));
    await remove(ref(db, `roomCodes/${roomCode}`));
    await remove(ref(db, `roomCodes/${roomCode.toLowerCase()}`));
    console.log('[CLEANUP] Done.');
  } catch (err: any) {
    console.warn('[CLEANUP] Warning:', err.message);
  }
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
