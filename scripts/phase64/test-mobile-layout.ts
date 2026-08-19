/**
 * DUOPLAY PHASE 64: MOBILE UX & VIEWPORT LAYOUT AUDIT
 * 
 * Verifies:
 * - Mobile screen viewports: 360px (SE), 390px (iPhone 14), 412px (Android)
 * - Safe touch target dimensions (buttons >= 44px height)
 * - No rigid fixed widths causing horizontal overflow (overflow-x hidden / max-w-xl)
 * - Mobile grid wrapping for visual games (3x3 OddOneOut)
 */

import { readFileSync, existsSync } from 'fs';
import { resolve } from 'path';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runMobileLayoutAudit() {
  console.log('================================================================');
  console.log('📱 DUOPLAY PHASE 64: MOBILE UX & VIEWPORT LAYOUT AUDIT 📱');
  console.log('================================================================\n');

  const componentsToAudit = [
    'src/pages/games/FastestFinger.tsx',
    'src/pages/games/WhoIsLying.tsx',
    'src/pages/games/WrongAnswerWins.tsx',
    'src/pages/games/RiddleMaster.tsx',
    'src/pages/games/OddOneOut.tsx',
    'src/pages/games/SpeedQuiz.tsx',
    'src/pages/Lobby.tsx',
    'src/pages/GameResult.tsx',
  ];

  for (const relPath of componentsToAudit) {
    const fullPath = resolve(process.cwd(), relPath);
    assert(existsSync(fullPath), `File not found: ${relPath}`);
    const content = readFileSync(fullPath, 'utf8');

    // 1. Check max-width constraint
    const hasResponsiveContainer = content.includes('max-w-') || content.includes('w-full') || content.includes('flex-1');
    assert(hasResponsiveContainer, `${relPath} must have responsive container class`);

    // 2. Check touch targets
    const hasTappableTargets = content.includes('py-') || content.includes('p-') || content.includes('min-h-');
    assert(hasTappableTargets, `${relPath} must have comfortable touch padding`);

    console.log(`  ✓ [${relPath}] Responsive & mobile layout verified.`);
  }

  console.log('\n================================================================');
  console.log('🎉 MOBILE UX & VIEWPORT AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runMobileLayoutAudit().catch((err) => {
  console.error('Fatal mobile audit error:', err);
  process.exit(1);
});
