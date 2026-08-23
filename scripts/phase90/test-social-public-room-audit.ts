/**
 * DUOPLAY PHASE 90: SOCIAL SYSTEMS + PUBLIC ROOMS AUDIT & REPAIR SUITE
 * 
 * Verifies:
 * - Friends system (Bilateral relationships, requests, deduplication, self-add guard)
 * - Public Rooms system (Publishing, discovery, join flow, filtering expired/destroyed)
 * - Leaderboard technical audit & classification
 * - Core RoomService and Certified Multiplayer Regression safety
 */

import { friendService, sanitizeKey, FriendRequest, FriendEntry } from '../../src/services/friendService';
import { publicRoomService, filterFreshRooms, PublicRoomInfo } from '../../src/services/publicRoomService';
import { leaderboardService } from '../../src/services/leaderboardService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { profileService } from '../../src/services/profileService';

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
console.log('👥 DUOPLAY PHASE 90: SOCIAL SYSTEMS & PUBLIC ROOMS AUDIT SUITE 👥');
console.log('========================================================================\n');

// ─── PART 1: FRIENDS SYSTEM AUDIT ─────────────────────────────────────
console.log('--- 1. Friends System & Cross-Device Social Pipeline ---');

// 1. Profile / Identity check
const userAProfile = { name: 'Player_Alice', avatar: '🐱', level: 5 };
const userBProfile = { name: 'Player_Bob', avatar: '🐼', level: 8 };

profileService.saveProfile(userAProfile);
const currentProfile = profileService.getProfile();
assert(currentProfile.name === 'Player_Alice', 'Identity: User profile saved and retrieved accurately');

// 2. Self request guard
const selfRequest = friendService.sendFriendRequest('Player_Alice');
assert(selfRequest === false, 'Friends Guard: Self friend request is strictly rejected');

// 3. Key sanitization
const rawKey = 'Player.Alice#123$test[ok]';
const sanitized = sanitizeKey(rawKey);
assert(!sanitized.includes('.') && !sanitized.includes('#') && !sanitized.includes('$'), 'Sanitization: Firebase key cleans invalid RTDB characters');

// 4. Friend Request Creation
const sentOk = friendService.sendFriendRequest('Player_Bob');
assert(sentOk === true, 'Friend Request: Valid friend request to Player_Bob created successfully');

// 5. Bilateral Friend Acceptance
const testReq: FriendRequest = {
  id: 'req_test_123',
  fromName: 'Player_Alice',
  fromAvatar: '🐱',
  fromLevel: 5,
  toName: 'Player_Bob',
  timestamp: Date.now(),
};

// Simulate User B accepting User A's request
profileService.saveProfile(userBProfile);
friendService.acceptFriendRequest(testReq);

const userBFriends = friendService.getFriends();
assert(
  userBFriends.some((f) => f.name === 'Player_Alice'),
  'Bilateral Acceptance: Player_Alice appears in Player_Bob\'s friend list'
);

// 6. Duplicate friend request rejection
const duplicateReq = friendService.sendFriendRequest('Player_Alice');
assert(duplicateReq === false, 'Deduplication: Duplicate friend request to existing friend is rejected');

// 7. Remove Friend
friendService.removeFriend('Player_Alice');
const afterRemoveFriends = friendService.getFriends();
assert(
  !afterRemoveFriends.some((f) => f.name === 'Player_Alice'),
  'Friend Deletion: Friend cleanly removed from friend list'
);

// ─── PART 2: PUBLIC ROOMS SYSTEM AUDIT ────────────────────────────────
console.log('\n--- 2. Public Rooms Discovery, Publishing & Joining ---');

