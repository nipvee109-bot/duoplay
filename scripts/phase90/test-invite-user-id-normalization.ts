/**
 * DUOPLAY PHASE 90.6: USER ID NORMALIZATION & INVITE PATH DELIVERY AUDIT SUITE
 * 
 * Verifies:
 * 1. ASCII username normalization
 * 2. Thai username normalization
 * 3. Thai username with spaces normalization
 * 4. Already encoded username normalization
 * 5. Double encoded username normalization (eliminating %25)
 * 6. Sender & receiver path equality
 * 7. Party invite delivery with Thai recipient
 * 8. Play invite delivery with Thai recipient & valid gameId
 * 9. Fake user rejection
 * 10. Self invite rejection (raw vs encoded)
 * 11. Duplicate invite rejection
 * 12. Firebase path consistency (no double encoding)
 */

import { getCanonicalUserId, sanitizeFirebaseKey } from '../../src/utils/identity';
import { inviteService, DuoPlayInvite } from '../../src/services/inviteService';
import { friendService, DuoUser } from '../../src/services/friendService';
import { profileService, GuestProfile } from '../../src/services/profileService';
import { cleanFirebasePayload } from '../../src/services/firebaseClient';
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
console.log('💎 DUOPLAY PHASE 90.6: USER ID NORMALIZATION & INVITE DELIVERY SUITE 💎');
console.log('========================================================================\n');

