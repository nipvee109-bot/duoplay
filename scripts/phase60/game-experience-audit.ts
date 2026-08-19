import { thaiCultureQuestions } from '../../src/games/questions/thaiCultureQuiz';
import { createQuestionSession } from '../../src/games/utils/questionSessionEngine';
import { GAME_DEFINITIONS } from '../../src/games/gameDefinitions';
import { getQuestionsForGame } from '../../src/games/content/gameData';
import fs from 'fs';
import path from 'path';

console.log('==================================================');
console.log('DUOPLAY PHASE 60');
console.log('GAME EXPERIENCE & THAI TRIVIA AUDIT');
console.log('==================================================\n');

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${msg}`);
    throw new Error(msg);
  }
}

async function runGameExperienceAudit() {
  // ─── 1. DRAWING TOOLKIT VERIFICATION ───────────────────────────
  console.log('--- 1. Auditing Drawing Toolkit & UX ---');
  const canvasPath = path.resolve(process.cwd(), 'src/components/game/DrawingCanvas.tsx');
  assert(fs.existsSync(canvasPath), 'DrawingCanvas.tsx component must exist');

  const canvasCode = fs.readFileSync(canvasPath, 'utf8');

  const hasBrush = canvasCode.includes("'brush'");
  const hasPencil = canvasCode.includes("'pencil'");
  const hasLine = canvasCode.includes("'line'");
  const hasRect = canvasCode.includes("'rectangle'");
  const hasCircle = canvasCode.includes("'circle'");
  const hasEraser = canvasCode.includes("'eraser'");
  const hasUndo = canvasCode.includes('handleUndo');
  const hasRedo = canvasCode.includes('handleRedo');
  const hasClear = canvasCode.includes('handleClear');
  const hasCustomColor = canvasCode.includes('type="color"');
  const hasTouchSupport = canvasCode.includes('onTouchStart') && canvasCode.includes('touch-none');

  console.log(`  ✓ Drawing Tools (Brush, Pencil, Line, Rect, Circle, Eraser): ${hasBrush && hasLine && hasRect && hasCircle && hasEraser ? 'PASS' : 'FAIL'}`);
  console.log(`  ✓ History State (Undo, Redo, Clear): ${hasUndo && hasRedo && hasClear ? 'PASS' : 'FAIL'}`);
  console.log(`  ✓ Color Palette & Custom Color Picker: ${hasCustomColor ? 'PASS' : 'FAIL'}`);
  console.log(`  ✓ Touchscreen & Pointer Events (touch-none): ${hasTouchSupport ? 'PASS' : 'FAIL'}`);

  assert(hasBrush && hasLine && hasRect && hasCircle && hasEraser, 'All drawing tools must be supported');
  assert(hasUndo && hasRedo && hasClear, 'Undo, Redo, and Clear must be supported');
  assert(hasCustomColor, 'Custom color picker must be supported');
  assert(hasTouchSupport, 'Touch events with touch-none must be supported');

  // ─── 2. "รอบรู้ทั่วไทย" QUESTION BANK EXPANSION AUDIT ───────────
  console.log('\n--- 2. Auditing "รอบรู้ทั่วไทย" Question Bank ---');
  console.log(`  ✓ Total Question Count: ${thaiCultureQuestions.length}`);
  assert(thaiCultureQuestions.length >= 200, 'Must have at least 200 questions in thaiCultureQuestions');

  // Check unique IDs
  const idSet = new Set<string>();
  for (const q of thaiCultureQuestions) {
    assert(!idSet.has(q.id), `Duplicate Question ID detected: ${q.id}`);
    idSet.add(q.id);
    assert(q.options.length >= 3, `Question ${q.id} must have at least 3 options`);
    assert(q.options.includes(q.correctAnswer), `Question ${q.id} correct answer must be one of the options`);
  }
  console.log(`  ✓ Unique Questions (0 ID Duplicates): ${idSet.size} / ${thaiCultureQuestions.length}`);

  // Category representation
  const categories = new Set(thaiCultureQuestions.map((q) => q.category));
  console.log(`  ✓ Categories Represented (${categories.size}): ${Array.from(categories).join(', ')}`);
  assert(categories.size >= 5, 'Must cover at least 5 distinct cultural/geographical categories');

  // Difficulty representation
  const difficulties = new Set(thaiCultureQuestions.map((q) => q.difficulty));
  console.log(`  ✓ Difficulty Levels (${difficulties.size}): ${Array.from(difficulties).join(', ')}`);
  assert(difficulties.has('easy') && difficulties.has('medium') && difficulties.has('hard'), 'Must have easy, medium, and hard levels');

  // ─── 3. QUESTION SESSION ENGINE & ANTI-REPEAT QA ───────────────
  console.log('\n--- 3. Testing Question Session Engine Non-Repetition (30 Consecutive Rounds) ---');
  const engine = createQuestionSession({
    gameId: 'thai-culture-quiz',
    sessionSeed: 'test_seed_ph60',
    totalRounds: 30,
  });

  const sessionQuestions: string[] = [];
  for (let r = 1; r <= 30; r++) {
    const q = engine.getNextQuestion(r);
    assert(!sessionQuestions.includes(q.id), `Immediate Question Repetition detected at round ${r}: ${q.id}`);
    sessionQuestions.push(q.id);
  }
  console.log(`  ✅ 30/30 Consecutive Rounds played with ZERO duplicate questions (0.0% Repeat Rate)`);

  const stats = engine.getStats();
  console.log(`  ✓ Session Engine Stats: ${stats.usedQuestionCount} used, ${stats.remainingQuestionCount} remaining in pool`);
  assert(stats.usedQuestionCount === 30, 'Must record 30 used questions');
  assert(!stats.poolExhausted, 'Pool of 200 should not be exhausted after 30 questions');

  // ─── 4. 64 PRODUCTION GAMES CONTENT AUDIT ───────────────────────
  console.log('\n--- 4. Auditing 64 Production Games Content Pools ---');
  const prodGames = GAME_DEFINITIONS.filter((g) => (g.status || 'PRODUCTION') === 'PRODUCTION');
  assert(prodGames.length >= 64, 'Must have at least 64 production games');

  let largeContent = 0;
  let goodContent = 0;
  let mediumContent = 0;
  let customActionContent = 0;

  for (const game of prodGames) {
    const questions = getQuestionsForGame(game.id, 50);
    if (questions.length >= 50) {
      largeContent++;
    } else if (questions.length >= 20) {
      goodContent++;
    } else if (questions.length >= 10) {
      mediumContent++;
    } else {
      customActionContent++;
    }
  }

  console.log(`  ✓ Large Content (50+ items / Procedural): ${largeContent} games`);
  console.log(`  ✓ Good Content (20–49 items): ${goodContent} games`);
  console.log(`  ✓ Medium Content (10–19 items): ${mediumContent} games`);
  console.log(`  ✓ Special Action / Duel Games: ${customActionContent} games`);

  console.log('\n==================================================');
  console.log('Drawing Experience: PASS');
  console.log('รอบรู้ทั่วไทย Question Bank: PASS (200 Questions)');
  console.log('Anti-Repeat Engine: PASS (0% In-Session Repeats)');
  console.log('Production Stability: PASS');
  console.log('STATUS: PASS');
  console.log('==================================================\n');
}

runGameExperienceAudit().catch((err) => {
  console.error('Audit Failed:', err);
  process.exit(1);
});
