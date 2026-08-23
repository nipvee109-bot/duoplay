/**
 * DUOPLAY PHASE 74: MULTIPLAYER STROKE SYNCHRONIZATION TEST
 */

import { getGolfHole } from '../../src/games/minigolf/miniGolfCourses';
import { initializeMiniGolfPlayers, simulateFullStroke } from '../../src/games/minigolf/miniGolfEngine';
import { validateStrokeSubmission } from '../../src/games/minigolf/miniGolfValidation';
import type { GolfStrokeEvent } from '../../src/games/minigolf/miniGolfTypes';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runSyncTest() {
  console.log('================================================================');
  console.log('📡 DUOPLAY PHASE 74: MULTIPLAYER SYNCHRONIZATION TEST 📡');
  console.log('================================================================\n');

  const playerList = [
    { playerId: 'p1', name: 'Alice' },
    { playerId: 'p2', name: 'Bob' },
  ];

  // Initialize Client A and Client B locally
  const clientAPlayers = initializeMiniGolfPlayers(playerList, 1);
  const clientBPlayers = initializeMiniGolfPlayers(playerList, 1);

  const processedA = new Set<string>();
  const processedB = new Set<string>();

  const hole1 = getGolfHole(1);

  console.log('--- 1. Client A Creates and Transmits a Stroke ---');
  const strokeEvent: GolfStrokeEvent = {
    strokeId: 'h1_p1_s1',
    playerId: 'p1',
    holeNumber: 1,
    strokeNumber: 1,
    startX: clientAPlayers['p1'].ballPosition.x,
    startY: clientAPlayers['p1'].ballPosition.y,
    angle: 0.05,
    power: 55,
    timestamp: 1700000000000,
  };

  // Serialize to JSON payload as transmitted via Firebase / LocalRoomService submitAnswer
  const networkPayload = JSON.stringify({
    type: 'GOLF_STROKE',
    stroke: strokeEvent,
  });

  console.log(`  ✓ Transmitted Payload: ${networkPayload.length} bytes (Lightweight discrete event)`);

  // Client A processes stroke
  const parsedA = JSON.parse(networkPayload);
  const valA = validateStrokeSubmission(parsedA.stroke, 'p1', clientAPlayers, processedA);
  assert(valA.valid && valA.sanitizedStroke, 'Client A validates stroke');
  processedA.add(valA.sanitizedStroke.strokeId);
  const simResultA = simulateFullStroke(clientAPlayers['p1'], valA.sanitizedStroke, hole1);

  // Client B receives and processes identical stroke
  const parsedB = JSON.parse(networkPayload);
  const valB = validateStrokeSubmission(parsedB.stroke, 'p1', clientBPlayers, processedB);
  assert(valB.valid && valB.sanitizedStroke, 'Client B validates stroke');
  processedB.add(valB.sanitizedStroke.strokeId);
  const simResultB = simulateFullStroke(clientBPlayers['p1'], valB.sanitizedStroke, hole1);

  // Assert exact physics convergence
  assert(
    Math.abs(simResultA.finalPosition.x - simResultB.finalPosition.x) < 0.0001,
    'Final X coordinate must be identical across both clients'
  );
  assert(
    Math.abs(simResultA.finalPosition.y - simResultB.finalPosition.y) < 0.0001,
    'Final Y coordinate must be identical across both clients'
  );
  assert(simResultA.strokes === simResultB.strokes, 'Stroke count must match');
  assert(simResultA.ballInHole === simResultB.ballInHole, 'Hole sink status must match');

  console.log(`  ✓ Client A Final Pos: (${simResultA.finalPosition.x.toFixed(2)}, ${simResultA.finalPosition.y.toFixed(2)})`);
  console.log(`  ✓ Client B Final Pos: (${simResultB.finalPosition.x.toFixed(2)}, ${simResultB.finalPosition.y.toFixed(2)})`);
  console.log('  ✅ Perfect cross-client physics convergence verified.\n');

  console.log('================================================================');
  console.log('🎉 MULTIPLAYER SYNCHRONIZATION TESTS PASSED! 🎉');
  console.log('================================================================\n');
}

runSyncTest().catch((err) => {
  console.error(err);
  process.exit(1);
});
