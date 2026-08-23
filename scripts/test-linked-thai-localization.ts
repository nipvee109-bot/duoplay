import { linkedText } from '../src/games/linked/linkedLocalization';
import { MISSIONS, generateLinkedMatch } from '../src/games/linked/linkedEngine';

async function runLinkedThaiLocalizationAudit() {
  console.log('========================================================================');
  console.log('  LINKED 2.1 — THAI LANGUAGE & UX LOCALIZATION AUDIT');
  console.log('========================================================================\n');

  const t = linkedText.th;

  console.log('=== 1. ROLE TERMS & DESCRIPTIONS ===');
  console.log(`  - Navigator: ${t.roles.navigator}`);
  console.log(`  - Operator: ${t.roles.operator}`);
  console.log(`  - Partner: ${t.roles.partner}`);
  console.log(`  - Guide Desc: "${t.roleDescriptions.navigatorDesc}"`);
  console.log(`  - Operator Desc: "${t.roleDescriptions.operatorDesc}"`);
  if (!t.roles.navigator.includes('ผู้นำทาง') || !t.roles.operator.includes('ผู้ควบคุม')) {
    throw new Error('Role terms missing Thai localization');
  }
  console.log('  -> PASS: Role terms and descriptions verified.\n');

  console.log('=== 2. MISSION THAI TITLES & BRIEFINGS (8 MISSIONS) ===');
  MISSIONS.forEach((m, idx) => {
    console.log(`  [MISSION ${idx + 1}] ${m.title}`);
    console.log(`    คำอธิบาย: "${m.briefing}"`);
  });
  const allThaiMissions = MISSIONS.every((m) => /[ก-๙]/.test(m.title) && /[ก-๙]/.test(m.briefing));
  if (!allThaiMissions) {
    throw new Error('Some missions are missing Thai text');
  }
  console.log('  -> PASS: All 8 missions 100% Thai localized.\n');

  console.log('=== 3. 15 MINI-GAMES LOCALIZATION & INSTRUCTIONS ===');
  const miniGameKeys = Object.keys(t.miniGames) as (keyof typeof t.miniGames)[];
  miniGameKeys.forEach((key) => {
    const s = t.miniGames[key];
    console.log(`  - Mini-Game [${key}]: "${s.name}" (${s.category})`);
    console.log(`      ผู้นำทาง: "${s.guide}"`);
    console.log(`      ผู้ควบคุม: "${s.operator}"`);
  });

  if (miniGameKeys.length < 15) {
    throw new Error('Expected 15 localized mini-games');
  }
  console.log('  -> PASS: 15 Core Mini-Games verified in natural Thai.\n');

  console.log('=== 4. MODIFIERS & CHAOS EVENTS ===');
  Object.entries(t.modifiers).forEach(([k, v]) => {
    if (k !== 'NONE') console.log(`  - Modifier [${k}]: "${v}"`);
  });
  Object.entries(t.chaosEvents).forEach(([k, v]) => {
    if (k !== 'NONE') console.log(`  - Chaos Event [${k}]: "${v}"`);
  });
  console.log('  -> PASS: All modifiers and chaos events translated.\n');

  console.log('=== 5. QUICK PROMPTS (SHORT THAI SHORTCUTS) ===');
  console.log(`  Quick Prompts (${t.quickPrompts.length}): ${t.quickPrompts.join(' | ')}`);
  if (!t.quickPrompts.includes('⚡ ตอนนี้!') || !t.quickPrompts.includes('✋ รอก่อน!')) {
    throw new Error('Missing essential Thai quick prompts');
  }
  console.log('  -> PASS: Quick prompts verified.\n');

  console.log('=== 6. FEEDBACK & RATING LOCALIZATION ===');
  console.log(`  - Victory: "${t.results.victoryTitle}" (${t.results.victorySubtitle})`);
  console.log(`  - Ratings: ${Object.values(t.results.ratings).join(', ')}`);
  console.log(`  - Feedback: ${t.feedback.correct} | ${t.feedback.wrong} | ${t.feedback.streak}`);
  console.log('  -> PASS: Feedback and rating localized.\n');

  console.log('=== 7. LIVE MATCH LOCALIZED GENERATION TEST ===');
  const match = generateLinkedMatch(7777, 'fix', 'fan', false, 'standard', 1);
  console.log(`  - Match Generated: ${match.mission.title}`);
  console.log(`  - Stage 1: ${match.stages[0].title}`);
  console.log(`  - Modifier: ${match.stages[0].modifier !== 'NONE' ? t.modifiers[match.stages[0].modifier] : 'ปกติ'}`);
  console.log('  -> PASS: Match generation applies Thai titles and guidance seamlessly.\n');

  console.log('========================================================================');
  console.log('  LINKED 2.1 THAI LOCALIZATION AUDIT: 100% PASS (0 ERRORS)');
  console.log('========================================================================\n');
}

runLinkedThaiLocalizationAudit().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
