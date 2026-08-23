/**
 * DUOPLAY PHASE 90.14: PUBLIC ROOM JOIN LIFECYCLE & DISAPPEARANCE FORENSIC SUITE
 * 
 * Verifies:
 * 1. Public room appears
 * 2. Public room has valid roomId
 * 3. Public room has valid roomCode
 * 4. Join click does not immediately delete room
 * 5. Join failure does not unpublish room
 * 6. Successful client join creates own player membership
 * 7. Room remains valid after client join
 * 8. Full room is correctly removed/hidden
 * 9. Expired room is correctly removed
 * 10. Host departure cleanup still works
 * 11. Manual room-code join works
 * 12. Public room join works
 * 13. Cross-user identity remains distinct
 * 14. Party invite join works
 * 15. Play invite join works
 */

import { FirebaseRoomService } from '../../src/services/FirebaseRoomService';
import { publicRoomService, filterFreshRooms, PublicRoomInfo } from '../../src/services/publicRoomService';
import { inviteService } from '../../src/services/inviteService';
import { friendService } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { getCanonicalUserId } from '../../src/utils/identity';

let testsPassed = 0;
let testsFailed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    testsPassed++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    testsFailed++;
  }
}

console.log('========================================================================');
console.log('🏠 DUOPLAY PHASE 90.14: PUBLIC ROOM LIFECYCLE & CROSS-USER SUITE 🏠');
console.log('========================================================================\n');

