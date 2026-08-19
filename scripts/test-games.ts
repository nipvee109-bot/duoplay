import { GAME_DEFINITIONS } from '../src/games/gameDefinitions';
import { getExtendedMetadata } from '../src/services/recommendationService';
import { getQuestionsForGame } from '../src/games/content/gameData';

console.log('🧪 DUOPLAY AUTOMATED GAME QA SYSTEM');
console.log('====================================');

let passed = 0;
let failed = 0;
const errors: string[] = [];
const seenIds = new Set<string>();

GAME_DEFINITIONS.forEach((game, index) => {
  const issues: string[] = [];

  // 1. ID check
  if (!game.id) issues.push('Missing game ID');
  if (seenIds.has(game.id)) issues.push(`Duplicate game ID: ${game.id}`);
  seenIds.add(game.id);

  // 2. Name & Description
  if (!game.name || game.name.trim().length === 0) issues.push('Missing game name');
  if (!game.desc || game.desc.trim().length === 0) issues.push('Missing game description');

  // 3. Player bounds
  if (game.minPlayers > game.maxPlayers) {
    issues.push(`minPlayers (${game.minPlayers}) > maxPlayers (${game.maxPlayers})`);
  }
  if (game.minPlayers < 1) issues.push('minPlayers must be >= 1');

  // 4. Category
  if (!['couple', 'friends', 'group'].includes(game.category)) {
    issues.push(`Invalid category: ${game.category}`);
  }

  // 5. Metadata tags & duration
  const meta = getExtendedMetadata(game.id);
  if (!meta.duration || meta.duration.min > meta.duration.max) {
    issues.push('Invalid duration metadata');
  }
  if (!meta.tags || meta.tags.length === 0) {
    issues.push('Missing metadata tags');
  }

  // 6. Questions check
  const questions = getQuestionsForGame(game.id, 5);
  if (!questions || questions.length === 0) {
    // Special games like werewolf/draw-and-guess have custom engines
    const specialEngines = ['werewolf', 'draw-and-guess', 'reaction-duel', 'word-chain', 'rock-paper-scissors-duel'];
    if (!specialEngines.includes(game.id)) {
      issues.push('Questions bank returned 0 questions');
    }
  }

  if (issues.length === 0) {
    passed++;
    console.log(`✓ [${index + 1}/${GAME_DEFINITIONS.length}] ${game.name} (${game.id}) — PASS`);
  } else {
    failed++;
    console.error(`✗ [${index + 1}/${GAME_DEFINITIONS.length}] ${game.name} (${game.id}) — FAIL: ${issues.join(', ')}`);
    errors.push(`${game.name} (${game.id}): ${issues.join(', ')}`);
  }
});

console.log('====================================');
console.log(`Games Tested: ${GAME_DEFINITIONS.length}`);
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);

if (failed > 0) {
  console.error('❌ QA FAILURES FOUND:');
  errors.forEach((e) => console.error(` - ${e}`));
  process.exit(1);
} else {
  console.log('🎉 ALL 51 GAMES PASSED AUTOMATED QA VALIDATION!');
  process.exit(0);
}
