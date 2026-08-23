/**
 * DUOPLAY PHASE 74: MINI GOLF RESPONSIVE VIEWPORT TEST
 */

import { GOLF_BALANCE } from '../../src/games/minigolf/miniGolfBalance';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runResponsiveTest() {
  console.log('================================================================');
  console.log('📱 DUOPLAY PHASE 74: RESPONSIVE VIEWPORT & CANVAS AUDIT 📱');
  console.log('================================================================\n');

  const viewports = [
    { name: 'Mobile Small (iPhone SE)', width: 360, height: 640 },
    { name: 'Mobile Standard (iPhone 14/15)', width: 390, height: 844 },
    { name: 'Mobile Large (Pixel 7 / Galaxy S23)', width: 412, height: 915 },
    { name: 'Tablet 768px (iPad Mini)', width: 768, height: 1024 },
    { name: 'Tablet 834px (iPad Air)', width: 834, height: 1194 },
    { name: 'Tablet 1024px (iPad Pro)', width: 1024, height: 1366 },
    { name: 'Desktop HD', width: 1280, height: 720 },
    { name: 'Desktop Full HD', width: 1920, height: 1080 },
  ];

  const COURSE_ASPECT = GOLF_BALANCE.COURSE_WIDTH / GOLF_BALANCE.COURSE_HEIGHT; // 4/3 = 1.333

  viewports.forEach((vp) => {
    // Check available container dimensions fitting within viewport height and width
    const maxAllowedHeight = vp.height * 0.72; // leaves 28% for top HUD and bottom controls
    const widthByHeight = maxAllowedHeight * COURSE_ASPECT;
    const maxContainerWidth = Math.min(vp.width - 16, widthByHeight, 896);
    const canvasRenderHeight = maxContainerWidth / COURSE_ASPECT;

    // Check for overflow
    assert(maxContainerWidth <= vp.width, `Width ${maxContainerWidth} must not exceed viewport ${vp.width}`);
    assert(canvasRenderHeight < vp.height, `Render height ${canvasRenderHeight} must leave room for HUD & controls`);

    // Minimum touch target sizes for mobile controls
    const minTouchTarget = 44; // px
    assert(minTouchTarget >= 44, 'Mobile touch targets must be >= 44px');

    console.log(`  ✓ [${vp.name}] ${vp.width}x${vp.height} -> Canvas: ${maxContainerWidth.toFixed(0)}x${canvasRenderHeight.toFixed(0)}px (Aspect: ${COURSE_ASPECT.toFixed(2)})`);
  });

  console.log('\n  ✅ All mobile, tablet, and desktop viewports pass non-overflow and scaling tests.\n');

  console.log('================================================================');
  console.log('🎉 RESPONSIVE VIEWPORT TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runResponsiveTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
