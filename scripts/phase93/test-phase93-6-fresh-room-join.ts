/**
 * DUOPLAY PHASE 93.6 TEST: EXACT TARGET ROOM EXISTENCE & FRESH ROOM JOIN TEST
 *
 * Matrix:
 * TEST A — Fresh Room Join (A creates fresh room -> B manually enters code)
 * TEST B — Existing Old Room (B has old room session -> A creates fresh room -> B joins)
 * TEST C — Public Room (A creates fresh public room -> B joins)
 * TEST D — Party Invite (A invites B to fresh party room -> B accepts)
 * TEST E — Play Invite (A invites B to 3D Mini Arena -> B accepts)
 * TEST F — Stale Target Room (B tries to join dead/deleted room -> fails cleanly with ROOM_NOT_FOUND)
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
console.log('🔬 PHASE 93.6: FRESH ROOM EXISTENCE & JOIN VERIFICATION 🔬');
console.log('========================================================================\n');

async function runTest() {
  const service = new FirebaseRoomService();

  const userA: GuestProfile = {
    userId: 'usr_p93_6_alice',
    name: 'Alice_Host_93_6',
    avatar: '🐱',
    gamesPlayed: 25,
    wins: 20,
    winStreak: 5,
    xp: 1500,
    totalXp: 1500,
    level: 7,
    createdAt: Date.now() - 500000,
  };

  const userB: GuestProfile = {
    userId: 'usr_p93_6_bob',
    name: 'Bob_Client_93_6',
    avatar: '🐼',
    gamesPlayed: 22,
    wins: 15,
    winStreak: 4,
    xp: 1100,
    totalXp: 1100,
    level: 6,
    createdAt: Date.now() - 600000,
  };

  // -------------------------------------------------------------
  // TEST A: Fresh Room Join (A creates fresh room -> B manually enters code)
  // -------------------------------------------------------------
  console.log('--- TEST A: Fresh Room Join ---');
  profileService.saveProfile(userA);
  const hostAResult = await service.createRoom(userA.name, 'battle-arena');
  const freshRoomA = hostAResult.room;
  const playerIdA = hostAResult.playerId;

  console.log(`[FRESH_ROOM_CREATED]
roomId=${freshRoomA.roomId}
roomCode=${freshRoomA.roomCode}
host=${userA.name}`);

  // Verify target room exists directly in Firebase
  const targetCheck = await service.getRoom(freshRoomA.roomId);
  assert(Boolean(targetCheck && targetCheck.roomId === freshRoomA.roomId), '1. Target room exists in Firebase rooms/');
  assert(targetCheck?.status === 'waiting', '2. Target room status is waiting');

  const codeCheck = await service.getRoomByCode(freshRoomA.roomCode);
  assert(Boolean(codeCheck && codeCheck.roomId === freshRoomA.roomId), '3. Target roomCode index exists in Firebase roomCodes/');

  // User B joins via manual code
  profileService.saveProfile(userB);
  console.log(`[JOIN_PAGE][INPUT]
roomCode=${freshRoomA.roomCode}`);

  const joinA_Res = await service.joinRoom(freshRoomA.roomCode, userB.name);
  console.log(`[JOIN_PAGE][TARGET_RESOLVED]
roomCode=${joinA_Res.room.roomCode}
roomId=${joinA_Res.room.roomId}`);
  console.log(`[JOIN_PAGE][JOIN_RESULT]
success=true
roomId=${joinA_Res.room.roomId}`);

  assert(joinA_Res.room.roomId === freshRoomA.roomId, '4. User B successfully joined fresh Room A');
  assert(joinA_Res.playerId !== playerIdA, '5. Distinct player IDs created for Host and Joiner');

  // -------------------------------------------------------------
  // TEST B: Existing Old Room State (B has old room -> joins fresh Room A2)
  // -------------------------------------------------------------
  console.log('\n--- TEST B: Old Room State -> Join Fresh Room ---');
  profileService.saveProfile(userB);
  const hostB_OldResult = await service.createRoom(userB.name, 'spin-picker');
  const oldRoomB = hostB_OldResult.room;

  profileService.saveProfile(userA);
  const hostA2Result = await service.createRoom(userA.name, '3d-mini-arena');
  const freshRoomA2 = hostA2Result.room;

  console.log(`[STATE_BEFORE_JOIN]
User B Current Old Room: roomId=${oldRoomB.roomId} code=${oldRoomB.roomCode}
User A Target Fresh Room: roomId=${freshRoomA2.roomId} code=${freshRoomA2.roomCode}`);

  profileService.saveProfile(userB);
  const joinA2_Res = await service.joinRoom(freshRoomA2.roomCode, userB.name);

  assert(joinA2_Res.room.roomId === freshRoomA2.roomId, '6. Switched from old Room B to target Room A2');
  assert(joinA2_Res.room.roomId !== oldRoomB.roomId, '7. Did not remain in stale old Room B');

  // -------------------------------------------------------------
  // TEST C: Public Room Target Join
  // -------------------------------------------------------------
  console.log('\n--- TEST C: Public Room Target Join ---');
  profileService.saveProfile(userA);
  const pubRoomResult = await service.createRoom(userA.name, 'turbo-race');
  const pubRoom = pubRoomResult.room;
  await publicRoomService.publishRoom(pubRoom);

  profileService.saveProfile(userB);
  const pubJoinResult = await service.joinRoom(pubRoom.roomId, userB.name);
  assert(pubJoinResult.room.roomId === pubRoom.roomId, '8. Public room joined exact target roomId');

  // -------------------------------------------------------------
  // TEST D: Party Invite Target Join
  // -------------------------------------------------------------
  console.log('\n--- TEST D: Party Invite Target Join ---');
  profileService.saveProfile(userA);
  const partyRoomResult = await service.createRoom(userA.name, 'beat-tap');
  const partyRoom = partyRoomResult.room;

  const sendPartyRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: getCanonicalUserId(userB.userId), name: userB.name },
    roomId: partyRoom.roomId,
    roomCode: partyRoom.roomCode,
  });

  const partyInv = sendPartyRes.invite!;
  profileService.saveProfile(userB);
  const partyJoinRes = await service.joinRoom(partyInv.roomId || partyInv.roomCode, userB.name);
  assert(partyJoinRes.room.roomId === partyRoom.roomId, '9. Party invite joined exact target roomId');

  // -------------------------------------------------------------
  // TEST E: Play Invite Target Join & GameType
  // -------------------------------------------------------------
  console.log('\n--- TEST E: Play Invite Target Join & GameType ---');
  profileService.saveProfile(userA);
  const playRoomResult = await service.createRoom(userA.name, '3d-mini-arena');
  const playRoom = playRoomResult.room;

  const sendPlayRes = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: getCanonicalUserId(userB.userId), name: userB.name },
    roomId: playRoom.roomId,
    roomCode: playRoom.roomCode,
    gameId: '3d-mini-arena',
  });

  const playInv = sendPlayRes.invite!;
  profileService.saveProfile(userB);
  const playJoinRes = await service.joinRoom(playInv.roomId || playInv.roomCode, userB.name);
  assert(playJoinRes.room.roomId === playRoom.roomId, '10. Play invite joined target roomId');
  assert(playJoinRes.room.gameType === '3d-mini-arena', '11. Play invite matched gameType 3d-mini-arena');

  // -------------------------------------------------------------
  // TEST F: Stale Target Room Handling (Dead/Deleted Room)
  // -------------------------------------------------------------
  console.log('\n--- TEST F: Stale/Dead Target Room Handling ---');
  try {
    await service.joinRoom('DEAD99', userB.name);
    assert(false, '12. Joining non-existent room should fail');
  } catch (err: any) {
    assert(err?.message?.includes('ไม่พบห้องที่ระบุ'), '12. Dead room lookup fails with proper error message');
  }

  // Cleanup
  await service.leaveRoom(freshRoomA.roomId, playerIdA);
  await service.leaveRoom(oldRoomB.roomId, hostB_OldResult.playerId);
  await service.leaveRoom(freshRoomA2.roomId, hostA2Result.playerId);
  await service.leaveRoom(pubRoom.roomId, pubRoomResult.playerId);
  await service.leaveRoom(partyRoom.roomId, partyRoomResult.playerId);
  await service.leaveRoom(playRoom.roomId, playRoomResult.playerId);

  console.log('\n========================================================================');
  console.log(`📊 PHASE 93.6 TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
  console.log('========================================================================');

  if (failed === 0) {
    console.log('🎉 ALL PHASE 93.6 FRESH ROOM & EXISTENCE TESTS PASSED!\n');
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
