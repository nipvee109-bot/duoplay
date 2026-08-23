/**
 * DUOPLAY PHASE 74: MINI GOLF 9-HOLE COURSE VALIDATION TEST
 */

import { GOLF_HOLES, getGolfHole } from '../../src/games/minigolf/miniGolfCourses';
import { getMovingObstaclePosition } from '../../src/games/minigolf/miniGolfPhysics';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runHolesTest() {
  console.log('================================================================');
  console.log('⛳ DUOPLAY PHASE 74: 9-HOLE COURSE DESIGN VALIDATION ⛳');
  console.log('================================================================\n');

  assert(GOLF_HOLES.length === 9, 'Must have exactly 9 course holes');

  // Verify each hole's unique mechanics and valid play space
  GOLF_HOLES.forEach((hole) => {
    console.log(`--- Auditing ${hole.name} (Par ${hole.par}) ---`);

    // 1. Valid coordinates
    assert(hole.teePosition.x >= 50 && hole.teePosition.x <= 750, `Hole ${hole.number} Tee X inside boundary`);
    assert(hole.teePosition.y >= 60 && hole.teePosition.y <= 540, `Hole ${hole.number} Tee Y inside boundary`);
    assert(hole.cupPosition.x >= 50 && hole.cupPosition.x <= 750, `Hole ${hole.number} Cup X inside boundary`);
    assert(hole.cupPosition.y >= 60 && hole.cupPosition.y <= 540, `Hole ${hole.number} Cup Y inside boundary`);

    // 2. Minimum distance between tee and cup
    const dx = hole.cupPosition.x - hole.teePosition.x;
    const dy = hole.cupPosition.y - hole.teePosition.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    assert(dist >= 200, `Hole ${hole.number} Tee-to-Cup distance must be >= 200px (was ${dist.toFixed(1)}px)`);

    // 3. Walls
    assert(hole.walls.length >= 4, `Hole ${hole.number} must have closed perimeter walls (has ${hole.walls.length})`);

    // 4. Strategic description & hints
    assert(Boolean(hole.description && hole.description.length > 5), `Hole ${hole.number} must have descriptive text`);
    assert(Boolean(hole.strategicHint && hole.strategicHint.length > 5), `Hole ${hole.number} must have strategic hint`);

    console.log(`  ✓ Tee: (${hole.teePosition.x}, ${hole.teePosition.y}) -> Cup: (${hole.cupPosition.x}, ${hole.cupPosition.y}) [Dist: ${dist.toFixed(0)}px]`);
  });

  // Verify Specific Holes Requirements:
  console.log('\n--- Specific Hole Mechanics Verification ---');

  // Hole 4: Moving Gate
  const h4 = getGolfHole(4);
  assert(h4.movingObstacles.length > 0, 'Hole 4 must contain moving gate obstacle');
  const gatePos0 = getMovingObstaclePosition(h4.movingObstacles[0], 0);
  const gatePosMid = getMovingObstaclePosition(h4.movingObstacles[0], h4.movingObstacles[0].periodMs / 2);
  assert(gatePos0.y !== gatePosMid.y || gatePos0.x !== gatePosMid.x, 'Moving obstacle must change position over time');
  console.log('  ✓ Hole 4 Moving Gate dynamic oscillation verified');

  // Hole 5: Boost Strip
  const h5 = getGolfHole(5);
  assert(h5.boostStrips.length > 0, 'Hole 5 must contain boost strip');
  assert(h5.hazards.some((h) => h.type === 'sand'), 'Hole 5 must contain sand hazard behind hole');
  console.log('  ✓ Hole 5 Boost Strip and Sand Bunker verified');

  // Hole 6: Narrow Bridge
  const h6 = getGolfHole(6);
  assert(h6.hazards.filter((h) => h.type === 'water').length >= 2, 'Hole 6 must contain water on both sides of bridge');
  console.log('  ✓ Hole 6 Water Bridge Hazard verified');

  // Hole 8: Spiral
  const h8 = getGolfHole(8);
  assert(h8.walls.length >= 8, 'Hole 8 must have inner spiral walls');
  console.log('  ✓ Hole 8 Spiral Corridor verified');

  // Hole 9: Final Challenge
  const h9 = getGolfHole(9);
  assert(h9.movingObstacles.length > 0, 'Hole 9 must have moving gate');
  assert(h9.boostStrips.length > 0, 'Hole 9 must have boost strips');
  assert(h9.hazards.some((h) => h.type === 'water'), 'Hole 9 must have water hazards');
  console.log('  ✓ Hole 9 Final Challenge multi-mechanics verified');

  console.log('\n================================================================');
  console.log('🎉 ALL 9 MINI GOLF HOLES VALIDATED! 🎉');
  console.log('================================================================\n');
}

runHolesTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
