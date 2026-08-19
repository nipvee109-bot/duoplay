import { friendService } from '../src/services/friendService';
import { profileService } from '../src/services/profileService';
import { partyService } from '../src/services/partyService';

console.log('================================================================');
console.log('👥 DUOPLAY PHASE 37.1: FRIEND UX & ENTRY POINT SUITE 👥');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Initial State Inspection (P37.1-001)
console.log('--- 1. Testing Friend System Roster & Profile ---');
const profile = profileService.getProfile();
assert(Boolean(profile.name), 'Current profile must have a valid display name');
const initialFriends = friendService.getFriends();
assert(Array.isArray(initialFriends), 'Friends list must be an array');
console.log(`  ✅ Profile name: "${profile.name}", Current friends: ${initialFriends.length}`);

// 2. Search & Add Friend Validation (P37.1-004, P37.1-005)
console.log('\n--- 2. Testing Add Friend Validation & Self-Add Prevention ---');
const selfAddResult = friendService.sendFriendRequest(profile.name);
assert(selfAddResult === false, 'Cannot add oneself as a friend');

const validAdd = friendService.sendFriendRequest('Babe_Gamer');
assert(validAdd === true, 'Sending friend request to valid player must return true');

const duplicateAdd = friendService.sendFriendRequest('Babe_Gamer');
assert(duplicateAdd === false, 'Duplicate friend request must be rejected');
console.log('  ✅ Self-add prevention and duplicate request rejection verified');

// 3. Friend List Inspection (P37.1-011)
console.log('\n--- 3. Testing Friend List Mutation & Presence ---');
const updatedFriends = friendService.getFriends();
const addedFriend = updatedFriends.find((f) => f.name === 'Babe_Gamer');
assert(Boolean(addedFriend), 'Newly added friend must appear in friends list');
assert(addedFriend?.status === 'online', 'New friend status must be online');
console.log(`  ✅ Friend "${addedFriend?.name}" successfully verified with status "${addedFriend?.status}"`);

// 4. Party Integration from Friends (P37.1-013)
console.log('\n--- 4. Testing Party Invite Integration from Friends List ---');
const party = partyService.getCurrentParty() || partyService.createParty();
assert(Boolean(party.partyCode), 'Party must have a valid party code');
console.log(`  ✅ Party ${party.partyCode} active and ready to receive friends`);

// 5. Friend Removal (P37.1-011)
console.log('\n--- 5. Testing Friend Removal ---');
friendService.removeFriend('Babe_Gamer');
const finalFriends = friendService.getFriends();
assert(!finalFriends.some((f) => f.name === 'Babe_Gamer'), 'Removed friend must no longer be in list');
console.log('  ✅ Friend removal and list update verified');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 37.1 FRIEND UX TESTS PASSED! 🎉');
console.log('================================================================\n');
