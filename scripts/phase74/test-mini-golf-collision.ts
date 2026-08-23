/**
 * DUOPLAY PHASE 74: MINI GOLF COLLISION & BOUNCE TEST
 */

import { GOLF_BALANCE } from '../../src/games/minigolf/miniGolfBalance';
import {
  resolveCircleBoxCollision,
  resolveCircleLineCollision,
} from '../../src/games/minigolf/miniGolfPhysics';
import type { ObstacleBox, WallSegment } from '../../src/games/minigolf/miniGolfTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCollisionTest() {
  console.log('================================================================');
  console.log('💥 DUOPLAY PHASE 74: MINI GOLF COLLISION & BOUNCE TEST 💥');
  console.log('================================================================\n');

  // 1. Horizontal Wall Collision
  console.log('--- 1. Testing Horizontal Wall Collision ---');
  const horizWall: WallSegment = { x1: 0, y1: 200, x2: 400, y2: 200, restitution: 0.8 };
  // Ball moving downward hitting wall at y = 200
  const hitRes = resolveCircleLineCollision(
    { x: 100, y: 195 },
    { x: 2, y: 5 },
    GOLF_BALANCE.BALL_RADIUS,
    horizWall
  );
  assert(hitRes.hit, 'Ball intersecting wall must trigger collision');
  assert(hitRes.newVel.y < 0, 'Vertical velocity must reflect upwards');
  assert(Math.abs(hitRes.newVel.x - 2) < 0.001, 'Horizontal velocity component must be preserved on flat wall');
  console.log('  ✓ Flat horizontal wall reflection: vy (5.0 -> ' + hitRes.newVel.y.toFixed(2) + ')');
  console.log('  ✅ Horizontal wall collision verified.\n');

  // 2. Angled 45-Degree Wall Collision
  console.log('--- 2. Testing Angled 45-Degree Bank Wall Collision ---');
  const angledWall: WallSegment = { x1: 100, y1: 100, x2: 200, y2: 200, restitution: 0.8 };
  const angleHit = resolveCircleLineCollision(
    { x: 145, y: 155 },
    { x: 4, y: 0 },
    GOLF_BALANCE.BALL_RADIUS,
    angledWall
  );
  assert(angleHit.hit, 'Ball intersecting angled wall must trigger collision');
  assert(angleHit.newVel.y !== 0, 'Angled reflection must redirect velocity into Y axis');
  console.log('  ✓ 45-degree angled bounce redirected ball velocity');
  console.log('  ✅ Angled wall bounce verified.\n');

  // 3. Static Obstacle Box Collision
  console.log('--- 3. Testing Box Obstacle Collision ---');
  const box: ObstacleBox = { id: 'test-box', x: 200, y: 200, width: 50, height: 50 };
  const boxHit = resolveCircleBoxCollision(
    { x: 195, y: 225 },
    { x: 4, y: 0 },
    GOLF_BALANCE.BALL_RADIUS,
    box
  );
  assert(boxHit.hit, 'Ball hitting left face of box must collide');
  assert(boxHit.newVel.x < 0, 'Velocity must reflect backwards away from box');
  assert(boxHit.newPos.x <= 200 - GOLF_BALANCE.BALL_RADIUS + 0.1, 'Ball must be resolved outside box boundary');
  console.log('  ✓ Box obstacle left face bounce verified');
  console.log('  ✅ Box obstacle collision verified.\n');

  // 4. Pinball Bumper Bounce
  console.log('--- 4. Testing High-Energy Bumper Bounce ---');
  const bumper: ObstacleBox = { id: 'bumper-1', x: 300, y: 300, width: 40, height: 40, isBumper: true };
  const bumperHit = resolveCircleBoxCollision(
    { x: 295, y: 320 },
    { x: 3, y: 0 },
    GOLF_BALANCE.BALL_RADIUS,
    bumper
  );
  assert(bumperHit.hit, 'Bumper must trigger collision');
  assert(Math.abs(bumperHit.newVel.x) > 3, 'Bumper must amplify outgoing restitution velocity');
  console.log('  ✓ Bumper boosted bounce speed: 3.0 -> ' + Math.abs(bumperHit.newVel.x).toFixed(2));
  console.log('  ✅ High-energy bumper collision verified.\n');

  console.log('================================================================');
  console.log('🎉 MINI GOLF COLLISION & BOUNCE TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runCollisionTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
