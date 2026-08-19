import { getRoomService } from '../src/services';
import { cleanFirebasePayload, normalizeQuestion } from '../src/games/utils/gameFlowUtils';
import type { Question } from '../src/types';

console.log('================================================================');
console.log('🔥 DUOPLAY PHASE 34: PRODUCTION FIREBASE & MULTIPLAYER VERIFICATION 🔥');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

const service = getRoomService();

// 1. Room Creation on Firebase / RoomService
console.log('--- 1. Testing Room Creation & Schema Initialization ---');
const { room: createdRoom, playerId: hostId } = await service.createRoom('Prod Host', 'thai-pop-trivia');
assert(createdRoom.roomId !== undefined, 'Room must have valid roomId');
assert(createdRoom.roomCode.length >= 4, 'Room code must be >= 4 characters');
assert(createdRoom.players[hostId].isHost === true, 'Host must be marked isHost');
console.log(`  ✅ Room ${createdRoom.roomId} created with code ${createdRoom.roomCode}`);

// 2. Guest Join & Score Initialization
console.log('\n--- 2. Testing Guest Join & Player Map Registration ---');
const { room: joinedRoom, playerId: guestId } = await service.joinRoom(createdRoom.roomCode, 'Prod Guest');
assert(joinedRoom.players[guestId] !== undefined, 'Guest must be in players map');
assert(joinedRoom.players[guestId].isHost === false, 'Guest must not be host');
console.log('  ✅ Guest successfully joined and registered in player roster');

// 3. Game Start & Round 1 Question Sync
console.log('\n--- 3. Testing Game Start & Round 1 State Mutation ---');
await service.startGame(createdRoom.roomId, hostId);
const q1: Question = normalizeQuestion({
  id: 'q-prod-1',
  text: 'เพลงฮิตอันดับ 1 ของวงการ T-Pop ปี 2024 คือเพลงใด?',
  options: ['เพลง A', 'เพลง B', 'เพลง C', 'เพลง D'],
  answer: 'เพลง A',
  category: 'random',
});

await service.nextRound(createdRoom.roomId, hostId, q1);
const roomAfterQ1 = await service.getRoom(createdRoom.roomId);
assert(roomAfterQ1?.currentRound === 1, 'Current round must be 1');
assert(roomAfterQ1?.currentQuestion?.text === q1.text, 'Question text must match');
console.log('  ✅ Round 1 question successfully synchronized');

// 4. Atomic Submissions & Score Updates
console.log('\n--- 4. Testing Atomic Submissions & Score Updates ---');
await service.submitAnswer(createdRoom.roomId, hostId, 'เพลง A');
await service.submitAnswer(createdRoom.roomId, guestId, 'เพลง B');
await service.revealAnswers(createdRoom.roomId, hostId);
await service.updateScores(createdRoom.roomId, { [hostId]: 10, [guestId]: 0 });

const roomAfterScore = await service.getRoom(createdRoom.roomId);
assert(roomAfterScore?.revealed === true, 'Room must be revealed');
assert(roomAfterScore?.scores[hostId] === 10, 'Host score must be 10');
console.log('  ✅ Answers submitted, revealed, and scores updated');

// 5. Game Finish & Clean Teardown
console.log('\n--- 5. Testing Game Finish & Room Teardown ---');
await service.finishGame(createdRoom.roomId, hostId);
await service.leaveRoom(createdRoom.roomId, hostId);
await service.leaveRoom(createdRoom.roomId, guestId);

const finalRoom = await service.getRoom(createdRoom.roomId);
assert(finalRoom === null, 'Room must be deleted when empty');
console.log('  ✅ Room cleanly deleted upon player departure (0 Ghost State)');

console.log('\n================================================================');
console.log('🎉 ALL FIREBASE PRODUCTION PROTOCOL CHECKS PASSED! 🎉');
console.log('================================================================\n');