const testPublicRoom: PublicRoomInfo = {
  roomId: 'pub_room_001',
  roomCode: 'PUB789',
  gameId: '3d-mini-arena',
  gameName: '3D Mini Arena',
  hostName: 'Host_Sarah',
  playerCount: 1,
  maxPlayers: 4,
  status: 'waiting',
  isPublic: true,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

// 8. Publish Room
publicRoomService.saveLocalPublicRoom(testPublicRoom);
const publicList = publicRoomService.getLocalPublicRooms();
assert(
  publicList.some((r) => r.roomId === 'pub_room_001'),
  'Public Rooms: Room successfully published and stored in public room registry'
);

// 9. Discovery & Filter
const roomsToFilter: PublicRoomInfo[] = [
  testPublicRoom,
  {
    ...testPublicRoom,
    roomId: 'expired_room',
    createdAt: Date.now() - 5 * 3600 * 1000, // 5 hours old
    updatedAt: Date.now() - 5 * 3600 * 1000,
  },
  {
    ...testPublicRoom,
    roomId: 'finished_room',
    status: 'finished',
  },
];

const freshRooms = filterFreshRooms(roomsToFilter);
assert(freshRooms.length === 1 && freshRooms[0].roomId === 'pub_room_001', 'Filtering: Expired (>3h) and finished rooms are cleanly excluded from public list');

// 10. Status Update
publicRoomService.updateRoomStatus('pub_room_001', { status: 'playing', playerCount: 2 });
const updatedList = publicRoomService.getLocalPublicRooms();
const updatedRoom = updatedList.find((r) => r.roomId === 'pub_room_001');
assert(updatedRoom?.status === 'playing', 'Room Lifecycle: Room status updated to "playing"');
assert(updatedRoom?.playerCount === 2, 'Room Lifecycle: Player count updated accurately');

// 11. Unpublish / Destroy Room
publicRoomService.unpublishRoom('pub_room_001');
const remainingPublic = publicRoomService.getLocalPublicRooms();
assert(
  !remainingPublic.some((r) => r.roomId === 'pub_room_001'),
  'Unpublish: Room cleanly removed when destroyed or closed'
);

// ─── PART 3: LEADERBOARD VALUE & TECHNICAL AUDIT ─────────────────────
console.log('\n--- 3. Leaderboard Value & Technical Audit ---');

const lbData = leaderboardService.getLeaderboard('xp', 'all');
assert(Array.isArray(lbData.topPlayers) && lbData.topPlayers.length > 0, 'Leaderboard: Top players list is populated');
assert(Boolean(lbData.myRank && lbData.myRank.name), 'Leaderboard: Local player ranking entry is generated');
assert(lbData.myRank.isMe === true, 'Leaderboard: Local player marked with isMe flag');

console.log('📌 Leaderboard Technical Audit Summary:');
console.log('   - Data Model: Client-Side XP / Streak benchmark tier comparison.');
console.log('   - Backend Overhead: 0 Firebase read/writes (No costly unverified cloud aggregate).');
console.log('   - Final Phase 90 Classification: DEFER (Server Cloud Rankings deferred; Client Benchmark kept safe).');

// ─── PART 4: ROOMSERVICE & MULTIPLAYER REGRESSION SAFETY ─────────────
console.log('\n--- 4. Core RoomService & Multiplayer Regression Safety ---');

const localService = new LocalRoomService();

async function runRegression() {
  // Create Room
  const { room, playerId: hostId } = await localService.createRoom('HostPlayer', '3d-mini-arena');
  assert(Boolean(room.roomId && room.roomCode), 'Regression: Room created with valid roomId and roomCode');
  assert(room.hostId === hostId, 'Regression: Creator assigned as host');

  // Join Room
  const { room: joinedRoom, playerId: guestId } = await localService.joinRoom(room.roomCode, 'GuestPlayer');
  assert(joinedRoom.roomId === room.roomId, 'Regression: Guest joined identical room session (roomId match)');
  assert(guestId !== hostId, 'Regression: Guest assigned unique distinct playerId');
  assert(Object.keys(joinedRoom.players).length === 2, 'Regression: Both players registered in room');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL PHASE 90 SOCIAL & PUBLIC ROOMS AUDIT TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runRegression();
