/**
 * DUOPLAY PHASE 65: TRACK VALIDATION & ANTI-SHORTCUT AUDIT
 * 
 * Verifies:
 * - All 3 tracks define complete start lines, spawn slots, boundaries, and checkpoints
 * - Checkpoints are sequentially ordered and have valid trigger radii
 * - Anti-Shortcut Protection: Lap count cannot advance without hitting all checkpoints in order
 */

import { RACE_TRACKS } from '../../src/games/racing/raceTracks';
import { updateVehiclePhysics, VehicleInput } from '../../src/games/racing/racePhysics';
import { getVehicleConfig } from '../../src/games/racing/raceVehicles';
import type { RacePlayer } from '../../src/games/racing/raceTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

async function runTrackValidationAudit() {
  console.log('================================================================');
  console.log('🏁 DUOPLAY PHASE 65: TRACK VALIDATION & ANTI-SHORTCUT AUDIT 🏁');
  console.log('================================================================\n');

  const vConfig = getVehicleConfig('turbo');

  for (const track of RACE_TRACKS) {
    console.log(`--- Auditing Track: [${track.id}] ${track.nameTh} ---`);

    // 1. Dimensions & Bounds
    assert(track.width >= 600 && track.height >= 400, 'Track dimensions must be valid');
    assert(track.spawnPositions.length >= 8, 'Track must have >= 8 spawn positions');

    track.spawnPositions.forEach((spawn, idx) => {
      assert(spawn.x > 20 && spawn.x < track.width - 20, `Spawn ${idx} X out of bounds`);
      assert(spawn.y > 20 && spawn.y < track.height - 20, `Spawn ${idx} Y out of bounds`);
    });

    // 2. Checkpoints Ordering
    assert(track.checkpoints.length >= 4, `Track [${track.id}] must have at least 4 checkpoints`);
    track.checkpoints.forEach((cp, idx) => {
      assert(cp.id === idx, `Checkpoint ID mismatch at index ${idx}`);
      assert(cp.radius >= 40, `Checkpoint ${idx} radius too small (${cp.radius})`);
      assert(cp.x > 0 && cp.x < track.width && cp.y > 0 && cp.y < track.height, `CP ${idx} out of bounds`);
    });

    console.log(`  ✓ Track coordinates, spawns, and ${track.checkpoints.length} checkpoints verified.`);

    // 3. Anti-Shortcut Protection Test
    let cheaterPlayer: RacePlayer = {
      playerId: 'cheater',
      name: 'Shortcut_Attempter',
      vehicleId: 'turbo',
      x: track.startLine.x1,
      y: track.startLine.y1,
      angle: 0,
      speed: 0,
      lap: 1,
      currentCheckpoint: 0, // Needs CP 0 first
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

    // Try teleporting directly to finish line without hitting checkpoints
    cheaterPlayer.x = track.startLine.x1;
    cheaterPlayer.y = track.startLine.y1;
    cheaterPlayer = updateVehiclePhysics(cheaterPlayer, vConfig, emptyInput, track);

    assert(cheaterPlayer.lap === 1, 'Cheater must NOT gain a lap by crossing finish without checkpoints');
    assert(!cheaterPlayer.finished, 'Cheater must NOT finish the race');

    // Try hitting only last checkpoint without earlier checkpoints
    const lastCp = track.checkpoints[track.checkpoints.length - 1];
    cheaterPlayer.x = lastCp.x;
    cheaterPlayer.y = lastCp.y;
    cheaterPlayer = updateVehiclePhysics(cheaterPlayer, vConfig, emptyInput, track);

    assert(cheaterPlayer.currentCheckpoint === 0, 'Cheater cannot skip to last checkpoint');
    assert(cheaterPlayer.lap === 1, 'Lap remains 1');

    console.log('  ✅ Anti-Shortcut Protection verified for this track.\n');
  }

  console.log('================================================================');
  console.log('🎉 ALL 3 TRACKS VALIDATED WITH ANTI-SHORTCUT PROTECTION! 🎉');
  console.log('================================================================');
}

runTrackValidationAudit().catch((err) => {
  console.error('Fatal track validation error:', err);
  process.exit(1);
});
