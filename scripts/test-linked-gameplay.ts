import {
  generateLinkedMatch,
  computeCoopScore,
  QUICK_PROMPTS,
} from '../src/games/linked/linkedEngine';

async function runLinkedTests() {
  console.log('========================================================================');
  console.log('  LINKED — COUPLE CO-OP GAMEPLAY TEST SUITE');
  console.log('========================================================================\n');

  // Test 1: Match Generation & Role Assignment
  console.log('TEST 1: Match Generation & Roles...');
  const match1 = generateLinkedMatch(42, 'player_fix', 'player_fan', false);
  if (match1.playerRoles['player_fix'] !== 'navigator' || match1.playerRoles['player_fan'] !== 'operator') {
    throw new Error('Role assignment failed');
  }
  if (match1.stages.length !== 5) {
    throw new Error(`Expected 5 stages, got ${match1.stages.length}`);
  }
  console.log('  -> PASS: 5 Asymmetrical Stages generated, Fix = Navigator, Fan = Operator\n');

  // Test 2: Role Swap Mechanic
  console.log('TEST 2: Role Swap on Rematch...');
  const match2 = generateLinkedMatch(43, 'player_fix', 'player_fan', true);
  if (match2.playerRoles['player_fix'] !== 'operator' || match2.playerRoles['player_fan'] !== 'navigator') {
    throw new Error('Role swap failed');
  }
  console.log('  -> PASS: Role Swap successful, Fix = Operator, Fan = Navigator\n');

  // Test 3: Stage 1 Signal Matrix
  console.log('TEST 3: Stage 1 Signal Matrix Logic...');
  const stage1 = match1.stages[0];
  if (stage1.stageType !== 'signal' || !stage1.signal || stage1.signal.solutionSequence.length !== 4) {
    throw new Error('Stage 1 signal configuration invalid');
  }
  console.log(`  -> PASS: Signal sequence: ${stage1.signal.solutionSequence.join(', ')}\n`);

  // Test 4: Stage 2 Safe Path Route
  console.log('TEST 4: Stage 2 Safe Path Route Logic...');
  const stage2 = match1.stages[1];
  if (stage2.stageType !== 'route' || !stage2.route || stage2.route.safePath.length === 0) {
    throw new Error('Stage 2 route configuration invalid');
  }
  // Verify start and end coordinates
  const [sx, sy] = stage2.route.startPos;
  const [ex, ey] = stage2.route.endPos;
  if (sx !== 0 || sy !== 0 || ex !== 4 || ey !== 4) {
    throw new Error('Invalid start/end coordinates');
  }
  console.log(`  -> PASS: Safe path points: ${stage2.route.safePath.length}, Traps: ${stage2.route.traps.length}\n`);

  // Test 5: Stage 3 Timing Sync
  console.log('TEST 5: Stage 3 Timing Pulse...');
  const stage3 = match1.stages[2];
  if (stage3.stageType !== 'timing' || stage3.targetSyncCount !== 3) {
    throw new Error('Stage 3 timing configuration invalid');
  }
  console.log('  -> PASS: Resonance Pulse targets 3 perfect taps\n');

  // Test 6: Stage 4 Wire Circuit
  console.log('TEST 6: Stage 4 Power Wire Hazard...');
  const stage4 = match1.stages[3];
  if (stage4.stageType !== 'wire' || !stage4.wire || stage4.wire.wires.length !== 4) {
    throw new Error('Stage 4 wire configuration invalid');
  }
  console.log('  -> PASS: 4 Wires with distinct bypass ports\n');

  // Test 7: Stage 5 Link Breaker Final Challenge
  console.log('TEST 7: Stage 5 Core Link Breaker Overload...');
  const stage5 = match1.stages[4];
  if (stage5.stageType !== 'breaker' || !stage5.signal) {
    throw new Error('Stage 5 breaker configuration invalid');
  }
  console.log('  -> PASS: Final Overload challenge verified\n');

  // Test 8: Quick Prompts List
  console.log('TEST 8: Quick Prompts Support...');
  if (QUICK_PROMPTS.length < 8) {
    throw new Error('Quick prompts insufficient');
  }
  console.log(`  -> PASS: ${QUICK_PROMPTS.length} Quick Prompts available for instant communication\n`);

  // Test 9: Co-op Scoring and Tier Rating
  console.log('TEST 9: Co-op Scoring & S-Tier Rating...');
  const perfectResult = computeCoopScore(2500, 20, 0, 5, 3);
  if (perfectResult.rating !== 'S' || perfectResult.finalScore <= 3500) {
    throw new Error(`S-Tier score calculation failed: ${JSON.stringify(perfectResult)}`);
  }
  console.log(`  -> PASS: S-Tier achieved (Score: ${perfectResult.finalScore})\n`);

  console.log('========================================================================');
  console.log('  ALL LINKED GAMEPLAY TESTS PASSED (100% SUCCESS)');
  console.log('========================================================================\n');
}

runLinkedTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