async function runSuite() {
  // ─── 1. ASCII USERNAME ──────────────────────────────────────────────
  console.log('--- 1. ASCII Username Normalization ---');
  const asciiRaw = 'player_alice';
  const asciiCanonical = getCanonicalUserId(asciiRaw);
  const asciiKey = sanitizeFirebaseKey(asciiRaw);
  assert(
    asciiCanonical === 'player_alice' && asciiKey === 'player_alice',
    '1. ASCII username: canonical is "player_alice" and key is "player_alice"'
  );

  // ─── 2. THAI USERNAME ───────────────────────────────────────────────
  console.log('\n--- 2. Thai Username Normalization ---');
  const thaiRaw = 'ฟ';
  const thaiCanonical = getCanonicalUserId(thaiRaw);
  const thaiKey = sanitizeFirebaseKey(thaiRaw);
  assert(
    thaiCanonical === 'ฟ' && thaiKey === '%e0%b8%9f',
    '2. Thai username: canonical is "ฟ" and key is "%e0%b8%9f"'
  );

  // ─── 3. THAI USERNAME WITH SPACES ───────────────────────────────────
  console.log('\n--- 3. Thai Username With Spaces ---');
  const thaiSpaceRaw = 'ผู้เล่นใหม่ แ';
  const thaiSpaceCanonical = getCanonicalUserId(thaiSpaceRaw);
  const thaiSpaceKey = sanitizeFirebaseKey(thaiSpaceRaw);
  assert(
    thaiSpaceCanonical === 'ผู้เล่นใหม่ แ' && !thaiSpaceKey.includes('%25') && thaiSpaceKey.includes('%20'),
    '3. Thai username with spaces: canonical preserves space, key encodes strictly once without %25'
  );

  // ─── 4. ALREADY ENCODED USERNAME ───────────────────────────────────
  console.log('\n--- 4. Single-Encoded Username Normalization ---');
  const singleEncoded = '%e0%b8%9f';
  const singleCanonical = getCanonicalUserId(singleEncoded);
  const singleKey = sanitizeFirebaseKey(singleEncoded);
  assert(
    singleCanonical === 'ฟ' && singleKey === '%e0%b8%9f',
    '4. Already-encoded "%e0%b8%9f" decodes to canonical "ฟ" and re-keys to single-encoded "%e0%b8%9f"'
  );

  // ─── 5. DOUBLE ENCODED USERNAME ─────────────────────────────────────
  console.log('\n--- 5. Double-Encoded Username Normalization ---');
  const doubleEncoded = '%25e0%25b8%259f';
  const doubleCanonical = getCanonicalUserId(doubleEncoded);
  const doubleKey = sanitizeFirebaseKey(doubleEncoded);
  assert(
    doubleCanonical === 'ฟ' && doubleKey === '%e0%b8%9f',
    '5. Double-encoded "%25e0%25b8%259f" unwinds to canonical "ฟ" and keys to single-encoded "%e0%b8%9f"'
  );

  // ─── 6. SENDER & RECEIVER PATH EQUALITY ────────────────────────────
  console.log('\n--- 6. Sender & Receiver Path Equality ---');
  const senderTargetRaw = '%25e0%25b8%259f'; // Sender passed double encoded
  const receiverSubRaw = 'ฟ';                 // Receiver subscribed with raw Thai
  const senderFirebaseKey = sanitizeFirebaseKey(senderTargetRaw);
  const receiverFirebaseKey = sanitizeFirebaseKey(receiverSubRaw);
  const senderPath = `friendInvites/${senderFirebaseKey}`;
  const receiverPath = `friendInvites/${receiverFirebaseKey}`;
  assert(
    senderPath === receiverPath && senderPath === 'friendInvites/%e0%b8%9f',
    `6. Sender path (${senderPath}) === Receiver subscription path (${receiverPath}) 100% MATCH`
  );

  // ─── 7. PARTY INVITE DELIVERY WITH THAI RECIPIENT ──────────────────
  console.log('\n--- 7. Party Invite Delivery With Thai Recipient ---');
  const senderProfile: GuestProfile = {
    name: 'Player_Alice',
    avatar: '🐱',
    gamesPlayed: 5,
    wins: 3,
    winStreak: 1,
    xp: 150,
    totalXp: 150,
    level: 2,
    createdAt: Date.now(),
  };

  const thaiReceiverProfile: GuestProfile = {
    name: 'ผู้เล่นใหม่แ',
    avatar: '🐼',
    gamesPlayed: 10,
    wins: 6,
    winStreak: 2,
    xp: 300,
    totalXp: 300,
    level: 3,
    createdAt: Date.now(),
  };

  profileService.saveProfile(senderProfile);
  await friendService.registerUser(senderProfile);
  await friendService.registerUser(thaiReceiverProfile);

  const partyRes = await inviteService.sendInvite({
    type: 'party',
    toUser: {
      userId: thaiReceiverProfile.name,
      name: thaiReceiverProfile.name,
    },
    roomId: 'room_pty_thai_100',
    roomCode: 'THAI100',
  });

  assert(partyRes.success === true, '7a. Party invite to Thai user sent successfully');
  assert(partyRes.invite?.toUserId === 'ผู้เล่นใหม่แ', '7b. Party invite payload preserves canonical toUserId: "ผู้เล่นใหม่แ"');

  // Verify Thai recipient receives the invite
  profileService.saveProfile(thaiReceiverProfile);
  const thaiIncoming = inviteService.getIncomingInvites('ผู้เล่นใหม่แ');
  assert(thaiIncoming.length > 0 && thaiIncoming[0].roomCode === 'THAI100', '7c. Thai recipient receives party invite in incoming queue');

  // ─── 8. PLAY INVITE DELIVERY WITH THAI RECIPIENT & GAME ID ─────────
  console.log('\n--- 8. Play Invite Delivery With Thai Recipient ---');
  profileService.saveProfile(senderProfile);
  const playRes = await inviteService.sendInvite({
    type: 'play',
    toUser: {
      userId: '%e0%b8%9c%e0%b8%b9%e0%b9%89%e0%b9%80%e0%b8%a5%e0%b9%88%e0%b8%99%e0%b9%83%e0%b8%ab%e0%b8%a1%e0%b9%88%e0%b9%81', // Encoded
      name: 'ผู้เล่นใหม่แ',
    },
    roomId: 'room_bat_thai_200',
    roomCode: 'BAT999',
    gameId: 'battle-arena',
    gameName: 'Battle Arena',
  });

  assert(playRes.success === true, '8a. Play invite sent to encoded Thai user successfully');
  assert(
    playRes.invite?.gameId === 'battle-arena' &&
    GAME_DEFINITIONS.some((g) => g.id === 'battle-arena'),
    '8b. Play invite contains valid registered gameId "battle-arena"'
  );

  profileService.saveProfile(thaiReceiverProfile);
  const thaiPlayIncoming = inviteService.getIncomingInvites('ผู้เล่นใหม่แ');
  assert(
    thaiPlayIncoming.some((i) => i.gameId === 'battle-arena' && i.roomCode === 'BAT999'),
    '8c. Thai recipient receives play invite with correct gameId'
  );

  // ─── 9. FAKE USER REJECTION ─────────────────────────────────────────
  console.log('\n--- 9. Fake User Rejection ---');
  profileService.saveProfile(senderProfile);
  const fakeRes = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: '', name: '' },
    roomId: 'room_fake',
    roomCode: 'FAK000',
  });
  assert(fakeRes.success === false && fakeRes.error === 'INVALID_USER', '9. Fake/empty target user rejected');

  // ─── 10. SELF INVITE REJECTION (RAW VS ENCODED) ─────────────────────
  console.log('\n--- 10. Self Invite Rejection Across Encodings ---');
  profileService.saveProfile(thaiReceiverProfile);
  // Sender is raw "ผู้เล่นใหม่แ", target is encoded "%e0%b8%9c..."
  const selfRes = await inviteService.sendInvite({
    type: 'party',
    toUser: {
      userId: '%e0%b8%9c%e0%b8%b9%e0%b9%89%e0%b9%80%e0%b8%a5%e0%b9%88%e0%b8%99%e0%b9%83%e0%b8%ab%e0%b8%a1%e0%b9%88%e0%b9%81',
      name: 'ผู้เล่นใหม่แ',
    },
    roomId: 'room_self',
    roomCode: 'SLF999',
  });
  assert(selfRes.success === false && selfRes.error === 'SELF_INVITE', '10. Self invite rejected even when comparing raw Thai vs encoded Thai');

  // ─── 11. DUPLICATE INVITE REJECTION ─────────────────────────────────
  console.log('\n--- 11. Duplicate Invite Rejection ---');
  profileService.saveProfile(senderProfile);
  const dup1 = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_bob', name: 'Player_Bob' },
    roomId: 'room_dup_test',
    roomCode: 'DUP999',
  });
  const dup2 = await inviteService.sendInvite({
    type: 'party',
    toUser: { userId: 'player_bob', name: 'Player_Bob' },
    roomId: 'room_dup_test',
    roomCode: 'DUP999',
  });
  assert(dup1.success === true && dup2.success === false && dup2.error === 'DUPLICATE_INVITE', '11. Duplicate invite within cooldown is rejected');

  // ─── 12. FIREBASE PATH CONSISTENCY (NO %25 DOUBLE ENCODING) ─────────
  console.log('\n--- 12. Firebase Path Consistency Audit ---');
  const sampleTestUsers = [
    'ฟ',
    '%e0%b8%9f',
    '%25e0%25b8%259f',
    'ผู้เล่นใหม่แ',
    'ทดสอบ',
    'ผู้เล่นไทย',
    'player_alice',
    'Player Bob',
  ];

  let allKeysSingleEncoded = true;
  for (const user of sampleTestUsers) {
    const key = sanitizeFirebaseKey(user);
    if (key.includes('%25')) {
      allKeysSingleEncoded = false;
      console.error(`Double encoding detected on input "${user}" -> key: "${key}"`);
    }
  }

  assert(allKeysSingleEncoded === true, '12. All Firebase paths are single-encoded; ZERO "%25" double-encodings found');

  // Summary
  console.log('\n========================================================================');
  console.log(`📊 PHASE 90.6 AUDIT RESULTS: ${testsPassed} / ${testsPassed + testsFailed} PASSED (Failed: ${testsFailed})`);
  console.log('========================================================================');

  if (testsFailed === 0) {
    console.log('🎉 ALL 12/12 PHASE 90.6 USER ID NORMALIZATION TESTS PASSED!\n');
  } else {
    process.exit(1);
  }
}

runSuite();
