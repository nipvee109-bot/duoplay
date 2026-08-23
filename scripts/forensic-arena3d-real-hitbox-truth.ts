/**
 * DUOPLAY 3D MINI ARENA — REAL HITBOX TRUTH AUDIT
 */

import { updateArena3DPlayerPhysics } from '../src/games/arena3d/arena3dPhysics';
import { ARENA3D_BALANCE } from '../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../src/games/arena3d/arena3dMaps';
import { Arena3DPlayer, Arena3DPlayerInput } from '../src/games/arena3d/arena3dTypes';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✅ ${message}`);
}

async function runRealHitboxTruthAudit() {
  console.log('========================================================================');
  console.log('  DUOPLAY 3D MINI ARENA REAL HITBOX TRUTH AUDIT');
  console.log('========================================================================\n');

  let now = 1725000000000;
  const currentMap = ARENA3D_MAPS[0];

  function createPlayer(id: string, name: string, x: number, z: number, rotation: number = 0): Arena3DPlayer {
    return {
      playerId: id,
      name,
      color: '#3b82f6',
      position: { x, y: 0, z },
      velocity: { x: 0, y: 0, z: 0 },
      rotation,
      alive: true,
      isEliminated: false,
      isCharging: false,
      chargeStartedAt: 0,
      chargePower: 0,
      lastPushAt: 0,
      lastDashAt: 0,
      isDashing: false,
      animState: 'idle',
      staggerUntil: 0,
      score: 0,
      falls: 0,
      pushesLand: 0,
    };
  }

  const inputTap: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushTap: true,
    pushHolding: false,
    pushReleased: false,
    dash: false,
  };

  // 1. POINT-BLANK TEST (0.3m)
  console.log('=== 1. POINT-BLANK TEST (0.3m touching) ===');
  const pA_pb = createPlayer('p_devA', 'Alice_A', 0, 0, 0); // facing +Z
  const pB_pb = createPlayer('p_devB', 'Bob_B', 0, 0.3, Math.PI); // at z=0.3
  const resPb = updateArena3DPlayerPhysics(pA_pb, inputTap, [pA_pb, pB_pb], currentMap, 'normal', 0.016, now);
  const hitPb = resPb.events.find((e) => e.type === 'hit');
  assert(Boolean(hitPb), 'Point blank hit (0.3m) PASS: Connects directly');

  // 2. CENTER HIT TEST (1.0m)
  console.log('\n=== 2. CENTER HIT TEST (1.0m directly facing) ===');
  const pA_cnt = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_cnt = createPlayer('p_devB', 'Bob_B', 0, 1.0, Math.PI);
  const resCnt = updateArena3DPlayerPhysics(pA_cnt, inputTap, [pA_cnt, pB_cnt], currentMap, 'normal', 0.016, now);
  const hitCnt = resCnt.events.find((e) => e.type === 'hit');
  assert(Boolean(hitCnt), 'Center hit (1.0m) PASS: Connects directly');

  // 3. SIDE HIT TEST (1.0m across body)
  console.log('\n=== 3. SIDE HIT TEST (1.0m across body) ===');
  const pA_side = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_side = createPlayer('p_devB', 'Bob_B', 0.8, 1.0, 0);
  const resSide = updateArena3DPlayerPhysics(pA_side, inputTap, [pA_side, pB_side], currentMap, 'normal', 0.016, now);
  const hitSide = resSide.events.find((e) => e.type === 'hit');
  assert(Boolean(hitSide), 'Side hit (1.0m across body) PASS: Body sphere intersects cone');

  // 4. BACK HIT TEST (Attacker behind target)
  console.log('\n=== 4. BACK HIT TEST (Attacker facing away from target) ===');
  const pA_back = createPlayer('p_devA', 'Alice_A', 0, 0, Math.PI); // facing -Z
  const pB_back = createPlayer('p_devB', 'Bob_B', 0, 1.0, 0); // at +Z=1.0
  const resBack = updateArena3DPlayerPhysics(pA_back, inputTap, [pA_back, pB_back], currentMap, 'normal', 0.016, now);
  const hitBack = resBack.events.find((e) => e.type === 'hit');
  assert(!hitBack, 'Back hit correctly MISSES (attacker facing away)');

  // 5. RANGE TEST MATRIX (0.5m, 1.0m, 1.5m, 2.0m, 2.5m, 3.0m)
  console.log('\n=== 5. RANGE TEST MATRIX ===');
  const rangeTests = [0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
  for (const d of rangeTests) {
    const pA = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
    const pB = createPlayer('p_devB', 'Bob_B', 0, d, Math.PI);
    const stepRes = updateArena3DPlayerPhysics(pA, inputTap, [pA, pB], currentMap, 'normal', 0.016, now);
    const hit = stepRes.events.find((e) => e.type === 'hit');
    const effective = Math.max(0, d - 0.75);
    const inReach = effective <= ARENA3D_BALANCE.TAP_PUSH_RANGE; // 2.5m
    assert(Boolean(hit) === inReach, `Range ${d.toFixed(1)}m (effective ${effective.toFixed(2)}m): ${hit ? 'HIT' : 'MISS'} (PASS)`);
  }

  // 6. CROSS DEVICE: A -> B and B -> A
  console.log('\n=== 6. CROSS DEVICE MATRIX ===');
  // A -> B
  const pA_cross = createPlayer('p_devA', 'Alice_PC', 0, 0, 0);
  const pB_cross = createPlayer('p_devB', 'Bob_Mobile', 0, 1.5, Math.PI);
  const resAB = updateArena3DPlayerPhysics(pA_cross, inputTap, [pA_cross, pB_cross], currentMap, 'normal', 0.016, now);
  assert(Boolean(resAB.events.find((e) => e.type === 'hit')), 'A -> B: PASS');

  // B -> A
  const resBA = updateArena3DPlayerPhysics(pB_cross, inputTap, [pB_cross, pA_cross], currentMap, 'normal', 0.016, now);
  assert(Boolean(resBA.events.find((e) => e.type === 'hit')), 'B -> A: PASS');

  console.log('\n========================================================================');
  console.log('  DUOPLAY 3D MINI ARENA REAL HITBOX TRUTH AUDIT: 100% PASS');
  console.log('========================================================================\n');
}

runRealHitboxTruthAudit().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
