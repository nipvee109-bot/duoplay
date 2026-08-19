/**
 * DUOPLAY PHASE 65: CHECKPOINTS, LAPS & FINISH RANKING AUDIT
 * 
 * Verifies:
 * - Legitimate checkpoint sequential progress (0 -> 1 -> 2 -> ... -> 0 -> Lap++)
 * - Lap count progression across 3 full laps
 * - Finish detection and finish timestamp recording
 * - Live ranking calculation
 * - Deterministic score allocation (1000, 800, 650, 500, ...)
 */

import { getTrack } from '../../src/games/racing/raceTracks';
import { getVehicleConfig } from '../../src/games/racing/raceVehicles';
import {
  updateVehiclePhysics,
  calculateLiveRankings,
  getScoreForRank,
  VehicleInput,
} from '../../src/games/racing/racePhysics';
import type { RacePlayer } from '../../src/games/racing/raceTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runCheckpointsAndLapsAudit() {
  console.log('================================================================');
  console.log('🏁 DUOPLAY PHASE 65: CHECKPOINTS, LAPS & FINISH RANKING 🏁');
  console.log('================================================================\n');

  const track = getTrack('starter-circuit');
  const vConfig = getVehicleConfig('turbo');

  let racerA: RacePlayer = {
    playerId: 'p_alpha',
    name: 'Alpha_Racer',
    vehicleId: 'turbo',
    x: 400,
    y: 440,
    angle: 0,
    speed: 5.0,
    lap: 1,
    currentCheckpoint: 0,
    finished: false,
    boostMeter: 100,
    isBoosting: false,
    score: 0,
  };

  let racerB: RacePlayer = {
    playerId: 'p_beta',
    name: 'Beta_Racer',
    vehicleId: 'rocket',
    x: 360,
    y: 440,
    angle: 0,
    speed: 4.5,
    lap: 1,
    currentCheckpoint: 0,
    finished: false,
    boostMeter: 100,
    isBoosting: false,
    score: 0,
  };

  const emptyInput: VehicleInput = {
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
  };

  console.log('--- 1. Simulating 3 Full Laps for Racer Alpha ---');

  for (let lap = 1; lap <= track.totalLaps; lap++) {
    console.log(`  ▶ Simulating Lap ${lap} / ${track.totalLaps}...`);
    for (let cpIdx = 0; cpIdx < track.checkpoints.length; cpIdx++) {
      const targetCp = track.checkpoints[cpIdx];
      // Move racer to checkpoint center
      racerA.x = targetCp.x;
      racerA.y = targetCp.y;
      racerA = updateVehiclePhysics(racerA, vConfig, emptyInput, track);
      assert(racerA.currentCheckpoint === (cpIdx + 1) % track.checkpoints.length, `Checkpoint ${cpIdx} not triggered`);
    }

    if (lap < track.totalLaps) {
      assert(racerA.lap === lap + 1, `Lap should increment to ${lap + 1}, got ${racerA.lap}`);
      assert(!racerA.finished, 'Racer should not be finished before last lap');
    }
  }

  console.log(`  ✓ Lap 3 completed. Finished: ${racerA.finished}, FinishTime: ${racerA.finishTimeMs}`);
  assert(racerA.finished === true, 'Racer must be marked finished after 3 laps');
  assert(typeof racerA.finishTimeMs === 'number', 'finishTimeMs must be recorded');
  console.log('  ✅ 3 Full Laps and finish trigger verified.\n');

  // 2. Live Position Ranking Test
  console.log('--- 2. Testing Live Position Ranking Calculation ---');
  racerB.lap = 2; // Racer B is on Lap 2
  racerB.currentCheckpoint = 2;

  const ranked = calculateLiveRankings([racerB, racerA], track);
  console.log(`  ✓ 1st Place: ${ranked[0].name} (Finished: ${ranked[0].finished})`);
  console.log(`  ✓ 2nd Place: ${ranked[1].name} (Lap: ${ranked[1].lap})`);

  assert(ranked[0].playerId === racerA.playerId, 'Racer A (Finished) must rank 1st');
  assert(ranked[1].playerId === racerB.playerId, 'Racer B (Lap 2) must rank 2nd');
  console.log('  ✅ Live position ranking verified.\n');

  // 3. Score Allocation
  console.log('--- 3. Testing Rank Scores ---');
  assert(getScoreForRank(1) === 1000, '1st place must award 1000 pts');
  assert(getScoreForRank(2) === 800, '2nd place must award 800 pts');
  assert(getScoreForRank(3) === 650, '3rd place must award 650 pts');
  assert(getScoreForRank(4) === 500, '4th place must award 500 pts');
  console.log('  ✅ Deterministic rank scoring verified.');

  console.log('\n================================================================');
  console.log('🎉 CHECKPOINTS, LAPS & FINISH RANKING AUDIT PASSED! 🎉');
  console.log('================================================================');
}

runCheckpointsAndLapsAudit().catch((err) => {
  console.error('Fatal checkpoints and laps error:', err);
  process.exit(1);
});
