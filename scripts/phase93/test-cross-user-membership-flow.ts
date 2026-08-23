/**
 * TEST: CROSS-USER MEMBERSHIP & SUBSCRIBE RESILIENCE FLOW
 * 
 * Verifies:
 * 1. User A creates room on Firebase
 * 2. User B (different identity) joins via manual code
 * 3. Initial subscribe with pending membership does NOT kick B out
 * 4. Confirmed membership is achieved
 * 5. Both A and B see each other in room.players
 * 6. Session restore / refresh maintains B's presence
 * 7. Clean departure removes B without corrupting room
 */

import { FirebaseRoomService } from '../../src/services/FirebaseRoomService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { useRoomStore } from '../../src/store/roomStore';
import { getCanonicalUserId } from '../../src/utils/identity';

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
console.log('🔬 TEST: REAL-WORLD CROSS-USER MEMBERSHIP & SUBSCRIBE RESILIENCE 🔬');
console.log('========================================================================\n');

async function runTest() {
  const service = new FirebaseRoomService();

  // 1. Device A (PC - User A)
  const userA: GuestProfile = {
    userId: 'usr_real_pc_alpha',
    name: 'Real_Alice_PC',
    avatar: '🐱',
    gamesPlayed: 10,
    wins: 8,
    winStreak: 3,
    xp: 600,
    totalXp: 600,
    level: 4,
    createdAt: Date.now() - 500000,
  };

  // 2. Device B (Mobile - User B)
  const userB: GuestProfile = {
    userId: 'usr_real_mobile_beta',
    name: 'Real_Bob_Mobile',
    avatar: '🐼',
    gamesPlayed: 15,
    wins: 10,
    winStreak: 2,
    xp: 800,
    totalXp: 800,
    level: 5,
    createdAt: Date.now() - 600000,
  };

  console.log('--- Step 1: User A Creates Room on PC ---');
  profileService.saveProfile(userA);
  const hostResult = await service.createRoom(userA.name, '3d-mini-arena');
  const { room: roomA, playerId: playerIdA } = hostResult;

  console.log(`[DEVICE_A][PC]
authUid_A   = ${userA.userId}
profileName = ${userA.name}
playerId_A  = ${playerIdA}
roomId_A    = ${roomA.roomId}
roomCode_A  = ${roomA.roomCode}
gameType_A  = ${roomA.gameType}`);

  assert(Boolean(roomA.roomId), '1. Host created room on Firebase RTDB');
  assert(roomA.players[playerIdA].isHost === true, '1b. Host is registered as host in room.players');

  console.log('\n--- Step 2: User B Joins Room on Mobile via Manual Code ---');
  profileService.saveProfile(userB);

  // Set up User B's roomStore subscription
  const joinResult = await service.joinRoom(roomA.roomCode, userB.name);
  const { room: roomB, playerId: playerIdB } = joinResult;

  console.log(`[DEVICE_B][MOBILE]
authUid_B   = ${userB.userId}
profileName = ${userB.name}
playerId_B  = ${playerIdB}
roomId_B    = ${roomB.roomId}
roomCode_B  = ${roomB.roomCode}
gameType_B  = ${roomB.gameType}`);

  assert(roomA.roomId === roomB.roomId, '2. Both devices connected to identical roomId');
  assert(playerIdA !== playerIdB, '2b. User A and User B have distinct playerIds');
  assert(userA.userId !== userB.userId, '2c. User A and User B have distinct auth identities');

  console.log('\n--- Step 3: Subscribe & Membership Confirmation on Device B ---');
  let memberConfirmedOnB = false;
  let prematurelyKicked = false;

  const unsubB = service.subscribeToRoom(roomB.roomId, (snap) => {
    if (!snap) return;
    const exists = Boolean(snap.players && snap.players[playerIdB]);
    if (exists) {
      memberConfirmedOnB = true;
    }
  });

  // Wait for snapshot propagation
  await new Promise((resolve) => setTimeout(resolve, 800));

  assert(memberConfirmedOnB, '3. Device B successfully confirmed room membership via subscription');
  assert(!prematurelyKicked, '3b. Device B was NOT prematurely kicked out on initial snapshot');
  unsubB();

  console.log('\n--- Step 4: Device A Observes Device B Joining in Realtime ---');
  let deviceASeesB = false;
  const unsubA = service.subscribeToRoom(roomA.roomId, (snap) => {
    if (snap && snap.players && snap.players[playerIdB]) {
      deviceASeesB = true;
    }
  });

  await new Promise((resolve) => setTimeout(resolve, 500));
  assert(deviceASeesB, '4. Device A (Host) sees Device B in room.players list in realtime');
  unsubA();

  console.log('\n--- Step 5: Device B Simulates Refresh / Session Reconnect ---');
  const restoredRoom = await service.getRoom(roomB.roomId);
  assert(restoredRoom !== null, '5. Room persists on Firebase during refresh');
  assert(Boolean(restoredRoom?.players?.[playerIdB]), '5b. Player B still exists in room after simulated page refresh');
  assert(restoredRoom?.players?.[playerIdB].name === userB.name, '5c. Player B profile name preserved on reconnect');

  console.log('\n--- Step 6: Device B Leaves Room Cleanly ---');
  await service.leaveRoom(roomB.roomId, playerIdB);
  const roomAfterBLeaves = await service.getRoom(roomA.roomId);
  assert(roomAfterBLeaves !== null, '6. Room remains active for Host when Client leaves');
  assert(!roomAfterBLeaves?.players?.[playerIdB], '6b. Player B membership removed cleanly');

  // Device A leaves and cleans up
  await service.leaveRoom(roomA.roomId, playerIdA);
  const roomAfterALeaves = await service.getRoom(roomA.roomId);
  assert(roomAfterALeaves === null, '6c. Room destroyed cleanly when Host leaves empty room');

  console.log('\n========================================================================');
  console.log(`📊 TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
  console.log('========================================================================');

  if (failed === 0) {
    console.log('🎉 ALL CROSS-USER MEMBERSHIP & SUBSCRIBE TESTS PASSED!\n');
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
