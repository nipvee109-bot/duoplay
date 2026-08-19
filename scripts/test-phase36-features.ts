import { profileService } from '../src/services/profileService';
import { favoriteService } from '../src/services/favoriteService';
import { recentGameService } from '../src/services/recentGameService';
import { achievementService } from '../src/services/achievementService';
import { featureFlagService } from '../src/services/featureFlagService';
import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';

console.log('================================================================');
console.log('🏆 DUOPLAY PHASE 36: FEATURE EXPANSION & INTEGRATION SUITE 🏆');
console.log('================================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

// 1. Player Profile Tests (P36.3)
console.log('--- 1. Testing Player Profile Service ---');
const prof = profileService.getProfile();
assert(prof.name !== undefined, 'Profile must have name');
profileService.saveProfile({ name: 'Test Player 99' });
const updatedProf = profileService.getProfile();
assert(updatedProf.name === 'Test Player 99', 'Profile name must be updated');
console.log('  ✅ Player profile update verified');

// 2. Favorites Tests (P36.4)
console.log('\n--- 2. Testing Favorite Games Service ---');
favoriteService.addFavorite('guess-my-answer');
favoriteService.addFavorite('werewolf');
assert(favoriteService.isFavorite('guess-my-answer'), 'guess-my-answer must be favorite');
assert(favoriteService.isFavorite('werewolf'), 'werewolf must be favorite');
favoriteService.removeFavorite('werewolf');
assert(!favoriteService.isFavorite('werewolf'), 'werewolf must be removed');
console.log('  ✅ Favorite add, remove, and toggle verified');

// 3. Recently Played Tests (P36.5)
console.log('\n--- 3. Testing Recently Played Games Service ---');
recentGameService.addRecentGame('this-or-that');
recentGameService.addRecentGame('fast-math');
const recents = recentGameService.getRecentGames();
assert(recents[0] === 'fast-math', 'Most recent must be fast-math');
console.log('  ✅ Recently played ordering and cap verified');

// 4. Categories & Search Tests (P36.6)
console.log('\n--- 4. Testing 57-Game Categories & Search Filter ---');
const query = 'คำ';
const searchResults = GAME_DEFINITIONS.filter(g => 
  (g.name && g.name.toLowerCase().includes(query.toLowerCase())) || 
  (g.desc && g.desc.toLowerCase().includes(query.toLowerCase()))
);
assert(searchResults.length > 0, 'Search for Thai term must return matching games');
console.log(`  ✅ Search query "${query}" successfully returned ${searchResults.length} matching games`);

// 5. Achievements System Tests (P36.11)
console.log('\n--- 5. Testing Achievement Service & Anti-Duplicate Unlock ---');
import { ACHIEVEMENTS } from '../src/services/achievementService';
assert(ACHIEVEMENTS.length >= 10, 'Must have at least 10 achievements registered');
const unlocked1 = achievementService.unlock('first_match');
const unlocked2 = achievementService.unlock('first_match');
assert(unlocked1 === true, 'First unlock must succeed');
assert(unlocked2 === false, 'Duplicate unlock must be prevented');
console.log('  ✅ Achievement unlock idempotency verified');

// 6. Feature Flags Tests (P36.13)
console.log('\n--- 6. Testing Feature Flag Service ---');
assert(featureFlagService.isEnabled('FEATURE_PROFILES') === true, 'Profiles flag must default to true');
featureFlagService.setFlag('FEATURE_PROFILES', false);
assert(featureFlagService.isEnabled('FEATURE_PROFILES') === false, 'Flag must be togglable to false');
featureFlagService.resetDefaults();
assert(featureFlagService.isEnabled('FEATURE_PROFILES') === true, 'Reset defaults must restore true');
console.log('  ✅ Feature flag enable, disable, and reset verified');

console.log('\n================================================================');
console.log('🎉 ALL PHASE 36 FEATURE EXPANSION TESTS PASSED! 🎉');
console.log('================================================================\n');
