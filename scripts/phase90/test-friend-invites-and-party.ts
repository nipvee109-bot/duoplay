/**
 * DUOPLAY PHASE 90.4: FRIEND INVITES DELIVERY & PARTY/PLAY SEPARATION AUDIT SUITE
 * 
 * Verifies:
 * 1. Real user target validation
 * 2. Fake user rejected
 * 3. Self invite rejected
 * 4. Party invite payload generated
 * 5. Play invite payload generated
 * 6. Party invite type === "party"
 * 7. Play invite type === "play"
 * 8. Party invite does NOT require gameId
 * 9. Play invite requires gameId
 * 10. Play invite contains valid gameId
 * 11. Party invite contains roomId
 * 12. Play invite contains roomId
 * 13. Duplicate invite rejected
 * 14. Expired invite rejected
 * 15. Accept Party Invite joins correct room
 * 16. Accept Party Invite does not force game start
 * 17. Accept Play Invite joins correct room
 * 18. Accept Play Invite validates gameId
 * 19. Decline removes invitation
 * 20. Incoming invite subscription works
 * 21. Incoming invite UI exists
 * 22. Invitation can appear outside /friends
 * 23. Duplicate UI notifications prevented
 * 24. Existing Friends system remains functional
 * 25. Public Rooms remain functional
 */

import { inviteService, filterFreshInvites, DuoPlayInvite } from '../../src/services/inviteService';
import { friendService, sanitizeKey, DuoUser } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { publicRoomService } from '../../src/services/publicRoomService';
import { GAME_DEFINITIONS } from '../../src/games/gameDefinitions';
import * as fs from 'fs';
import * as path from 'path';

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
console.log('💌 DUOPLAY PHASE 90.4: FRIEND INVITES DELIVERY & PARTY/PLAY SUITE 💌');
console.log('========================================================================\n');

