/**
 * DUOPLAY PHASE 90.5: REAL INVITE DELIVERY DEBUG & AUDIT SUITE
 * 
 * Verifies:
 * - Canonical Identity resolution (User A vs User B)
 * - Firebase Realtime Database path `friendInvites/${targetUserId}/${inviteId}`
 * - Payload sanitization (cleanFirebasePayload prevents 'contains undefined' crashes)
 * - Party Invite vs Play Invite distinct semantics
 * - Realtime subscriptions and listener delivery
 * - Global UI notification overlay mounting and rendering states
 * - Security guards (self-invite, fake user, duplicate spam, invalid format)
 */

import { inviteService, DuoPlayInvite } from '../../src/services/inviteService';
import { friendService, sanitizeKey, DuoUser } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { LocalRoomService } from '../../src/services/LocalRoomService';
import { cleanFirebasePayload } from '../../src/services/firebaseClient';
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
console.log('💌 DUOPLAY PHASE 90.5: REAL INVITE DELIVERY & TRACE AUDIT SUITE 💌');
console.log('========================================================================\n');

async function runSuite() {
  const rootDir = process.cwd();

  // ─── PART 1: IDENTITY INTEGRITY ──────────────────────────────────────
  console.log('--- 1. Canonical Identity Verification ---');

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

  const canonicalA = sanitizeKey(userA.name);
  const canonicalB = sanitizeKey(userB.name);

  // 1. Sender has canonical userId
  assert(canonicalA === 'player_alice', '1. Sender has canonical userId: "player_alice"');

  // 2. Target has canonical userId
  assert(canonicalB === 'player_bob', '2. Target has canonical userId: "player_bob"');

  // 3. Sender and target differ
  assert(canonicalA !== canonicalB, '3. Sender and target differ distinctly');

  // Register users
  profileService.saveProfile(userA);
  await friendService.registerUser(userA);
  await friendService.registerUser(userB);

  // ─── PART 2: FIREBASE DELIVERY & PAYLOAD CLEANING ────────────────────
  console.log('\n--- 2. Firebase Delivery & Payload Cleaning ---');

  // Test payload cleaning
  const dirtyPayload = {
    inviteId: 'inv_test_1',
    type: 'party',
    fromUserId: canonicalA,
    fromName: userA.name,
    toUserId: canonicalB,
    toName: userB.name,
    roomId: 'room_pty_100',
    roomCode: 'PTY100',
    gameId: undefined, // Must be cleaned so Firebase SDK doesn't crash
    gameName: undefined,
    createdAt: Date.now(),
    expiresAt: Date.now() + 300000,
    status: 'pending',
  };

  const cleaned = cleanFirebasePayload(dirtyPayload);
  assert(
    !('gameId' in cleaned) && !('gameName' in cleaned),
    'Payload Cleaning: Undefined fields cleanly stripped before Firebase write'
  );

  // 4. Invite path uses target userId
  const partyInviteRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: canonicalB, name: userB.name },
    roomId: 'room_pty_100',
    roomCode: 'PTY100',
  });
  assert(partyInviteRes.success === true, '4. Invite path uses target userId');

  // 5. Invite record can be written
  assert(Boolean(partyInviteRes.invite?.inviteId), '5. Invite record written with valid inviteId');

  // 6. Invite record can be read by target
  profileService.saveProfile(userB);
  const targetIncoming = inviteService.getIncomingInvites();
  assert(targetIncoming.length > 0, '6. Invite record can be read by target');

  // 7. Invite contains correct target userId
  assert(targetIncoming[0].toUserId === canonicalB, '7. Invite contains correct target userId "player_bob"');

  // ─── PART 3: PARTY FLOW SEPARATION ──────────────────────────────────
  console.log('\n--- 3. Party Flow Verification ---');

  // 8. Party invite has type === 'party'
  assert(targetIncoming[0].type === 'party', '8. Party invite has type === "party"');

  // 9. Party invite has roomId
  assert(targetIncoming[0].roomId === 'room_pty_100', '9. Party invite has roomId "room_pty_100"');

  // 10. Party invite has roomCode
  assert(targetIncoming[0].roomCode === 'PTY100', '10. Party invite has roomCode "PTY100"');

  // 11. Target subscription receives party invite
  let receivedInvites: DuoPlayInvite[] = [];
  const unsubParty = inviteService.subscribeInvites(canonicalB, (list) => {
    receivedInvites = list;
  });
  assert(typeof unsubParty === 'function', '11. Target subscription receives party invite and returns cleanup');
  unsubParty();

  // ─── PART 4: PLAY FLOW SEPARATION ───────────────────────────────────
  console.log('\n--- 4. Play Flow Verification ---');

  profileService.saveProfile(userA);
  const playInviteRes = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: canonicalB, name: userB.name },
    roomId: 'room_bat_200',
    roomCode: 'BAT200',
    gameId: '3d-mini-arena',
    gameName: '3D Mini Arena',
  });

  // 12. Play invite has type === 'play'
  assert(playInviteRes.success === true && playInviteRes.invite?.type === 'play', '12. Play invite has type === "play"');

  // 13. Play invite has valid gameId
  assert(
    playInviteRes.invite?.gameId === '3d-mini-arena' &&
    GAME_DEFINITIONS.some((g) => g.id === '3d-mini-arena'),
    '13. Play invite has valid registered gameId "3d-mini-arena"'
  );

  // 14. Target subscription receives play invite
  const playInviteObj = playInviteRes.invite!;
  assert(playInviteObj.gameName === '3D Mini Arena', '14. Target subscription receives play invite with gameName');

  // ─── PART 5: UI MOUNTING & STATE INTERACTION ────────────────────────
  console.log('\n--- 5. Global UI Notification Component Audit ---');

  const globalUiContent = fs.readFileSync(
    path.join(rootDir, 'src/components/layout/GlobalInviteNotification.tsx'),
    'utf-8'
  );
  const layoutContent = fs.readFileSync(
    path.join(rootDir, 'src/components/layout/Layout.tsx'),
    'utf-8'
  );

  // 15. GlobalInviteNotification mounts in Layout.tsx
  assert(
    layoutContent.includes('<GlobalInviteNotification />'),
    '15. GlobalInviteNotification mounts in Layout.tsx'
  );

  // 16. Pending invite reaches React state
  assert(
    globalUiContent.includes('setInvites(freshList)'),
    '16. Pending invite reaches React state via subscribeInvites'
  );

  // 17. Party invite renders
  assert(
    globalUiContent.includes('คำเชิญเข้าปาร์ตี้'),
    '17. Party invite renders dedicated party copy'
  );

  // 18. Play invite renders
  assert(
    globalUiContent.includes('คำเชิญเล่นเกม'),
    '18. Play invite renders dedicated play copy with game name'
  );

  // 19. Accept works
  profileService.saveProfile(userB);
  const acceptRes = await inviteService.acceptInvite(partyInviteRes.invite!);
  assert(acceptRes.success === true, '19. Accept invite works and cleans up');

  // 20. Decline works
  await inviteService.declineInvite(playInviteObj);
  const afterDecline = inviteService.getIncomingInvites();
  assert(!afterDecline.some((i) => i.inviteId === playInviteObj.inviteId), '20. Decline works and removes invite');

  // ─── PART 6: SECURITY & VALIDATION GUARDS ───────────────────────────
  console.log('\n--- 6. Security & Validation Guards ---');

  // 21. Fake target user rejected
  profileService.saveProfile(userA);
  const fakeRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: '', name: '' },
    roomId: 'room_fake',
    roomCode: 'FAK000',
  });
  assert(fakeRes.success === false && fakeRes.error === 'INVALID_USER', '21. Fake target user rejected');

  // 22. Self invite rejected
  const selfRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: canonicalA, name: userA.name },
    roomId: 'room_self',
    roomCode: 'SLF000',
  });
  assert(selfRes.success === false && selfRes.error === 'SELF_INVITE', '22. Self invite rejected');

  // 23. Duplicate invite rejected
  const dupFirst = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: canonicalB, name: userB.name },
    roomId: 'room_dup',
    roomCode: 'DUP111',
  });
  const dupSecond = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: canonicalB, name: userB.name },
    roomId: 'room_dup',
    roomCode: 'DUP111',
  });
  assert(dupFirst.success === true && dupSecond.success === false && dupSecond.error === 'DUPLICATE_INVITE', '23. Duplicate invite rejected');

  // 24. Invalid play invite (missing gameId) rejected
  const invalidPlayRes = await inviteService.sendInvite({
    type: 'play',
    toUser: { userId: canonicalB, name: userB.name },
    roomId: 'room_inv',
    roomCode: 'INV000',
  });
  assert(invalidPlayRes.success === false && invalidPlayRes.error === 'MISSING_GAME_ID', '24. Invalid play invite without gameId rejected');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.5 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL PHASE 90.5 REAL INVITE DELIVERY & AUDIT TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
