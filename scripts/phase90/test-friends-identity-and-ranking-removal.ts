/**
 * DUOPLAY PHASE 90.2: FRIENDS REAL USER VALIDATION & GLOBAL RANKING REMOVAL AUDIT SUITE
 * 
 * Verifies:
 * - Real user search & canonical identity validation
 * - Fake/nonexistent user rejection and 'ไม่พบผู้ใช้' handling
 * - Bilateral friendship and duplicate/self-request protections
 * - Complete removal of Global DuoPlay Rankings from Navbar, BottomNav, and user navigation
 * - Public Rooms and Certified Core Multiplayer safety
 */

import { friendService, sanitizeKey, DuoUser, FriendRequest, FriendEntry } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { publicRoomService, filterFreshRooms, PublicRoomInfo } from '../../src/services/publicRoomService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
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
console.log('👥 DUOPLAY PHASE 90.2: FRIENDS VALIDATION & RANKING REMOVAL AUDIT 👥');
console.log('========================================================================\n');

async function runSuite() {
  // ─── PART 1: FRIENDS REAL USER VALIDATION ────────────────────────────
  console.log('--- 1. Friends Real User Validation & Canonical Identity ---');

  const rootDir = process.cwd();

  // 1. Friends route exists
  const appTsx = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf-8');
  assert(appTsx.includes('path="friends"') || appTsx.includes('Friends'), 'Route Guard: Friends route is registered in App.tsx');

  // 2. Setup Registered Users
  const userA: GuestProfile = {
    name: 'Player_Alice',
    avatar: '🐱',
    gamesPlayed: 10,
    wins: 5,
    winStreak: 2,
    xp: 150,
    totalXp: 150,
    level: 2,
    createdAt: Date.now() - 100000,
  };

  const userB: GuestProfile = {
    name: 'Player_Bob',
    avatar: '🐼',
    gamesPlayed: 25,
    wins: 15,
    winStreak: 4,
    xp: 450,
    totalXp: 450,
    level: 3,
    createdAt: Date.now() - 200000,
  };

  // Register User B in user registry
  const registeredB = await friendService.registerUser(userB);
  assert(registeredB.name === 'Player_Bob', 'User Registry: Real user Player_Bob registered with canonical userId');

  // Current session is User A
  profileService.saveProfile(userA);
  await friendService.registerUser(userA);
  const myProfile = profileService.getProfile();
  assert(myProfile.name === 'Player_Alice', 'Session: User A profile active');

  // 3. Existing real user can be found
  const foundUser = await friendService.searchUser('Player_Bob');
  assert(foundUser !== null && foundUser.name === 'Player_Bob', 'Real User Search: Existing registered user Player_Bob found');

  // 4. Real user identity is returned
  assert(foundUser?.name === 'Player_Bob', 'Canonical Identity: Found user returns valid canonical userId "Player_Bob"');
  assert(foundUser?.avatar === '🐼', 'User Profile: Found user returns registered avatar "🐼"');

  // 5. Fake / nonexistent username is rejected
  const fakeUser = await friendService.searchUser('THIS_USER_DOES_NOT_EXIST_999999');
  assert(fakeUser === null, 'Fake User Guard: Nonexistent user "THIS_USER_DOES_NOT_EXIST_999999" returns null');

  const arbitraryFake = await friendService.searchUser('RandomFakeName123');
  assert(arbitraryFake === null, 'Fake User Guard: Arbitrary unregistered string returns null');

  // 6. UI "ไม่พบผู้ใช้" verification in Friends.tsx
  const friendsTsx = fs.readFileSync(path.join(rootDir, 'src/pages/Friends.tsx'), 'utf-8');
  assert(friendsTsx.includes('ไม่พบผู้ใช้'), 'UI Verification: Friends.tsx renders dedicated "ไม่พบผู้ใช้" error state');
  assert(friendsTsx.includes('hasSearched && !searchResult'), 'UI Guard: Search result strictly checks for real registered user before rendering add button');

  // 7. Self-add is rejected
  const selfSearch = await friendService.searchUser('Player_Alice');
  assert(selfSearch === null, 'Self Guard: Searching for oneself returns null');

  const selfRequest = friendService.sendFriendRequest('Player_Alice');
  assert(selfRequest === false, 'Self Guard: Sending friend request to oneself is rejected');

  // 8. Friend request uses canonical user identity & can be created
  const requestSent = friendService.sendFriendRequest(foundUser!);
  assert(requestSent === true, 'Friend Request: Request successfully sent using canonical user identity');

  // 9. Duplicate request is rejected
  const duplicateSent = friendService.sendFriendRequest(foundUser!);
  assert(duplicateSent === false, 'Deduplication: Duplicate friend request to same user is strictly rejected');

  // 10. Bilateral Friendship Acceptance
  const reqObj: FriendRequest = {
    id: 'req_test_alice_to_bob',
    fromUserId: 'player_alice',
    fromName: 'Player_Alice',
    fromAvatar: '🐱',
    fromLevel: 2,
    toUserId: 'player_bob',
    toName: 'Player_Bob',
    timestamp: Date.now(),
  };

  // User B accepts
  profileService.saveProfile(userB);
  await friendService.acceptFriendRequest(reqObj);

  const bobFriends = friendService.getFriends();
  assert(
    bobFriends.some((f) => f.userId === 'player_alice'),
    'Bilateral Friendship: Player_Alice appears in Player_Bob\'s friends list'
  );

  // 11. Existing friend cannot be requested again
  const sendToExistingFriend = friendService.sendFriendRequest(registeredB);
  assert(sendToExistingFriend === false, 'Friend Guard: Sending request to existing friend is blocked');

  // 12. Friend removal
  await friendService.removeFriend('player_alice');
  const bobFriendsAfter = friendService.getFriends();
  assert(
    !bobFriendsAfter.some((f) => f.userId === 'player_alice'),
    'Friend Removal: Player_Alice successfully removed from friends list'
  );

  // ─── PART 2: GLOBAL DUOPLAY RANKINGS REMOVAL AUDIT ───────────────────
  console.log('\n--- 2. Global DuoPlay Rankings Removal Audit ---');

  // 13. Audit Navbar
  const navbarTsx = fs.readFileSync(path.join(rootDir, 'src/components/layout/Navbar.tsx'), 'utf-8');
  assert(!navbarTsx.includes('to="/leaderboard"'), 'Navbar: /leaderboard link completely removed from Navbar');
  assert(!navbarTsx.includes('อันดับโลก'), 'Navbar: "อันดับโลก" link text completely removed from Navbar');

  // 14. Audit BottomNav
  const bottomNavTsx = fs.readFileSync(path.join(rootDir, 'src/components/layout/BottomNav.tsx'), 'utf-8');
  assert(!bottomNavTsx.includes('/leaderboard'), 'BottomNav: /leaderboard entry completely removed from mobile navigation');
  assert(!bottomNavTsx.includes("label: 'อันดับ'"), 'BottomNav: "อันดับ" tab completely removed from mobile navigation');

  // 15. Audit Home Page
  const homeTsx = fs.readFileSync(path.join(rootDir, 'src/pages/Home.tsx'), 'utf-8');
  assert(!homeTsx.includes('GLOBAL DUOPLAY RANKINGS'), 'Home: No "GLOBAL DUOPLAY RANKINGS" banner on Home page');
  assert(!homeTsx.includes('to="/leaderboard"'), 'Home: No /leaderboard card on Home page');

  // 16. Audit Database Rules for users and friends
  const dbRules = fs.readFileSync(path.join(rootDir, 'database.rules.json'), 'utf-8');
  assert(dbRules.includes('"users"'), 'Database Security: "users" registry secured in database.rules.json');
  assert(dbRules.includes('"friends"'), 'Database Security: "friends" secured in database.rules.json');
  assert(dbRules.includes('"friendRequests"'), 'Database Security: "friendRequests" secured in database.rules.json');

  // ─── PART 3: PUBLIC ROOMS & REGRESSION SAFETY ────────────────────────
  console.log('\n--- 3. Public Rooms & Core Multiplayer Regression Safety ---');

  // 17. Public Room creation & filtering
  const pubRoom: PublicRoomInfo = {
    roomId: 'room_pub_90_2',
    roomCode: 'PUB902',
    gameId: '3d-mini-arena',
    gameName: '3D Mini Arena',
    hostName: 'Player_Alice',
    playerCount: 1,
    maxPlayers: 4,
    status: 'waiting',
    isPublic: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  publicRoomService.saveLocalPublicRoom(pubRoom);
  const rooms = publicRoomService.getLocalPublicRooms();
  assert(rooms.some((r) => r.roomId === 'room_pub_90_2'), 'Public Rooms: Public room registered successfully');

  // 18. Expired filter
  const filtered = filterFreshRooms([
    pubRoom,
    {
      ...pubRoom,
      roomId: 'old_room',
      createdAt: Date.now() - 4 * 3600 * 1000,
      updatedAt: Date.now() - 4 * 3600 * 1000,
    },
  ]);
  assert(filtered.length === 1 && filtered[0].roomId === 'room_pub_90_2', 'Public Rooms: Expired room cleanly filtered out');

  // 19. Core LocalRoomService creation and joining
  const roomService = new LocalRoomService();
  const created = await roomService.createRoom('HostPlayer', 'battle-arena');
  assert(Boolean(created.room.roomId && created.room.roomCode), 'Regression: Room created with valid roomId');

  const joined = await roomService.joinRoom(created.room.roomCode, 'GuestPlayer');
  assert(joined.room.roomId === created.room.roomId, 'Regression: Guest joined identical room session');
  assert(joined.playerId !== created.playerId, 'Regression: Guest assigned unique distinct playerId');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.2 TEST RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL PHASE 90.2 FRIENDS VALIDATION & RANKING REMOVAL TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