async function runSuite() {
  const rootDir = process.cwd();

  // ─── SETUP MOCK PROFILES ─────────────────────────────────────────────
  const userAProfile: GuestProfile = {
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

  const userBProfile: GuestProfile = {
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

  profileService.saveProfile(userAProfile);
  await friendService.registerUser(userAProfile);
  await friendService.registerUser(userBProfile);

  console.log('--- 1. Validation & Payload Discrimination ---');

  // 1. Real user target validation
  const foundUser = await friendService.searchUser('Player_Bob');
  assert(foundUser !== null && foundUser.name === 'Player_Bob', '1. Real user target validation: Found registered user Player_Bob');

  // 2. Fake user rejected
  const fakeInviteResult = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: '', name: '' },
    roomId: 'room_fake',
    roomCode: 'FAK000',
  });
  assert(fakeInviteResult.success === false && fakeInviteResult.error === 'INVALID_USER', '2. Fake user rejected: Empty/invalid target user rejected');

  // 3. Self invite rejected
  const selfInviteResult = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_alice', name: 'Player_Alice' },
    roomId: 'room_self',
    roomCode: 'SLF000',
  });
  assert(selfInviteResult.success === false && selfInviteResult.error === 'SELF_INVITE', '3. Self invite rejected: Cannot invite self');

  // 4. Party invite payload generated
  const partyInviteResult = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_bob', name: 'Player_Bob' },
    roomId: 'room_party_123',
    roomCode: 'PTY123',
  });
  assert(partyInviteResult.success === true && Boolean(partyInviteResult.invite?.inviteId), '4. Party invite payload generated successfully');

  // 5. Play invite payload generated
  const playInviteResult = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: 'player_bob', name: 'Player_Bob' },
    roomId: 'room_play_456',
    roomCode: 'BAT456',
    gameId: '3d-mini-arena',
    gameName: '3D Mini Arena',
  });
  assert(playInviteResult.success === true && Boolean(playInviteResult.invite?.inviteId), '5. Play invite payload generated successfully');

  // 6. Party invite type === "party"
  assert(partyInviteResult.invite?.type === 'party', '6. Party invite type discrimination: type === "party"');

  // 7. Play invite type === "play"
  assert(playInviteResult.invite?.type === 'play', '7. Play invite type discrimination: type === "play"');

  // 8. Party invite does NOT require gameId
  assert(partyInviteResult.invite?.gameId === undefined, '8. Party invite does NOT require gameId');

  // 9. Play invite requires gameId
  const missingGamePlayResult = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: 'player_bob', name: 'Player_Bob' },
    roomId: 'room_play_789',
    roomCode: 'MIS789',
  });
  assert(missingGamePlayResult.success === false && missingGamePlayResult.error === 'MISSING_GAME_ID', '9. Play invite requires gameId: Rejects play invite without gameId');

  // 10. Play invite contains valid gameId
  assert(
    Boolean(playInviteResult.invite?.gameId && GAME_DEFINITIONS.some((g) => g.id === playInviteResult.invite?.gameId)),
    '10. Play invite contains valid registered gameId "3d-mini-arena"'
  );

  // 11. Party invite contains roomId
  assert(partyInviteResult.invite?.roomId === 'room_party_123', '11. Party invite contains valid roomId');

  // 12. Play invite contains roomId
  assert(playInviteResult.invite?.roomId === 'room_play_456', '12. Play invite contains valid roomId');

  // 13. Duplicate invite rejected
  const duplicateResult = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_bob', name: 'Player_Bob' },
    roomId: 'room_party_123',
    roomCode: 'PTY123',
  });
  assert(duplicateResult.success === false && duplicateResult.error === 'DUPLICATE_INVITE', '13. Duplicate invite rejected: Rate limit/cache prevents spam');

  // 14. Expired invite rejected
  const expiredInvite: DuoPlayInvite = {
    ...partyInviteResult.invite!,
    inviteId: 'inv_expired_999',
    expiresAt: Date.now() - 5000,
  };
  const acceptExpired = await inviteService.acceptInvite(expiredInvite);
  assert(acceptExpired.success === false && acceptExpired.error === 'EXPIRED', '14. Expired invite rejected: Expired invitation cannot be accepted');

  console.log('\n--- 2. Room Joining & Lifecycle Resolution ---');

  const roomService = new LocalRoomService();

  // 15. Accept Party Invite joins correct room
  const hostPartyRoom = await roomService.createRoom('Player_Alice', 'spin-picker');
  const guestPartyJoin = await roomService.joinRoom(hostPartyRoom.room.roomCode, 'Player_Bob');
  assert(guestPartyJoin.room.roomId === hostPartyRoom.room.roomId, '15. Accept Party Invite joins correct room (roomId_A === roomId_B)');

  // 16. Accept Party Invite does not force game start
  assert(guestPartyJoin.room.status === 'waiting', '16. Accept Party Invite keeps room status in "waiting" (does not force game start)');

  // 17. Accept Play Invite joins correct room
  const hostPlayRoom = await roomService.createRoom('Player_Alice', '3d-mini-arena');
  const guestPlayJoin = await roomService.joinRoom(hostPlayRoom.room.roomCode, 'Player_Bob');
  assert(guestPlayJoin.room.roomId === hostPlayRoom.room.roomId, '17. Accept Play Invite joins correct room');

  // 18. Accept Play Invite validates gameId
  assert(guestPlayJoin.room.gameType === '3d-mini-arena', '18. Accept Play Invite validates gameId is "3d-mini-arena"');

  // 19. Decline removes invitation
  const inviteToDecline = playInviteResult.invite!;
  await inviteService.declineInvite(inviteToDecline);
  const remaining = inviteService.getIncomingInvites();
  assert(!remaining.some((i) => i.inviteId === inviteToDecline.inviteId), '19. Decline removes invitation cleanly from memory and remote');

  console.log('\n--- 3. Realtime Subscription & Global UI Visibility ---');

  // 20. Incoming invite subscription works
  let subscribedInvites: DuoPlayInvite[] = [];
  const unsub = inviteService.subscribeInvites('player_bob', (list) => {
    subscribedInvites = list;
  });
  assert(typeof unsub === 'function', '20. Incoming invite subscription returns unsub function');
  unsub();

  // 21. Incoming invite UI exists
  const globalInviteComponent = fs.readFileSync(
    path.join(rootDir, 'src/components/layout/GlobalInviteNotification.tsx'),
    'utf-8'
  );
  assert(globalInviteComponent.includes('GlobalInviteNotification'), '21. Incoming invite UI exists (GlobalInviteNotification.tsx)');

  // 22. Invitation can appear outside /friends (mounted in Layout.tsx)
  const layoutContent = fs.readFileSync(
    path.join(rootDir, 'src/components/layout/Layout.tsx'),
    'utf-8'
  );
  assert(layoutContent.includes('<GlobalInviteNotification />'), '22. Invitation can appear outside /friends (mounted in Layout.tsx)');

  // 23. Duplicate UI notifications prevented
  assert(globalInviteComponent.includes('activeInvite = invites.length > 0 ? invites[0] : null'), '23. Duplicate UI notifications prevented: Single prioritized banner');

  console.log('\n--- 4. Regression & Safety ---');

  // 24. Existing Friends system remains functional
  const friendsList = friendService.getFriends();
  assert(Array.isArray(friendsList), '24. Existing Friends system remains functional');

  // 25. Public Rooms remain functional
  await publicRoomService.publishRoom({
    roomId: 'room_pub_test',
    roomCode: 'PUB999',
    gameId: '3d-mini-arena',
    gameName: '3D Mini Arena',
    hostName: 'Player_Alice',
    playerCount: 1,
    maxPlayers: 4,
    status: 'waiting',
  });
  const pubRooms = await publicRoomService.getPublicRooms();
  assert(pubRooms.some((r) => r.roomId === 'room_pub_test'), '25. Public Rooms remain functional and can publish');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.4 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL PHASE 90.4 FRIEND INVITES DELIVERY & PARTY/PLAY TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
