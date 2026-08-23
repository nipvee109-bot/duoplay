/**
 * DUOPLAY 3D MINI ARENA — PUNCH PASS-THROUGH & HITBOX CONE FORENSIC AUDIT
 */

import { updateArena3DPlayerPhysics } from '../src/games/arena3d/arena3dPhysics';
import { ARENA3D_BALANCE } from '../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../src/games/arena3d/arena3dMaps';
import { Arena3DPlayer, Arena3DPlayerInput } from '../src/games/arena3d/arena3dTypes';
import { Arena3DSyncPacket, Arena3DHitEvent } from '../src/pages/games/MiniArena3D';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✅ ${message}`);
}

async function runPunchPassThroughForensic() {
  console.log('========================================================================');
  console.log('  DUOPLAY 3D MINI ARENA PUNCH PASS-THROUGH & HITBOX CONE AUDIT');
  console.log('========================================================================\n');

  let now = 1724700000000;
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

  // 1. ATTACK ORIGIN & DIRECTION VERIFICATION
  console.log('=== 1. ATTACK ORIGIN & DIRECTION VERIFICATION ===');
  const attackerA = createPlayer('p_devA', 'Alice_A', 0, 0, 0); // facing +Z (rotation 0)
  const targetB = createPlayer('p_devB', 'Bob_B', 0, 1.5, Math.PI); // at 0, 1.5 facing -Z

  const inputTap: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushTap: true,
    pushHolding: false,
    pushReleased: false,
    dash: false,
  };

  const res1 = updateArena3DPlayerPhysics(attackerA, inputTap, [attackerA, targetB], currentMap, 'normal', 0.016, now);
  const hitEvent1 = res1.events.find((e) => e.type === 'hit');
  assert(Boolean(hitEvent1), 'Attacker A facing +Z hits Target B at +Z = 1.5m');
  assert(res1.player.pushesLand === 1, 'Attacker A pushesLand incremented to 1');

  // 2. FRONT VS BACK (FACING AWAY)
  console.log('\n=== 2. FRONT VS BACK (FACING AWAY) TEST ===');
  const attackerAway = createPlayer('p_devA', 'Alice_A', 0, 0, Math.PI); // facing -Z (away from B)
  const resAway = updateArena3DPlayerPhysics(attackerAway, inputTap, [attackerAway, targetB], currentMap, 'normal', 0.016, now);
  const hitAway = resAway.events.find((e) => e.type === 'hit');
  assert(!hitAway, 'Attacker A facing -Z (away from B) MISSES Target B at +Z = 1.5m');

  // 3. CLOSE RANGE / CONTACT OVERLAP (WALK INTO B)
  console.log('\n=== 3. CLOSE RANGE / CONTACT OVERLAP TEST ===');
  const distances = [0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.5, 2.0, 2.5, 3.0];
  console.log('--- Testing Distance Matrix ---');

  for (const d of distances) {
    const pA = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
    const pB = createPlayer('p_devB', 'Bob_B', 0, d, Math.PI);
    const stepRes = updateArena3DPlayerPhysics(pA, inputTap, [pA, pB], currentMap, 'normal', 0.016, now);
    const hit = stepRes.events.find((e) => e.type === 'hit');

    const expected = d <= 2.5 + 0.75; // Effective range = TAP_PUSH_RANGE + PLAYER_RADIUS
    if (expected) {
      assert(Boolean(hit), `Distance ${d.toFixed(1)}m: Punch connects within reach (${d.toFixed(1)}m <= 3.25m)`);
    } else {
      assert(!hit, `Distance ${d.toFixed(1)}m: Punch correctly misses beyond reach`);
    }
  }

  // 4. ANGULAR WIDTH & SPHERE COLLISION (PUNCH SLIGHTLY OFF-CENTER)
  console.log('\n=== 4. ANGULAR WIDTH & SPHERE-CONE INTERSECTION ===');
  // Target B at x = 0.8, z = 1.2 (angle = 33.7 deg, within 50 deg cone)
  const pA_ang1 = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_ang1 = createPlayer('p_devB', 'Bob_B', 0.8, 1.2, 0);
  const resAng1 = updateArena3DPlayerPhysics(pA_ang1, inputTap, [pA_ang1, pB_ang1], currentMap, 'normal', 0.016, now);
  assert(Boolean(resAng1.events.find((e) => e.type === 'hit')), 'Target B at 33.7 deg connects inside 50 deg half-cone');

  // Target B at x = 1.2, z = 1.0 (angle = 50.2 deg, center just outside 50 deg but radius 0.75m intersects cone)
  const pA_ang2 = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_ang2 = createPlayer('p_devB', 'Bob_B', 1.2, 1.0, 0);
  const resAng2 = updateArena3DPlayerPhysics(pA_ang2, inputTap, [pA_ang2, pB_ang2], currentMap, 'normal', 0.016, now);
  assert(Boolean(resAng2.events.find((e) => e.type === 'hit')), 'Target B at 50.2 deg with radius 0.75m connects via sphere-cone intersection');

  // Target B at x = 2.5, z = 0 (angle = 90 deg, completely outside forward cone)
  const pA_side = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_side = createPlayer('p_devB', 'Bob_B', 2.5, 0, 0);
  const resSide = updateArena3DPlayerPhysics(pA_side, inputTap, [pA_side, pB_side], currentMap, 'normal', 0.016, now);
  assert(!resSide.events.find((e) => e.type === 'hit'), 'Target B at 90 deg correctly misses');

  // 5. MOVING TARGET TESTS
  console.log('\n=== 5. MOVING TARGET TESTS ===');
  // 5a. B moving towards A
  const pA_mov1 = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_mov1 = createPlayer('p_devB', 'Bob_B', 0, 2.0, Math.PI);
  pB_mov1.velocity.z = -3.0; // rushing towards A
  const resMov1 = updateArena3DPlayerPhysics(pA_mov1, inputTap, [pA_mov1, pB_mov1], currentMap, 'normal', 0.016, now);
  assert(Boolean(resMov1.events.find((e) => e.type === 'hit')), 'Moving target rushing towards A is hit');

  // 5b. B retreating from A
  const pA_mov2 = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_mov2 = createPlayer('p_devB', 'Bob_B', 0, 1.5, 0);
  pB_mov2.velocity.z = 4.0; // moving away from A
  const resMov2 = updateArena3DPlayerPhysics(pA_mov2, inputTap, [pA_mov2, pB_mov2], currentMap, 'normal', 0.016, now);
  assert(Boolean(resMov2.events.find((e) => e.type === 'hit')), 'Moving target retreating from A is hit within 1.5m');

  // 5c. B running across front of A
  const pA_mov3 = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  const pB_mov3 = createPlayer('p_devB', 'Bob_B', 0, 1.2, 0);
  pB_mov3.velocity.x = 5.0; // crossing from left to right
  const resMov3 = updateArena3DPlayerPhysics(pA_mov3, inputTap, [pA_mov3, pB_mov3], currentMap, 'normal', 0.016, now);
  assert(Boolean(resMov3.events.find((e) => e.type === 'hit')), 'Target running across front is hit');

  // 6. REVERSE DIRECTION: B ATTACKS A
  console.log('\n=== 6. REVERSE DIRECTION: B ATTACKS A ===');
  const pB_attacker = createPlayer('p_devB', 'Bob_B', 0, 1.5, Math.PI); // at +Z=1.5 facing -Z
  const pA_target = createPlayer('p_devA', 'Alice_A', 0, 0, 0); // at 0,0 facing +Z
  const resBAttack = updateArena3DPlayerPhysics(pB_attacker, inputTap, [pB_attacker, pA_target], currentMap, 'normal', 0.016, now);
  const hitFromB = resBAttack.events.find((e) => e.type === 'hit');
  assert(Boolean(hitFromB), 'Device B attacking facing -Z hits Device A at (0, 0)');
  assert(hitFromB?.targetId === 'p_devA', 'Target ID is p_devA');

  // 7. STRONG CHARGED PUSH CONE
  console.log('\n=== 7. STRONG CHARGED PUSH CONE (EXTENDED RANGE 3.2m + 0.75m) ===');
  const pA_charge = createPlayer('p_devA', 'Alice_A', 0, 0, 0);
  pA_charge.isCharging = true;
  pA_charge.chargeStartedAt = now - 600;
  pA_charge.chargePower = 0.6;
  const inputRelease: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushTap: false,
    pushHolding: false,
    pushReleased: true,
    dash: false,
  };
  const pB_far = createPlayer('p_devB', 'Bob_B', 0, 3.4, Math.PI);
  const resCharge = updateArena3DPlayerPhysics(pA_charge, inputRelease, [pA_charge, pB_far], currentMap, 'normal', 0.016, now);
  assert(Boolean(resCharge.events.find((e) => e.type === 'hit')), 'Strong Charged Push hits target at distance 3.4m (effective range 3.2 + 0.75 = 3.95m)');

  console.log('\n========================================================================');
  console.log('  DUOPLAY PUNCH PASS-THROUGH & HITBOX CONE AUDIT: 100% PASS');
  console.log('========================================================================\n');
}

runPunchPassThroughForensic().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
