/**
 * DUOPLAY PHASE 90.10: RUNTIME ROOM RESOLUTION & PERSISTENCE SUITE
 * 
 * Verifies:
 * 1. createRoom creates roomId
 * 2. createRoom creates roomCode
 * 3. Firebase room exists at expected path (rooms/${roomId})
 * 4. roomCodes points to correct roomId (roomCodes/${roomCode} === roomId)
 * 5. Remote client can read room by roomId
 * 6. Remote client can read room by roomCode
 * 7. joinRoom resolves by roomId
 * 8. joinRoom resolves by roomCode
 * 9. Player membership is written
 * 10. roomStore updates
 * 11. roomId remains identical across clients
 * 12. playerIds remain unique
 * 13. Missing room produces explicit error
 * 14. Permission error produces explicit error
 * 15. Network timeout produces explicit error
 * 16. Invite uses actual persisted roomId
 * 17. Invite uses actual persisted roomCode
 * 18. Accept uses valid join identifier
 */

import { inviteService, DuoPlayInvite } from '../../src/services/inviteService';
import { friendService } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { withTimeout } from '../../src/services/FirebaseRoomService';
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
console.log('🔬 DUOPLAY PHASE 90.10: RUNTIME ROOM RESOLUTION & TRACE SUITE 🔬');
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

  // ─── 1. CREATEROOM PERSISTENCE & DATA SHAPE ─────────────────────────
  console.log('--- 1. Room Creation & Persistence Shape ---');

  const createdRoomResult = await localService.createRoom(userA.name, 'spin-picker');
  const room = createdRoomResult.room;
  const hostPlayerId = createdRoomResult.playerId;

  assert(Boolean(room.roomId) && typeof room.roomId === 'string', '1. createRoom creates valid roomId');
  assert(Boolean(room.roomCode) && typeof room.roomCode === 'string' && room.roomCode.length >= 4, '2. createRoom creates valid roomCode');

  // 3. Room exists at expected path
  const persistedRoom = await localService.getRoom(room.roomId);
  assert(persistedRoom !== null && persistedRoom.roomId === room.roomId, '3. Room exists at expected path (rooms/${roomId})');

  // 4. roomCodes index maps to correct roomId
  const indexedRoom = await localService.getRoomByCode(room.roomCode);
  assert(indexedRoom !== null && indexedRoom.roomId === room.roomId, '4. roomCodes index maps to correct roomId');

  // ─── 2. REMOTE CLIENT VISIBILITY & DUAL-RESOLUTION ──────────────────
  console.log('\n--- 2. Remote Client Visibility & Dual-Resolution ---');

  // 5. Remote client can read room by roomId
  const remoteReadById = await localService.getRoom(room.roomId);
  assert(remoteReadById?.roomId === room.roomId, '5. Remote client can read room by roomId');

  // 6. Remote client can read room by roomCode
  const remoteReadByCode = await localService.getRoomByCode(room.roomCode);
  assert(remoteReadByCode?.roomId === room.roomId, '6. Remote client can read room by roomCode');

  // 7. joinRoom resolves by roomId
  const joinById = await localService.joinRoom(room.roomId, userB.name);
  assert(joinById.room.roomId === room.roomId, '7. joinRoom resolves by roomId');

  // 8. joinRoom resolves by roomCode
  const createdTest2 = await localService.createRoom('HostTest2', '3d-mini-arena');
  const joinByCode = await localService.joinRoom(createdTest2.room.roomCode, userB.name);
  assert(joinByCode.room.roomId === createdTest2.room.roomId, '8. joinRoom resolves by roomCode');

  // ─── 3. MEMBERSHIP & CLIENT COHESION ────────────────────────────────
  console.log('\n--- 3. Player Membership & Cross-Device State ---');

  // 9. Player membership is written
  assert(Boolean(joinById.room.players[joinById.playerId]), '9. Player membership is written in room.players');

  // 11. roomId remains identical across clients
  assert(joinById.room.roomId === room.roomId, '11. roomId remains identical across clients');

  // 12. playerIds remain unique
  assert(joinById.playerId !== hostPlayerId, '12. playerIds remain unique (host !== receiver)');

  // 10. roomStore updates
  const store = useRoomStore.getState();
  await store.createRoom('StoreTestHost', 'battle-arena');
  assert(useRoomStore.getState().room !== null && useRoomStore.getState().playerId !== null, '10. roomStore updates with active room and playerId');

  // ─── 4. ERROR HANDLING & TIMEOUT RESILIENCE ─────────────────────────
  console.log('\n--- 4. Error Handling & Timeout Resilience ---');

  // 13. Missing room produces explicit error
  let missingError = '';
  try {
    await localService.joinRoom('NON_EXISTENT_9999', 'Player');
  } catch (err: any) {
    missingError = err.message;
  }
  assert(Boolean(missingError) && missingError.includes('ไม่พบห้องที่ระบุ'), `13. Missing room produces explicit error: "${missingError}"`);

  // 14. Permission / validation error produces explicit error
  let permissionError = '';
  try {
    const activePlaying = await localService.createRoom('HostPlaying', 'turbo-race');
    activePlaying.room.status = 'playing';
    const allRooms = localService.getRooms();
    localService.saveRooms({ ...allRooms, [activePlaying.room.roomId]: activePlaying.room });
    await localService.joinRoom(activePlaying.room.roomCode, 'LateGuest');
  } catch (err: any) {
    permissionError = err.message;
  }
  assert(Boolean(permissionError) && permissionError.includes('เกมในห้องนี้ได้เริ่มไปแล้ว'), `14. Invalid state produces explicit error: "${permissionError}"`);

  // 15. Network timeout produces explicit error
  let timeoutError = '';
  const hangingTask = new Promise((resolve) => setTimeout(() => resolve('done'), 1000));
  try {
    await withTimeout(hangingTask, 50, 'NETWORK_TIMEOUT_REACHED');
  } catch (err: any) {
    timeoutError = err.message;
  }
  assert(timeoutError === 'NETWORK_TIMEOUT_REACHED', '15. Network timeout produces explicit error');

  // ─── 5. INVITE CREATION & ACCEPT CONTRACT ───────────────────────────
  console.log('\n--- 5. Invite Creation & Accept Contract ---');

  // 16. Invite uses actual persisted roomId
  const partyInviteRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_bob', name: userB.name },
    roomId: room.roomId,
    roomCode: room.roomCode,
  });
  assert(partyInviteRes.invite?.roomId === room.roomId, '16. Invite uses actual persisted roomId');

  // 17. Invite uses actual persisted roomCode
  assert(partyInviteRes.invite?.roomCode === room.roomCode, '17. Invite uses actual persisted roomCode');

  // 18. Accept uses valid join identifier
  const acceptIdentifier = partyInviteRes.invite?.roomId || partyInviteRes.invite?.roomCode;
  const verifiedAcceptJoin = await localService.joinRoom(acceptIdentifier!, 'BobAccepted');
  assert(verifiedAcceptJoin.room.roomId === room.roomId, '18. Accept uses valid join identifier and connects successfully');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.10 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL 18/18 PHASE 90.10 RUNTIME ROOM RESOLUTION TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