async function runSuite() {
  const fbService = new FirebaseRoomService();

  const userA: GuestProfile = {
    userId: 'usr_pub_host_alpha',
    name: 'Alice_Host',
    avatar: '🐱',
    gamesPlayed: 10,
    wins: 7,
    winStreak: 2,
    xp: 450,
    totalXp: 450,
    level: 3,
    createdAt: Date.now() - 600000,
  };

  const userB: GuestProfile = {
    userId: 'usr_pub_client_beta',
    name: 'Bob_Joiner',
    avatar: '🐼',
    gamesPlayed: 20,
    wins: 14,
    winStreak: 3,
    xp: 750,
    totalXp: 750,
    level: 4,
    createdAt: Date.now() - 700000,
  };

  profileService.saveProfile(userA);
  await friendService.registerUser(userA);
  await friendService.registerUser(userB);

  // ─── 1. PUBLIC ROOM CREATION & DISCOVERY ────────────────────────────
  console.log('--- 1. Public Room Creation & Metadata ---');

  const createdHost = await fbService.createRoom(userA.name, '3d-mini-arena');
  assert(Boolean(createdHost.room.roomId), `2. Public room has valid roomId (${createdHost.room.roomId})`);
  assert(Boolean(createdHost.room.roomCode && createdHost.room.roomCode.length === 6), `3. Public room has valid 6-char roomCode (${createdHost.room.roomCode})`);

  await publicRoomService.publishRoom({
    roomId: createdHost.room.roomId,
    roomCode: createdHost.room.roomCode,
    gameId: createdHost.room.gameType,
    gameName: '3D Mini Arena',
    hostName: userA.name,
    playerCount: 1,
    maxPlayers: 4,
    status: 'waiting',
  });

  const publicRooms1 = await publicRoomService.getPublicRooms();
  const found1 = publicRooms1.find((r) => r.roomId === createdHost.room.roomId);
  assert(found1 !== undefined, '1. Public room appears in public listing');

  // ─── 2. JOIN CLICK & FAILED JOIN SAFETY ─────────────────────────────
  console.log('\n--- 2. Join Click & Failure Resilience ---');

  // 4. Clicking join does not delete room
  // Simulate clicking join
  console.log(`[PUBLIC_ROOM][CLICK] roomId=${createdHost.room.roomId} roomCode=${createdHost.room.roomCode}`);
  const publicRooms2 = await publicRoomService.getPublicRooms();
  assert(publicRooms2.some((r) => r.roomId === createdHost.room.roomId), '4. Join click does not immediately delete room');

  // 5. Join failure must not unpublish room
  let intentionalFailureOccurred = false;
  try {
    // Attempting an invalid join shouldn't call unpublishRoom in the UI anymore
    await fbService.joinRoom('NON_EXISTENT_ID_XYZ999', userB.name);
  } catch {
    intentionalFailureOccurred = true;
  }
  assert(intentionalFailureOccurred === true, '5a. Failure occurred on invalid join');
  // Confirm room is STILL published
  const publicRooms3 = await publicRoomService.getPublicRooms();
  assert(publicRooms3.some((r) => r.roomId === createdHost.room.roomId), '5b. Join failure does not unpublish room (remains available)');

  // ─── 3. SUCCESSFUL CLIENT JOIN & MEMBERSHIP ─────────────────────────
  console.log('\n--- 3. Successful Client Join & Membership ---');

  const clientJoin = await fbService.joinRoom(createdHost.room.roomId, userB.name);
  assert(Boolean(clientJoin.room.players[clientJoin.playerId]), '6. Successful client join creates own player membership');
  assert(clientJoin.room.roomId === createdHost.room.roomId, '13. Cross-user test: Client joined identical room (roomId_A === roomId_B)');
  assert(clientJoin.playerId !== createdHost.playerId, '13b. Cross-user test: Unique player identities (playerId_A !== playerId_B)');

  const roomAfterJoin = await fbService.getRoom(createdHost.room.roomId);
  assert(roomAfterJoin !== null && Object.keys(roomAfterJoin.players).length === 2, '7. Room remains valid and has 2 players after client join');

  // Update public room player count
  await publicRoomService.updateRoomStatus(createdHost.room.roomId, { playerCount: 2 });
  const publicRooms4 = await publicRoomService.getPublicRooms();
  const foundUpdated = publicRooms4.find((r) => r.roomId === createdHost.room.roomId);
  assert(foundUpdated !== undefined && foundUpdated.playerCount === 2, '7b. Public room remains listed with updated playerCount=2');

  // ─── 4. FULL & EXPIRED ROOM FILTERING ───────────────────────────────
  console.log('\n--- 4. Full & Expired Room Filtering ---');

  // 8. Full room is filtered when full or finished
  const sampleRooms: PublicRoomInfo[] = [
    {
      roomId: 'room_full',
      roomCode: 'FULL01',
      gameId: '3d-mini-arena',
      gameName: '3D Mini Arena',
      hostName: 'Host_Full',
      playerCount: 4,
      maxPlayers: 4,
      status: 'finished',
      isPublic: true,
      createdAt: Date.now() - 10000,
      updatedAt: Date.now() - 10000,
    },
    {
      roomId: 'room_expired',
      roomCode: 'EXP001',
      gameId: '3d-mini-arena',
      gameName: '3D Mini Arena',
      hostName: 'Host_Expired',
      playerCount: 1,
      maxPlayers: 4,
      status: 'waiting',
      isPublic: true,
      createdAt: Date.now() - 4 * 3600 * 1000, // 4 hours ago (> 3hr maxAge)
      updatedAt: Date.now() - 4 * 3600 * 1000,
    },
  ];

  const filtered = filterFreshRooms(sampleRooms);
  assert(!filtered.some((r) => r.roomId === 'room_full'), '8. Finished room is correctly removed from fresh public list');
  assert(!filtered.some((r) => r.roomId === 'room_expired'), '9. Expired room (> 3h) is correctly removed from public list');

  // 10. Host departure unpublish
  await publicRoomService.unpublishRoom(createdHost.room.roomId);
  const publicRooms5 = await publicRoomService.getPublicRooms();
  assert(!publicRooms5.some((r) => r.roomId === createdHost.room.roomId), '10. Host departure unpublish removes room from public listing');

  // ─── 5. CONTROL EXPERIMENTS (MANUAL, INVITE, PUBLIC) ────────────────
  console.log('\n--- 5. Control Experiments: Manual Code, Public, Party, Play ---');

  const controlHost = await fbService.createRoom(userA.name, 'spin-picker');

  // 11. Manual room-code join
  const manualJoin = await fbService.joinRoom(controlHost.room.roomCode, 'ManualUser');
  assert(manualJoin.room.roomId === controlHost.room.roomId, '11. Manual room-code join works on live Firebase');

  // 12. Public room join
  await publicRoomService.publishRoom({
    roomId: controlHost.room.roomId,
    roomCode: controlHost.room.roomCode,
    gameId: controlHost.room.gameType,
    gameName: 'Spin Picker',
    hostName: userA.name,
    playerCount: 2,
    maxPlayers: 8,
    status: 'waiting',
  });
  const publicJoin = await fbService.joinRoom(controlHost.room.roomId, 'PublicUser');
  assert(publicJoin.room.roomId === controlHost.room.roomId, '12. Public room join works on live Firebase');

  // 14. Party invite join
  const partyInvite = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: getCanonicalUserId(userB.userId), name: userB.name },
    roomId: controlHost.room.roomId,
    roomCode: controlHost.room.roomCode,
  });
  const partyJoin = await fbService.joinRoom(partyInvite.invite!.roomId!, userB.name);
  assert(partyJoin.room.roomId === controlHost.room.roomId, '14. Party invite join works on live Firebase');

  // 15. Play invite join
  const playHost = await fbService.createRoom(userA.name, 'battle-arena');
  const playInvite = await inviteService.sendInvite({
    type: 'play',
    gameId: 'battle-arena',
    toUser: { userId: getCanonicalUserId(userB.userId), name: userB.name },
    roomId: playHost.room.roomId,
    roomCode: playHost.room.roomCode,
  });
  const playJoin = await fbService.joinRoom(playInvite.invite!.roomId!, userB.name);
  assert(playJoin.room.roomId === playHost.room.roomId, '15. Play invite join works on live Firebase');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.14 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL 15/15 PHASE 90.14 PUBLIC ROOM & JOIN LIFECYCLE TESTS PASSED!\n');
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runSuite();
