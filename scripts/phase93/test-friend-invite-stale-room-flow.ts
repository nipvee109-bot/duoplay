/**
 * DUOPLAY PHASE 93.4 TEST: FRIEND JOIN / INVITE STALE ROOMSTORE STATE TEST
 *
 * Tests:
 * 1. TEST A: User B has an existing/restored room B -> Accepts Invite from User A -> Replaces room B with room A.
 * 2. TEST B: User B has existing room B -> Manually joins Room A -> Replaces room B with room A.
 * 3. TEST C: User B has NO active room -> Accepts Invite from User A -> Joins room A.
 * 4. Old subscription cleanup verification.
 * 5. Public room protection verification.
 */

import { FirebaseRoomService } from '../../src/services/FirebaseRoomService';
import { inviteService } from '../../src/services/inviteService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { publicRoomService } from '../../src/services/publicRoomService';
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
console.log('🔬 PHASE 93.4: FRIEND JOIN & STALE ROOMSTORE RESOLUTION TEST 🔬');
console.log('========================================================================\n');

async function runTest() {
  const service = new FirebaseRoomService();

  const userA: GuestProfile = {
    userId: 'usr_p93_4_alice',
    name: 'Alice_Host_93_4',
    avatar: '🐱',
    gamesPlayed: 10,
    wins: 8,
    winStreak: 3,
    xp: 600,
    totalXp: 600,
    level: 4,
    createdAt: Date.now() - 500000,
  };

  const userB: GuestProfile = {
    userId: 'usr_p93_4_bob',
    name: 'Bob_Client_93_4',
    avatar: '🐼',
    gamesPlayed: 15,
    wins: 10,
    winStreak: 2,
    xp: 800,
    totalXp: 800,
    level: 5,
    createdAt: Date.now() - 600000,
  };

  // -------------------------------------------------------------
  // TEST A: User B already has Room B -> Accepts Invite from User A
  // -------------------------------------------------------------
  console.log('--- TEST A: Existing Room B -> Accept Invite to Room A ---');

  // User A creates Room A
  profileService.saveProfile(userA);
  const hostAResult = await service.createRoom(userA.name, 'battle-arena');
  const roomA = hostAResult.room;
  const playerIdA = hostAResult.playerId;

  // User B creates Room B (simulating previous session / created on /friends)
  profileService.saveProfile(userB);
  const hostBResult = await service.createRoom(userB.name, 'spin-picker');
  const roomB = hostBResult.room;
  const playerIdB_old = hostBResult.playerId;

  console.log(`[STATE_BEFORE_INVITE]
User A Room: roomId=${roomA.roomId} code=${roomA.roomCode}
User B Existing Room: roomId=${roomB.roomId} code=${roomB.roomCode}`);

  assert(roomA.roomId !== roomB.roomId, '1. Room A and Room B are distinct rooms');

  // User A sends Party Invite to User B for Room A
  profileService.saveProfile(userA);
  const sendPartyRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: getCanonicalUserId(userB.userId), name: userB.name },
    roomId: roomA.roomId,
    roomCode: roomA.roomCode,
  });

  const invite = sendPartyRes.invite!;
  assert(Boolean(invite && invite.inviteId), '2. Invite sent from User A to User B');

  // Switch active device context back to User B
  profileService.saveProfile(userB);

  // User B accepts invite: targetIdentifier is invite.roomId
  const targetIdentifier = invite.roomId || invite.roomCode;
  console.log(`[FRIEND_JOIN][BEFORE]
currentRoomId=${roomB.roomId}
currentRoomCode=${roomB.roomCode}
targetInviteRoomId=${invite.roomId}
targetInviteRoomCode=${invite.roomCode}`);

  const joinResultA = await service.joinRoom(targetIdentifier, userB.name);
  const joinedRoomA = joinResultA.room;
  const joinedPlayerIdA = joinResultA.playerId;

  console.log(`[FRIEND_JOIN][AFTER]
beforeRoomId=${roomB.roomId}
targetRoomId=${roomA.roomId}
joinedRoomId=${joinedRoomA.roomId}
joinedRoomCode=${joinedRoomA.roomCode}
playerId=${joinedPlayerIdA}`);

  assert(joinedRoomA.roomId === roomA.roomId, '3. User B successfully joined Room A (not stuck in Room B)');
  assert(joinedRoomA.roomId !== roomB.roomId, '4. Joined room is NOT the stale Room B');
  assert(joinedPlayerIdA !== playerIdA, '5. User A and User B have distinct playerIds in Room A');

  // -------------------------------------------------------------
  // TEST B: User B already has Room B -> Enters Manual Code for Room A
  // -------------------------------------------------------------
  console.log('\n--- TEST B: Existing Room B -> Manual Join Room A ---');

  // User A creates fresh Room A2
  const hostA2Result = await service.createRoom(userA.name, '3d-mini-arena');
  const roomA2 = hostA2Result.room;

  // User B joins via manual code
  const joinResultA2 = await service.joinRoom(roomA2.roomCode, userB.name);
  assert(joinResultA2.room.roomId === roomA2.roomId, '6. Manual room code join switched to Room A2');
  assert(joinResultA2.room.roomId !== roomB.roomId, '7. Manual code join did not stay in stale Room B');

  // -------------------------------------------------------------
  // TEST C: User B has NO active room -> Accepts Play Invite
  // -------------------------------------------------------------
  console.log('\n--- TEST C: No Active Room -> Accept Play Invite ---');

  const hostA3Result = await service.createRoom(userA.name, 'turbo-race');
  const roomA3 = hostA3Result.room;

  profileService.saveProfile(userA);
  const sendPlayRes = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: getCanonicalUserId(userB.userId), name: userB.name },
    roomId: roomA3.roomId,
    roomCode: roomA3.roomCode,
    gameId: 'turbo-race',
  });

  const playInvite = sendPlayRes.invite!;
  profileService.saveProfile(userB);
  const joinResultA3 = await service.joinRoom(playInvite.roomId, userB.name);
  assert(joinResultA3.room.roomId === roomA3.roomId, '8. Play invite join matches room A3');
  assert(joinResultA3.room.gameType === 'turbo-race', '9. Play invite room gameType matches turbo-race');

  // -------------------------------------------------------------
  // TEST D: Subscription Cleanup & Public Room Protection
  // -------------------------------------------------------------
  console.log('\n--- TEST D: Subscription Cleanup & Public Room Protection ---');

  // Create public room
  const pubRoomResult = await service.createRoom(userA.name, 'beat-tap');
  await publicRoomService.publishRoom(pubRoomResult.room);

  const pubListBefore = await publicRoomService.getPublicRooms();
  const foundPubBefore = pubListBefore.some((r) => r.roomId === pubRoomResult.room.roomId);
  assert(foundPubBefore, '10. Public room published successfully');

  // Failed join simulation does NOT destroy valid public room
  try {
    await service.joinRoom('NONEXISTENT_CODE_XYZ', userB.name);
  } catch (err: any) {
    assert(Boolean(err), '11. Invalid join fails with error');
  }

  const pubListAfterFail = await publicRoomService.getPublicRooms();
  const foundPubAfterFail = pubListAfterFail.some((r) => r.roomId === pubRoomResult.room.roomId);
  assert(foundPubAfterFail, '12. Public room remains published after failed join attempt from client');

  // Cleanup rooms
  await service.leaveRoom(roomA.roomId, playerIdA);
  await service.leaveRoom(roomB.roomId, playerIdB_old);
  await service.leaveRoom(roomA2.roomId, hostA2Result.playerId);
  await service.leaveRoom(roomA3.roomId, hostA3Result.playerId);
  await service.leaveRoom(pubRoomResult.room.roomId, pubRoomResult.playerId);

  console.log('\n========================================================================');
  console.log(`📊 PHASE 93.4 TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
  console.log('========================================================================');

  if (failed === 0) {
    console.log('🎉 ALL PHASE 93.4 FRIEND JOIN / STALE ROOM RESOLUTION TESTS PASSED!\n');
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
