/**
 * DUOPLAY 3D MINI ARENA: PHYSICS, TAP PUSH, CHARGED PUSH & OVERSHOOT RISK TEST
 */

import { ARENA3D_BALANCE } from '../../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { updateArena3DPlayerPhysics, isPointInsideArena } from '../../src/games/arena3d/arena3dPhysics';
import { Arena3DPlayer } from '../../src/games/arena3d/arena3dTypes';

console.log('================================================================');
console.log('🥊 DUOPLAY 3D MINI ARENA: PHYSICS & PUSH MECHANICS TEST 🥊');
console.log('================================================================\n');

let failedTests = 0;

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${msg}`);
    failedTests++;
  } else {
    console.log(`✅ PASS: ${msg}`);
  }
}

const classicMap = ARENA3D_MAPS[0];

const createPlayer = (id: string, x: number, z: number, rotation = 0): Arena3DPlayer => ({
  playerId: id,
  name: `Player ${id}`,
  color: '#f59e0b',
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
});

// 1. Arena Boundary Detection
assert(isPointInsideArena(0, 0, classicMap) === true, 'Center (0,0) is inside arena');
assert(isPointInsideArena(5, 5, classicMap) === true, 'Position (5,5) is inside classic octagon');
assert(isPointInsideArena(12, 0, classicMap) === false, 'Position (12,0) is outside classic octagon (radius: 10.5)');

// 2. Tap Push Test
const p1 = createPlayer('p1', 0, 0, 0); // facing +Z
const p2 = createPlayer('p2', 0, 1.5, 0); // directly in front of p1
const now = 10000;

// Tap Push Input
const { player: p1AfterTap, otherPlayers: othersAfterTap } = updateArena3DPlayerPhysics(
  p1,
  { moveX: 0, moveZ: 0, pushTap: true, pushHolding: false, pushReleased: false, dash: false },
  [p1, p2],
  classicMap,
  'dash-arena',
  0.016,
  now
);

assert(p1AfterTap.velocity.z > 0, `Tap Push gives small forward impulse to attacker (+Z: ${p1AfterTap.velocity.z.toFixed(1)})`);
const p2AfterTap = othersAfterTap.find((p) => p.playerId === 'p2');
assert(p2AfterTap?.velocity.z! > 8, `Target receives moderate knockback from Tap Push (+Z: ${p2AfterTap?.velocity.z?.toFixed(1)})`);

// 3. Charged Push & Maximum Power Test
const p1Charging = createPlayer('p1', 0, 0, 0);
// Hold push for 1000ms
const { player: p1ChargedState } = updateArena3DPlayerPhysics(
  p1Charging,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: true, pushReleased: false, dash: false },
  [p1Charging, p2],
  classicMap,
  'dash-arena',
  0.016,
  now
);

assert(p1ChargedState.isCharging === true, 'Push hold enters charging state');

// Release Charged Push at full power
const { player: p1Released, otherPlayers: othersReleased } = updateArena3DPlayerPhysics(
  { ...p1ChargedState, chargeStartedAt: now - 1000, chargePower: 1.0 },
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: true, dash: false },
  [p1ChargedState, p2],
  classicMap,
  'dash-arena',
  0.016,
  now
);

assert(p1Released.velocity.z >= 15, `Strong push unleashes massive forward lunge (vz: ${p1Released.velocity.z.toFixed(1)})`);
const p2StrongHit = othersReleased.find((p) => p.playerId === 'p2');
assert(p2StrongHit?.velocity.z! >= 25, `Target receives strong knockback from Charged Push (vz: ${p2StrongHit?.velocity.z?.toFixed(1)})`);
assert(p2StrongHit?.velocity.y! > 0, 'Target popped vertically into air on strong hit');

// 4. Overshoot Risk Test (Missed Strong Push Near Edge)
const pNearEdge = createPlayer('p_risk', 0, 9.0, 0); // facing +Z towards edge at z=10.5
pNearEdge.isCharging = true;
pNearEdge.chargeStartedAt = now - 1000;
pNearEdge.chargePower = 1.0;

// Release strong push with NO target in front
const { player: pOvershot } = updateArena3DPlayerPhysics(
  pNearEdge,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: true, dash: false },
  [pNearEdge],
  classicMap,
  'dash-arena',
  0.016,
  now
);

// Simulate next 20 frames of movement
let simP = pOvershot;
for (let i = 0; i < 20; i++) {
  const step = updateArena3DPlayerPhysics(
    simP,
    { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: false, dash: false },
    [simP],
    classicMap,
    'dash-arena',
    0.016,
    now + i * 16
  );
  simP = step.player;
}

assert(simP.position.z > classicMap.radius, `Attacker overshoots arena boundary (z: ${simP.position.z.toFixed(1)} > ${classicMap.radius})`);
assert(simP.position.y < 0, 'Attacker begins falling over the edge into the void');
assert(simP.animState === 'falling' || simP.animState === 'eliminated', 'Attacker entered falling/elimination state due to missed strong push');

// 5. Dash Arena vs Pure Push Mode Test
const pDashTest = createPlayer('p_dash', 0, 0, 0);
const { player: pDashed } = updateArena3DPlayerPhysics(
  pDashTest,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: false, dash: true },
  [pDashTest],
  classicMap,
  'dash-arena',
  0.016,
  now
);
assert(pDashed.velocity.z > 12, `Dash Arena mode executes dash impulse (vz: ${pDashed.velocity.z.toFixed(1)})`);

const { player: pNoDash } = updateArena3DPlayerPhysics(
  pDashTest,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: false, dash: true },
  [pDashTest],
  classicMap,
  'pure-push',
  0.016,
  now
);
assert(Math.abs(pNoDash.velocity.z) < 0.001, `Pure Push mode completely ignores dash input (vz: 0.0)`);

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL 3D MINI ARENA PHYSICS & PUSH TESTS PASSED!\n');
}
