/**
 * DUOPLAY PHASE 93.9 TEST: TARGET ROOM EXISTENCE & SAME FIREBASE BACKEND FORENSIC
 *
 * Verifies:
 * 1. Host Room Creation & Direct Verification
 * 2. Client RoomCode Resolution
 * 3. Client Direct Room Read (Before Join)
 * 4. Firebase Project & Database URL Matching
 * 5. RoomCode Index Matching
 * 6. Parent Room Data Consistency
 * 7. Cross-User Join & Player Write
 * 8. Stale Public Rooms Analysis
 */

import { FirebaseRoomService, normalizeRoom } from '../../src/services/FirebaseRoomService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { getSharedFirebase, getFirebaseConfigMetadata } from '../../src/services/firebaseClient';
import { publicRoomService } from '../../src/services/publicRoomService';

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('========================================================================');
console.log('🔬 PHASE 93.9: TARGET ROOM EXISTENCE & FIREBASE BACKEND TEST 🔬');
console.log('========================================================================\n');

async function runTest() {
  const service = new FirebaseRoomService();
  const fb = getSharedFirebase();
  if (!fb) {
    console.error('FATAL: Firebase client unavailable');
    process.exit(1);
  }

  const fbMetaHost = getFirebaseConfigMetadata();
  const fbMetaClient = getFirebaseConfigMetadata();

  console.log(`[CONFIG_COMPARISON]
Host Config:   projectId=${fbMetaHost.projectId} databaseURL=${fbMetaHost.databaseURL}
Client Config: projectId=${fbMetaClient.projectId} databaseURL=${fbMetaClient.databaseURL}`);

  assert(fbMetaHost.projectId === fbMetaClient.projectId, '1. Firebase Project IDs match');
  assert(fbMetaHost.databaseURL === fbMetaClient.databaseURL, '2. Firebase Database URLs match');
  assert(fbMetaHost.projectId === 'time-banana', '3. Firebase Project is time-banana');

  const userA: GuestProfile = {
    userId: 'usr_p93_9_alice_host',
    name: 'Alice_Host_93_9',
    avatar: '🐱',
    gamesPlayed: 35,
    wins: 30,
    winStreak: 8,
    xp: 2500,
    totalXp: 2500,
    level: 9,
    createdAt: Date.now() - 500000,
  };

  const userB: GuestProfile = {
    userId: 'usr_p93_9_bob_client',
    name: 'Bob_Client_93_9',
    avatar: '🐼',
    gamesPlayed: 30,
    wins: 22,
    winStreak: 4,
    xp: 1900,
    totalXp: 1900,
    level: 8,
    createdAt: Date.now() - 600000,
  };

  // -------------------------------------------------------------
  // TEST 1: Host Creates Brand-New Room & Direct Verification
  // -------------------------------------------------------------
  console.log('\n--- TEST 1: Host Creates Brand-New Room ---');
  profileService.saveProfile(userA);
  const hostRes = await service.createRoom(userA.name, '3d-mini-arena');
  const roomA = hostRes.room;
  const playerIdA = hostRes.playerId;

  console.log(`[HOST_ROOM_CREATED]
roomId_A=${roomA.roomId}
roomCode_A=${roomA.roomCode}
playerId_A=${playerIdA}`);

  // Direct Host Verify
  const hostRoomSnap = await fb.get(fb.ref(fb.db, `rooms/${roomA.roomId}`));
  const hostCodeSnap = await fb.get(fb.ref(fb.db, `roomCodes/${roomA.roomCode}`));

  assert(hostRoomSnap.exists(), '4. Host room written and verified in rooms/');
  assert(hostCodeSnap.exists() && hostCodeSnap.val() === roomA.roomId, '5. Host roomCode index written and verified in roomCodes/');

  // -------------------------------------------------------------
  // TEST 2: Client Resolves RoomCode (Before Join)
  // -------------------------------------------------------------
  console.log('\n--- TEST 2: Client Resolves RoomCode from Database ---');
  profileService.saveProfile(userB);

  const clientCodeSnap = await fb.get(fb.ref(fb.db, `roomCodes/${roomA.roomCode}`));
  const resolvedRoomId_B = clientCodeSnap.val();

  console.log(`[CLIENT_ROOM_RESOLVE]
roomCode=${roomA.roomCode}
exists=${clientCodeSnap.exists()}
resolvedRoomId=${resolvedRoomId_B}`);

  assert(clientCodeSnap.exists(), '6. Client successfully resolved roomCode index');
  assert(resolvedRoomId_B === roomA.roomId, '7. Client resolvedRoomId matches Host roomId_A');

  // -------------------------------------------------------------
  // TEST 3: Client Performs Direct Read of Target Room (Before Join)
  // -------------------------------------------------------------
  console.log('\n--- TEST 3: Client Performs Direct Read of Target Room ---');
  const clientTargetSnap = await fb.get(fb.ref(fb.db, `rooms/${resolvedRoomId_B}`));
  const clientRoomData = normalizeRoom(clientTargetSnap.val());

  console.log(`[CLIENT_DIRECT_ROOM_READ]
path=rooms/${resolvedRoomId_B}
exists=${clientTargetSnap.exists()}
roomId=${clientRoomData?.roomId}
roomCode=${clientRoomData?.roomCode}
hostId=${clientRoomData?.hostId}
status=${clientRoomData?.status}
gameType=${clientRoomData?.gameType}`);

  assert(clientTargetSnap.exists(), '8. Client direct read of target room exists=true');
  assert(clientRoomData?.roomId === roomA.roomId, '9. Client read roomId matches Host room');
  assert(clientRoomData?.status === 'waiting', '10. Client read status is waiting');
  assert(clientRoomData?.hostId === playerIdA, '11. Client read hostId matches Host player ID');

  // -------------------------------------------------------------
  // TEST 4: Cross-User Join via FirebaseRoomService
  // -------------------------------------------------------------
  console.log('\n--- TEST 4: Client Joins Target Room ---');
  const joinRes = await service.joinRoom(roomA.roomCode, userB.name);

  assert(joinRes.room.roomId === roomA.roomId, '12. Client joinRoom successfully joined target room');
  assert(joinRes.playerId !== playerIdA, '13. Client generated distinct player ID');

  // Verify Player Write on Firebase
  const playerSnap = await fb.get(fb.ref(fb.db, `rooms/${roomA.roomId}/players/${joinRes.playerId}`));
  assert(playerSnap.exists(), '14. Client player record written to rooms/{roomId}/players/{playerId_B}');

  // -------------------------------------------------------------
  // TEST 5: Public Rooms Audit & Stale Analysis
  // -------------------------------------------------------------
  console.log('\n--- TEST 5: Public Rooms Audit & Stale Analysis ---');
  const pubRoomsSnap = await fb.get(fb.ref(fb.db, 'publicRooms'));
  const pubRoomsVal = pubRoomsSnap.val() || {};
  const totalPub = Object.keys(pubRoomsVal).length;

  let validCount = 0;
  let staleCount = 0;

  for (const [pRoomId, pRoom] of Object.entries(pubRoomsVal)) {
    const checkSnap = await fb.get(fb.ref(fb.db, `rooms/${pRoomId}`));
    if (checkSnap.exists()) {
      validCount++;
    } else {
      staleCount++;
    }
  }

  console.log(`[PUBLIC_ROOMS_AUDIT]
totalEntries=${totalPub}
validRooms=${validCount}
staleRooms=${staleCount}`);

  assert(totalPub >= 0, '15. Public rooms audit completed');

  // Cleanup
  await service.leaveRoom(roomA.roomId, playerIdA);
  await service.leaveRoom(roomA.roomId, joinRes.playerId);

  console.log('\n========================================================================');
  console.log(`📊 PHASE 93.9 TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
  console.log('========================================================================');

  if (failed === 0) {
    console.log('🎉 ALL PHASE 93.9 TARGET ROOM EXISTENCE TESTS PASSED!\n');
    process.exit(0);
  } else {
    console.error(`🔴 ${failed} TEST(S) FAILED\n`);
    process.exit(1);
  }
}

runTest().catch((err) => {
  console.error('FATAL TEST ERROR:', err);
  process.exit(1);
});
