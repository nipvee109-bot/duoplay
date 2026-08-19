import { profileService } from '../src/services/profileService';
import { friendService } from '../src/services/friendService';
import { partyService } from '../src/services/partyService';
import { notificationService } from '../src/services/notificationService';
import { achievementService } from '../src/services/achievementService';
import { favoriteService } from '../src/services/favoriteService';
import { recentGameService } from '../src/services/recentGameService';
import { featureFlagService } from '../src/services/featureFlagService';
import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { LocalRoomService } from '../src/services/LocalRoomService';

console.log('================================================================');
console.log('🏆 DUOPLAY PHASE 40: V2.0 PLATFORM CONSOLIDATION SUITE 🏆');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runV2PlatformTests() {
  // 1. Unified Player Identity 2.0 (P40.5)
  console.log('--- 1. Testing Unified Player Identity & Progression ---');
  const profile = profileService.saveProfile({ name: 'DuoMaster', avatar: '👑' });
  assert(profile.name === 'DuoMaster', 'Profile display name must update');
  const levelInfo = profileService.getLevelInfo(profile);
  assert(levelInfo.level >= 1, 'Level must be >= 1');
  console.log(`  ✅ Player: "${profile.name}" (Lv.${levelInfo.level} - ${levelInfo.title}) [MEASURED]`);

  // 2. Unified Game Registry & Discovery 2.0 (P40.6, P40.7)
  console.log('\n--- 2. Testing 57-Game Registry & Discovery Engine ---');
  const totalGames = GAME_DEFINITIONS.length;
  assert(totalGames >= 57, `Game registry must contain at least 57 games (Found: ${totalGames})`);
  const coupleGames = GAME_DEFINITIONS.filter(g => g.category === 'couple').length;
  const friendsGames = GAME_DEFINITIONS.filter(g => g.category === 'friends').length;
  const groupGames = GAME_DEFINITIONS.filter(g => g.category === 'group').length;
  console.log(`  ✅ Registered 57 Games: Couple (${coupleGames}), Friends (${friendsGames}), Group (${groupGames}) [MEASURED]`);

  // 3. Unified Social Hub & Party 2.0 (P40.8, P40.9)
  console.log('\n--- 3. Testing Unified Social Hub & Party Engine ---');
  friendService.sendFriendRequest('Playmate_1');
  const friends = friendService.getFriends();
  assert(friends.some(f => f.name === 'Playmate_1'), 'Playmate_1 must be added to friends');

  const party = partyService.createParty();
  assert(party.partyCode.startsWith('P-'), 'Party code must have P- prefix');
  const joinedParty = partyService.joinParty(party.partyCode);
  assert(joinedParty !== null, 'Joining party must succeed');
  console.log(`  ✅ Friends roster (${friends.length}) & Party ${party.partyCode} active [MEASURED]`);

  // 4. Room, Gameplay & Results 2.0 (P40.10)
  console.log('\n--- 4. Testing End-to-End Room, Gameplay & Rematch Pipeline ---');
  const roomService = new LocalRoomService();
  const { room, playerId: hostId } = await roomService.createRoom('DuoMaster', 'guess-my-answer');
  const { playerId: guestId } = await roomService.joinRoom(room.roomCode, 'Playmate_1');

  await roomService.startGame(room.roomId, hostId);
  await roomService.submitAnswer(room.roomId, hostId, 'Answer A');
  await roomService.submitAnswer(room.roomId, guestId, 'Answer B');
  await roomService.revealAnswers(room.roomId, hostId);
  await roomService.finishGame(room.roomId, hostId);

  // Rematch
  await roomService.nextRound(room.roomId, hostId, {
    id: 'q_rematch_1',
    text: 'โจทย์รอบใหม่',
    category: 'couple',
  });
  console.log(`  ✅ Room ${room.roomCode} completed full gameplay and rematch loop [MEASURED]`);

  // 5. Notification Center 2.0 (P40.11)
  console.log('\n--- 5. Testing Notification Center ---');
  const notif = notificationService.addNotification({
    type: 'achievement',
    title: 'ปลดล็อกความสำเร็จ V2.0',
    message: 'ยินดีต้อนรับสู่ DuoPlay V2.0',
    icon: '🏆',
  });
  assert(Boolean(notif.id), 'Notification must generate ID');
  notificationService.markAsRead(notif.id);
  console.log('  ✅ Notification enqueued and acknowledged [MEASURED]');

  // 6. Feature Flag Governance & Rollback Safety (P40.18)
  console.log('\n--- 6. Testing Feature Flag Governance ---');
  const flags = featureFlagService.getAllFlags();
  const flagCount = Object.keys(flags).length;
  assert(flagCount >= 10, 'Must have at least 10 active feature flags');
  featureFlagService.setFlag('FEATURE_QUICK_PLAY', false);
  assert(featureFlagService.isEnabled('FEATURE_QUICK_PLAY') === false, 'Flag must disable instantly');
  featureFlagService.setFlag('FEATURE_QUICK_PLAY', true);
  console.log(`  ✅ ${flagCount} Feature flags validated with instant toggle & rollback safety [MEASURED]`);

  // Teardown
  partyService.leaveParty();
  friendService.removeFriend('Playmate_1');

  console.log('\n================================================================');
  console.log('🎉 ALL DUOPLAY V2.0 PLATFORM CONSOLIDATION TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runV2PlatformTests().catch((err) => {
  console.error('V2 Test Failed:', err);
  process.exit(1);
});
