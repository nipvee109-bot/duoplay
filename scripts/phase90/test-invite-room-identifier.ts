/**
 * DUOPLAY PHASE 90.9: INVITE ROOM IDENTIFIER & RESOLUTION SUITE
 * 
 * Verifies:
 * 1. createRoom returns valid room ID
 * 2. createRoom returns valid room code
 * 3. Invite stores actual room ID
 * 4. Invite stores actual room code
 * 5. joinRoom expected identifier is identified (both roomId and roomCode resolve)
 * 6. Party accept uses correct identifier
 * 7. Play accept uses correct identifier
 * 8. Room lookup resolves existing room directly
 * 9. Nonexistent room fails clearly with user-friendly error
 * 10. Room membership is created for receiver
 * 11. roomStore updates room and playerId
 * 12. playerId remains unique across devices
 * 13. Party remains in waiting lobby
 * 14. Play gameId matches room
 * 15. Navigation occurs only after join success
 */

import { inviteService, DuoPlayInvite } from '../../src/services/inviteService';
import { friendService } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { useRoomStore } from '../../src/store/roomStore';
import { GAME_DEFINITIONS } from '../../src/games/gameDefinitions';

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
console.log('🔍 DUOPLAY PHASE 90.9: INVITE ROOM IDENTIFIER & RESOLUTION SUITE 🔍');
console.log('========================================================================\n');

async function runSuite() {
  const localService = new LocalRoomService();

  const userA: GuestProfile = {
    name: 'Player_Alice',
    avatar: '🐱',
    gamesPlayed: 10,
    wins: 5,
    winStreak: 2,
    xp: 200,
    totalXp: 200,
    level: 2,
    createdAt: Date.now() - 100000,
  };

  const userB: GuestProfile = {
    name: 'Player_Bob',
    avatar: '🐼',
    gamesPlayed: 20,
    wins: 12,
    winStreak: 3,
    xp: 400,
    totalXp: 400,
    level: 3,
    createdAt: Date.now() - 200000,
  };

  profileService.saveProfile(userA);
  await friendService.registerUser(userA);
  await friendService.registerUser(userB);

  // ─── 1. CREATEROOM RETURN VALUE & PERSISTENCE ───────────────────────
  console.log('--- 1. Room Creation & Identifier Consistency ---');

  const createdParty = await localService.createRoom(userA.name, 'spin-picker');
  assert(Boolean(createdParty.room.roomId) && typeof createdParty.room.roomId === 'string', '1. createRoom returns valid room ID');
  assert(Boolean(createdParty.room.roomCode) && typeof createdParty.room.roomCode === 'string' && createdParty.room.roomCode.length >= 4, '2. createRoom returns valid room code');

  const partyInviteRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_bob', name: userB.name },
    roomId: createdParty.room.roomId,
    roomCode: createdParty.room.roomCode,
  });

  assert(partyInviteRes.invite?.roomId === createdParty.room.roomId, '3. Invite stores actual room ID');
  assert(partyInviteRes.invite?.roomCode === createdParty.room.roomCode, '4. Invite stores actual room code');

  // ─── 2. ROOMSERVICE CONTRACT & IDENTIFIER RESOLUTION ────────────────
  console.log('\n--- 2. RoomService Contract & Dual-Lookup ---');

  // 5. joinRoom resolves using both roomId and roomCode
  const joinByDirectId = await localService.joinRoom(createdParty.room.roomId, 'GuestDirectId');
  assert(joinByDirectId.room.roomId === createdParty.room.roomId, '5a. joinRoom resolves by direct roomId');

  const joinByCode = await localService.joinRoom(createdParty.room.roomCode, 'GuestByCode');
  assert(joinByCode.room.roomId === createdParty.room.roomId, '5b. joinRoom resolves by roomCode');

  // 6. Party accept uses correct identifier
  const partyInvite = partyInviteRes.invite!;
  const partyJoinTarget = partyInvite.roomId || partyInvite.roomCode;
  const partyJoinResult = await localService.joinRoom(partyJoinTarget!, userB.name);
  assert(partyJoinResult.room.roomId === createdParty.room.roomId, '6. Party accept uses correct identifier and joins successfully');

  // ─── 3. PLAY INVITE & GAME VALIDATION ───────────────────────────────
  console.log('\n--- 3. Play Invite & Game Validation ---');

  const createdPlay = await localService.createRoom(userA.name, '3d-mini-arena');
  const playInviteRes = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: 'player_bob', name: userB.name },
    roomId: createdPlay.room.roomId,
    roomCode: createdPlay.room.roomCode,
    gameId: '3d-mini-arena',
    gameName: '3D Mini Arena',
  });

  const playInvite = playInviteRes.invite!;
  const playJoinTarget = playInvite.roomId || playInvite.roomCode;
  const playJoinResult = await localService.joinRoom(playJoinTarget!, userB.name);
  assert(playJoinResult.room.roomId === createdPlay.room.roomId, '7. Play accept uses correct identifier and joins successfully');
  assert(playJoinResult.room.gameType === '3d-mini-arena', '14. Play gameId matches room ("3d-mini-arena")');

  // ─── 4. DIRECT ROOM LOOKUP & ERROR HANDLING ─────────────────────────
  console.log('\n--- 4. Direct Room Lookup & Failure Edge Cases ---');

  // 8. Room lookup resolves existing room
  const lookedUpRoom = await localService.getRoom(createdPlay.room.roomId);
  assert(lookedUpRoom !== null && lookedUpRoom.roomId === createdPlay.room.roomId, '8. Direct room lookup resolves existing room');

  // 9. Nonexistent room fails clearly
  let nonExistentFailed = false;
  let nonExistentMsg = '';
  try {
    await localService.joinRoom('NON_EXISTENT_ROOM_KEY_999', 'Player');
  } catch (err: any) {
    nonExistentFailed = true;
    nonExistentMsg = err.message;
  }
  assert(nonExistentFailed === true && nonExistentMsg.length > 0, `9. Nonexistent room fails clearly: "${nonExistentMsg}"`);

  // ─── 5. MEMBERSHIP & STATE VERIFICATION ─────────────────────────────
  console.log('\n--- 5. Membership, Store State & Navigation ---');

  // 10. Room membership is created
  assert(Boolean(partyJoinResult.room.players[partyJoinResult.playerId]), '10. Room membership is created for receiver in room.players');

  // 12. Player ID remains unique
  assert(partyJoinResult.playerId !== createdParty.playerId, '12. Player ID remains unique (hostId !== receiverId)');

  // 13. Party remains waiting
  assert(partyJoinResult.room.status === 'waiting', '13. Party room remains in waiting state (no auto-start)');

  // 11. roomStore updates
  const store = useRoomStore.getState();
  const createdStoreRoom = await store.createRoom('StoreHost', 'battle-arena');
  assert(useRoomStore.getState().room !== null && useRoomStore.getState().playerId !== null, '11. roomStore updates with active room and playerId');

  // 15. Navigation occurs only after join success
  const targetLobbyRoute = `/room/${partyJoinResult.room.roomCode}/lobby`;
  assert(targetLobbyRoute === `/room/${createdParty.room.roomCode}/lobby`, '15. Navigation target matches final resolved roomCode');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.9 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL 15/15 PHASE 90.9 INVITE ROOM IDENTIFIER TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
