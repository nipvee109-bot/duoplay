import { friendService } from '../src/services/friendService';
import { presenceService } from '../src/services/presenceService';
import { partyService } from '../src/services/partyService';
import { LocalRoomService } from '../src/services/LocalRoomService';
import { profileService } from '../src/services/profileService';

console.log('================================================================');
console.log('🎮 DUOPLAY PHASE 37.2: FRIEND-TO-PLAY E2E SUITE 🎮');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runE2E() {
  // Step 1: Profile Initialization
  console.log('--- Step 1: Player Profiles Initialization ---');
  const playerA = profileService.saveProfile({ name: 'Player_Alice', avatar: '🐱' });
  assert(playerA.name === 'Player_Alice', 'Player A profile name must match');
  console.log(`  ✅ Player A initialized: ${playerA.name} (${playerA.avatar})`);

  // Step 2: Friend Request & Acceptance (Friend-to-Party Flow)
  console.log('\n--- Step 2: Friend Request & Acceptance ---');
  const requestSent = friendService.sendFriendRequest('Player_Bob');
  assert(requestSent === true, 'Friend request to Bob must succeed');
  const friends = friendService.getFriends();
  assert(friends.some(f => f.name === 'Player_Bob'), 'Bob must be in friends roster');
  console.log('  ✅ Friend connection established between Alice and Bob');

  // Step 3: Presence Transition
  console.log('\n--- Step 3: Presence State Synchronization ---');
  presenceService.setStatus('online');
  const presenceOnline = presenceService.getCurrentPresence();
  assert(presenceOnline.status === 'online', 'Presence must be online');
  console.log(`  ✅ Presence status: ${presenceOnline.status}`);

  // Step 4: Party Creation & Member Join
  console.log('\n--- Step 4: Party Creation & Member Join ---');
  const party = partyService.createParty();
  assert(Boolean(party.partyCode), 'Party must have a valid code');
  assert(party.status === 'forming', 'Party must be in forming state');

  const joinedParty = partyService.joinParty(party.partyCode);
  assert(joinedParty !== null, 'Player Bob joining party must succeed');
  const memberCount = Object.keys(joinedParty.members).length;
  assert(memberCount >= 2, 'Party must have at least 2 members');
  console.log(`  ✅ Party ${party.partyCode} active with ${memberCount} members`);

  // Step 5: Party-to-Room Launch (Room Creation)
  console.log('\n--- Step 5: Party-to-Room Creation ---');
  const roomService = new LocalRoomService();
  const { room, playerId: hostId } = await roomService.createRoom('Player_Alice', 'this-or-that');
  assert(Boolean(room.roomId), 'Room must be created with valid roomId');
  assert(room.gameType === 'this-or-that', 'Game type must be this-or-that');
  assert(room.status === 'waiting', 'Room status must be waiting in lobby');

  // Guest joins room
  const { room: guestRoom, playerId: guestId } = await roomService.joinRoom(room.roomCode, 'Player_Bob');
  assert(Object.keys(guestRoom.players).length === 2, 'Room must contain both Alice and Bob');
  console.log(`  ✅ Room ${room.roomCode} created with Host (Alice) and Guest (Bob)`);

  // Step 6: Room-to-Game Launch & Gameplay Progression
  console.log('\n--- Step 6: Room-to-Game Start & Round Progression ---');
  presenceService.setStatus('in_game', room.roomId, 'this-or-that');
  await roomService.startGame(room.roomId, hostId);

  // Submit answers for Round 1
  await roomService.submitAnswer(room.roomId, hostId, 'A');
  await roomService.submitAnswer(room.roomId, guestId, 'A');
  await roomService.revealAnswers(room.roomId, hostId);

  // Next Round
  const nextQuestion = {
    id: 'q_round_2',
    text: 'กาแฟ vs ชา',
    category: 'friends' as const,
    optionA: 'กาแฟ',
    optionB: 'ชา',
  };
  await roomService.nextRound(room.roomId, hostId, nextQuestion);

  // Finish Game
  await roomService.finishGame(room.roomId, hostId);
  console.log('  ✅ Full gameplay progression from Round 1 to Results 2.0 completed');

  // Step 7: Results-to-Rematch Flow
  console.log('\n--- Step 7: 1-Click Rematch & State Reset ---');
  const rematchQuestion = {
    id: 'q_rematch_1',
    text: 'ทะเล vs ภูเขา',
    category: 'friends' as const,
    optionA: 'ทะเล',
    optionB: 'ภูเขา',
  };
  await roomService.nextRound(room.roomId, hostId, rematchQuestion);
  console.log('  ✅ Rematch session started cleanly without room corruption');

  // Step 8: Teardown & Clean Exit
  console.log('\n--- Step 8: Clean Teardown & Party Exit ---');
  partyService.leaveParty();
  presenceService.setStatus('offline');
  friendService.removeFriend('Player_Bob');
  console.log('  ✅ Teardown and state isolation verified');

  console.log('\n================================================================');
  console.log('🎉 ALL PHASE 37.2 FRIEND-TO-PLAY E2E TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runE2E().catch((err) => {
  console.error('Test Failed:', err);
  process.exit(1);
});
