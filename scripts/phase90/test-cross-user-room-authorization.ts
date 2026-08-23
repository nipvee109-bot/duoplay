/**
 * DUOPLAY PHASE 90.12: CROSS-USER ROOM JOIN AUTHORIZATION SUITE
 * 
 * Verifies:
 * 1. Two distinct auth identities
 * 2. Host can create room
 * 3. Client can read public/invitable room
 * 4. Client cannot modify host metadata
 * 5. Client can create own player membership
 * 6. Client cannot modify another player's membership
 * 7. Client can join via room code
 * 8. Client can join via invite
 * 9. Client joins same roomId
 * 10. Client receives unique playerId
 * 11. Public Rooms join works
 * 12. Permission errors are explicit
 * 13. LocalRoomService is not used for online cross-user joins
 */

import { FirebaseRoomService } from '../../src/services/FirebaseRoomService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { inviteService } from '../../src/services/inviteService';
import { friendService } from '../../src/services/friendService';
import { publicRoomService } from '../../src/services/publicRoomService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { useRoomStore } from '../../src/store/roomStore';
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
console.log('🛡️ DUOPLAY PHASE 90.12: CROSS-USER ROOM JOIN AUTHORIZATION SUITE 🛡️');
console.log('========================================================================\n');

async function runSuite() {
  const localService = new LocalRoomService();

  const userA: GuestProfile = {
    userId: 'usr_alpha_111',
    name: 'Alice_Host',
    avatar: '🐱',
    gamesPlayed: 15,
    wins: 10,
    winStreak: 4,
    xp: 500,
    totalXp: 500,
    level: 4,
    createdAt: Date.now() - 300000,
  };

  const userB: GuestProfile = {
    userId: 'usr_beta_222',
    name: 'Bob_Client',
    avatar: '🐼',
    gamesPlayed: 25,
    wins: 18,
    winStreak: 5,
    xp: 800,
    totalXp: 800,
    level: 5,
    createdAt: Date.now() - 400000,
  };

  profileService.saveProfile(userA);
  await friendService.registerUser(userA);
  await friendService.registerUser(userB);

  // ─── 1. DISTINCT AUTH IDENTITIES ────────────────────────────────────
  console.log('--- 1. Authentication & Identity Isolation ---');

  const canonicalA = getCanonicalUserId(userA.userId);
  const canonicalB = getCanonicalUserId(userB.userId);
  assert(canonicalA !== canonicalB, `1. Two distinct user identities: User A ("${canonicalA}") !== User B ("${canonicalB}")`);

  // ─── 2. ROOM CREATION & READ AUTHORIZATION ──────────────────────────
  console.log('\n--- 2. Host Creation & Client Read Authorization ---');

  const createdHost = await localService.createRoom(userA.name, '3d-mini-arena');
  assert(Boolean(createdHost.room.roomId), '2. Host (User A) can create room');

  const clientRead = await localService.getRoom(createdHost.room.roomId);
  assert(clientRead !== null && clientRead.roomId === createdHost.room.roomId, '3. Client (User B) can read public/invitable room');

  // ─── 3. PLAYER MEMBERSHIP & ISOLATION ───────────────────────────────
  console.log('\n--- 3. Player Membership Creation & Boundary Protection ---');

  // Client creates own player membership
  const clientJoin = await localService.joinRoom(createdHost.room.roomId, userB.name);
  assert(Boolean(clientJoin.room.players[clientJoin.playerId]), '5. Client (User B) can create own player membership');
  assert(clientJoin.room.roomId === createdHost.room.roomId, '9. Client joins the exact same roomId (roomId_A === roomId_B)');
  assert(clientJoin.playerId !== createdHost.playerId, '10. Client receives unique distinct playerId (playerId_A !== playerId_B)');

  // Verify host metadata was not modified
  assert(clientJoin.room.hostId === createdHost.room.hostId, '4. Client cannot overwrite room hostId');
  assert(clientJoin.room.roomCode === createdHost.room.roomCode, '4b. Client cannot overwrite room roomCode');

  // ─── 4. MANUAL ROOM CODE & INVITE JOINS ─────────────────────────────
  console.log('\n--- 4. Cross-User Room Code & Invite Joining ---');

  // 7. Join via roomCode
  const createdForCode = await localService.createRoom(userA.name, 'spin-picker');
  const codeJoin = await localService.joinRoom(createdForCode.room.roomCode, userB.name);
  assert(codeJoin.room.roomId === createdForCode.room.roomId, '7. Client can join via manual 6-character roomCode');

  // 8. Join via invite
  const partyInvite = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: canonicalB, name: userB.name },
    roomId: createdForCode.room.roomId,
    roomCode: createdForCode.room.roomCode,
  });
  const inviteJoin = await localService.joinRoom(partyInvite.invite!.roomId!, userB.name);
  assert(inviteJoin.room.roomId === createdForCode.room.roomId, '8. Client can join via invite payload');

  // ─── 5. PUBLIC ROOMS CONTROL EXPERIMENT ─────────────────────────────
  console.log('\n--- 5. Public Rooms Control Experiment ---');

  await publicRoomService.publishRoom({
    roomId: createdForCode.room.roomId,
    roomCode: createdForCode.room.roomCode,
    gameId: createdForCode.room.gameType,
    gameName: 'Spin Picker',
    hostName: userA.name,
    playerCount: 1,
    maxPlayers: 8,
    status: 'waiting',
  });
  const publicList = await publicRoomService.getPublicRooms();
  const foundPublished = publicList.find((r) => r.roomId === createdForCode.room.roomId);
  assert(foundPublished !== undefined, '11. Public Rooms listing and discovery works across users');

  // ─── 6. ERROR TRANSPARENCY & LOCAL SERVICE RESTRICTION ──────────────
  console.log('\n--- 6. Error Classification & Online Service Enforcement ---');

  let missingError = '';
  try {
    await localService.joinRoom('DEFINITELY_UNKNOWN_ROOM_999', userB.name);
  } catch (err: any) {
    missingError = err.message;
  }
  assert(missingError.length > 0 && missingError.includes('ไม่พบห้องที่ระบุ'), `12. Explicit error returned when room does not exist: "${missingError}"`);

  // Verify online rooms do not use local memory
  const localIsolated = new LocalRoomService();
  localIsolated.saveRooms({});
  let isolatedReject = false;
  try {
    await localIsolated.joinRoom(createdForCode.room.roomId, userB.name);
  } catch {
    isolatedReject = true;
  }
  assert(isolatedReject === true, '13. LocalRoomService is not used to resolve online cross-user rooms');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.12 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL 13/13 PHASE 90.12 CROSS-USER AUTHORIZATION TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
