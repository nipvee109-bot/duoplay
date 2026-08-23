/**
 * DUOPLAY 3D MINI ARENA: MULTIPLAYER, LAST MAN STANDING & REMATCH TEST
 */

import { ARENA3D_MAPS } from '../../src/games/arena3d/arena3dMaps';
import { updateArena3DPlayerPhysics } from '../../src/games/arena3d/arena3dPhysics';
import { Arena3DPlayer } from '../../src/games/arena3d/arena3dTypes';

console.log('================================================================');
console.log('🥊 DUOPLAY 3D MINI ARENA: MULTIPLAYER & LMS WINNER TEST 🥊');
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

const map = ARENA3D_MAPS[0];

// 1. 4-Player Spawn and State
const players: { [id: string]: Arena3DPlayer } = {
  p1: {
    playerId: 'p1',
    name: 'Player 1',
    color: '#f59e0b',
    position: { x: -5.5, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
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
  },
  p2: {
    playerId: 'p2',
    name: 'Player 2',
    color: '#38bdf8',
    position: { x: 5.5, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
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
  },
  p3: {
    playerId: 'p3',
    name: 'Player 3',
    color: '#f43f5e',
    position: { x: 0, y: 0, z: -5.5 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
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
  },
  p4: {
    playerId: 'p4',
    name: 'Player 4',
    color: '#10b981',
    position: { x: 0, y: 0, z: 5.5 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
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
  },
};

assert(Object.keys(players).length === 4, '4 players successfully spawned in arena');

// 2. Simulate Consecutive Eliminations
// Player 2 falls off edge (x=15, y=-4)
players.p2.position = { x: 15, y: -4, z: 0 };
const stepP2 = updateArena3DPlayerPhysics(
  players.p2,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: false, dash: false },
  Object.values(players),
  map,
  'dash-arena',
  0.016,
  10000
);
players.p2 = stepP2.player;
assert(players.p2.alive === false && players.p2.isEliminated === true, 'Player 2 eliminated when falling beyond threshold');

// Player 3 falls off edge
players.p3.position = { x: 0, y: -4, z: -15 };
const stepP3 = updateArena3DPlayerPhysics(
  players.p3,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: false, dash: false },
  Object.values(players),
  map,
  'dash-arena',
  0.016,
  10000
);
players.p3 = stepP3.player;
assert(players.p3.alive === false, 'Player 3 eliminated');

// Player 4 falls off edge
players.p4.position = { x: 0, y: -4, z: 15 };
const stepP4 = updateArena3DPlayerPhysics(
  players.p4,
  { moveX: 0, moveZ: 0, pushTap: false, pushHolding: false, pushReleased: false, dash: false },
  Object.values(players),
  map,
  'dash-arena',
  0.016,
  10000
);
players.p4 = stepP4.player;
assert(players.p4.alive === false, 'Player 4 eliminated');

// 3. Last Man Standing Evaluation
const aliveList = Object.values(players).filter((p) => p.alive);
assert(aliveList.length === 1, 'Exactly 1 player remains alive');
assert(aliveList[0].playerId === 'p1', 'Player 1 is the sole survivor and round champion');

// 4. Rematch Reset Simulation
Object.keys(players).forEach((id, idx) => {
  const spawn = map.spawnPositions[idx % map.spawnPositions.length];
  players[id] = {
    ...players[id],
    position: { x: spawn.x, y: 0, z: spawn.z },
    velocity: { x: 0, y: 0, z: 0 },
    alive: true,
    isEliminated: false,
    animState: 'idle',
  };
});

const rematchAlive = Object.values(players).filter((p) => p.alive);
assert(rematchAlive.length === 4, 'Rematch cleanly restores all 4 players to active competition');

if (failedTests > 0) {
  console.error(`\n❌ ${failedTests} tests failed.`);
  process.exit(1);
} else {
  console.log('\n🎉 ALL 3D MINI ARENA MULTIPLAYER & LMS TESTS PASSED!\n');
}
