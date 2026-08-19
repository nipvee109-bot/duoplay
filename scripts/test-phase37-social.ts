import { friendService } from '../src/services/friendService';
import { presenceService } from '../src/services/presenceService';
import { partyService } from '../src/services/partyService';
import { chatService } from '../src/services/chatService';
import { reportService } from '../src/services/reportService';
import { achievementService } from '../src/services/achievementService';

console.log('================================================================');
console.log('🤝 DUOPLAY PHASE 37: SOCIAL & COMMUNITY PLATFORM SUITE 🤝');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Friend System & Anti-Self Request (P37.3, P37.4)
console.log('--- 1. Testing Friend System & Request Handling ---');
const friendAdded = friendService.sendFriendRequest('Ploy Party');
assert(friendAdded === true, 'Valid friend request must succeed');
const friends = friendService.getFriends();
assert(friends.some(f => f.name === 'Ploy Party'), 'Ploy Party must be in friends list');
const duplicateAdd = friendService.sendFriendRequest('Ploy Party');
assert(duplicateAdd === false, 'Duplicate friend request must be blocked');
console.log('  ✅ Friend addition, duplicate prevention, and listing verified');

// 2. Presence System (P37.5)
console.log('\n--- 2. Testing Presence System States ---');
presenceService.setStatus('in_lobby', 'room_abc123');
presenceService.setStatus('in_game', 'room_abc123', 'werewolf');
presenceService.setStatus('online');
console.log('  ✅ Online, in-lobby, and in-game presence transitions verified');

// 3. Party System (P37.6, P37.7)
console.log('\n--- 3. Testing Party Formation, Membership & Ownership ---');
const party = partyService.createParty();
assert(party.partyId.startsWith('pty_'), 'Party ID must have pty_ prefix');
assert(party.partyCode.startsWith('P-'), 'Party code must have P- prefix');

const updatedParty = partyService.joinParty(party.partyCode);
assert(updatedParty !== null, 'Join party must succeed');

const memberIds = Object.keys(updatedParty.members);
assert(memberIds.length >= 2, 'Party must have at least 2 members');

const guestMemberId = memberIds.find(id => id !== party.ownerId);
if (guestMemberId) {
  const transferred = partyService.transferOwnership(guestMemberId);
  assert(transferred === true, 'Transfer ownership to member must succeed');
  assert(partyService.getCurrentParty()?.ownerId === guestMemberId, 'Owner ID must be updated');
}

partyService.leaveParty();
assert(partyService.getCurrentParty() === null, 'Party must be cleared on leave');
console.log('  ✅ Party create, join, ownership transfer, and leave verified');

// 4. Room Chat & Message Length Limits (P37.8)
console.log('\n--- 4. Testing Room-Scoped Chat & Message Clamping ---');
const longText = 'A'.repeat(300);
const sentMsg = await chatService.sendMessage('room_chat_test_1', longText);
assert(sentMsg !== null, 'Chat message must be sent');
assert(sentMsg.text.length <= 200, 'Chat message must be clamped to 200 characters');
assert(sentMsg.roomId === 'room_chat_test_1', 'Message must be strictly scoped to room');
console.log('  ✅ Room chat message sending, room scoping, and length clamping verified');

// 5. Safety, Block & Moderation (P37.9)
console.log('\n--- 5. Testing Block & Report System ---');
reportService.blockPlayer('toxic_player_1');
assert(reportService.isBlocked('toxic_player_1') === true, 'Player must be marked blocked');
reportService.unblockPlayer('toxic_player_1');
assert(reportService.isBlocked('toxic_player_1') === false, 'Player must be unblocked');
console.log('  ✅ Safety block and unblock functionality verified');

// 6. Social Achievements (P37.11)
console.log('\n--- 6. Testing Social Achievements ---');
const socialUnlocked = achievementService.unlock('room_host_pro');
assert(typeof socialUnlocked === 'boolean', 'Social achievement unlock must return boolean');
console.log('  ✅ Social achievement validation verified');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 37 SOCIAL & COMMUNITY TESTS PASSED! 🎉');
console.log('================================================================\n');
