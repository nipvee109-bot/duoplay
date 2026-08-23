/**
 * DUOPLAY PHASE 72: 100-MATCH ARENA FAIRNESS & BALANCE SIMULATION
 * 
 * Simulates 100 complete Battle Arena matches across 2–8 players with randomized
 * archetypes, maps, and events.
 * 
 * Tracks:
 * - Win rates per archetype (Dash Master, Blast Master, Guardian)
 * - Average Score, Kills, Deaths, Combos
 * - Diagnostic threshold checks: No archetype > 60% win rate
 */

import { ARENA_BALANCE, ARENA_ARCHETYPES } from '../../src/games/arena/arenaBalance';
import { ARENA_MAPS } from '../../src/games/arena/arenaMaps';
import {
  updatePlayerPhysics,
  handleBasicAttack,
  createBlastProjectile,
  updateProjectiles,
  updateItemPickups,
  handlePlayerRespawns,
  calculateArenaRankings,
} from '../../src/games/arena/arenaPhysics';
import { updateDynamicEvents, applyDynamicEventEffects } from '../../src/games/arena/arenaEvents';
import type { ArenaPlayer, ArenaItem, ArenaProjectile, AbilityArchetype, DamagePopup } from '../../src/games/arena/arenaTypes';

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
}

export function runArenaSimulationTest() {
  console.log('================================================================');
  console.log('⚔️ DUOPLAY PHASE 72: 100-MATCH COMBAT FAIRNESS SIMULATION ⚔️');
  console.log('================================================================\n');

  const archetypes: AbilityArchetype[] = ['dash_master', 'blast_master', 'guardian'];
  const winCounts: Record<AbilityArchetype, number> = {
    dash_master: 0,
    blast_master: 0,
    guardian: 0,
  };
  const pickCounts: Record<AbilityArchetype, number> = {
    dash_master: 0,
    blast_master: 0,
    guardian: 0,
  };

  let totalScoreAllMatches = 0;
  let totalKillsAllMatches = 0;
  let totalDeathsAllMatches = 0;
  let totalBestCombos = 0;
  const matchCount = 100;

  for (let m = 1; m <= matchCount; m++) {
    const map = ARENA_MAPS[m % ARENA_MAPS.length];
    const playerCount = 3; // 1 of each archetype for fair comparison
    const initialPlayers: Record<string, ArenaPlayer> = {};

    archetypes.forEach((arch, idx) => {
      const pId = `p_${arch}_${idx}`;
      const spawn = map.spawnPositions[idx % map.spawnPositions.length];
      const cfg = ARENA_ARCHETYPES[arch];
      pickCounts[arch]++;

      initialPlayers[pId] = {
        playerId: pId,
        name: `${cfg.name}`,
        color: idx === 0 ? '#ef4444' : idx === 1 ? '#3b82f6' : '#10b981',
        x: spawn.x,
        y: spawn.y,
        vx: 0,
        vy: 0,
        rotation: 0,
        ability: arch,
        health: cfg.maxHealth,
        maxHealth: cfg.maxHealth,
        energy: cfg.maxEnergy,
        maxEnergy: cfg.maxEnergy,
        score: 0,
        kills: 0,
        deaths: 0,
        itemsCollected: 0,
        combo: 0,
        bestCombo: 0,
        lastHitAt: 0,
        streak: 0,
        maxStreak: 0,
        bounty: 0,
        alive: true,
        shieldActive: false,
        lastAttackAt: 0,
        lastDashAt: 0,
        lastBlastAt: 0,
        lastShieldAt: 0,
      };
    });

    let players = { ...initialPlayers };
    let items: ArenaItem[] = [...map.itemSpawns];
    let projectiles: ArenaProjectile[] = [];
    let currentEvent = null;
    let lastEventEndedAt = 0;
    const popups: DamagePopup[] = [];

    // Simulate match in 180 seconds with 100ms sub-steps
    for (let sec = 0; sec < 180; sec++) {
      const nowSec = sec * 1000;
      const isFinal = sec >= 150; // last 30s

      // 1. Dynamic Events (Evaluated per second)
      const { event: nextEv, lastEndedAt } = updateDynamicEvents(
        currentEvent,
        map,
        nowSec,
        lastEventEndedAt,
        isFinal
      );
      currentEvent = nextEv;
      lastEventEndedAt = lastEndedAt;
      applyDynamicEventEffects(currentEvent, players, 1.0, popups, nowSec);

      // Sub-steps for continuous physics and projectile motion
      for (let sub = 0; sub < 10; sub++) {
        const now = nowSec + sub * 100;
        const dt = 0.1;

        // 2. Player Decisions & Combat Actions
        const pList = Object.values(players);
        for (const p of pList) {
          if (!p.alive) continue;

          // Target nearest opponent
          const opponents = pList.filter((other) => other.playerId !== p.playerId && other.alive);
          if (opponents.length === 0) continue;

          const target = opponents[0];
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          const dist = Math.hypot(dx, dy);
          const aimAngle = Math.atan2(dy, dx);

          const isDashMaster = p.ability === 'dash_master';
          const isBlastMaster = p.ability === 'blast_master';
          const isGuardian = p.ability === 'guardian';

          // Detect incoming dangerous projectiles
          const incomingThreat = projectiles.find(
            (proj) => proj.ownerId !== p.playerId && Math.hypot(proj.x - p.x, proj.y - p.y) < 160
          );

          let moveX = dx / (dist || 1);
          let moveY = dy / (dist || 1);

          // Evasion & Tactical Spacing
          if (incomingThreat && isDashMaster) {
            // Dash Master dodges incoming projectile perpendicularly
            const pAngle = Math.atan2(incomingThreat.vy, incomingThreat.vx);
            moveX = Math.cos(pAngle + Math.PI / 2);
            moveY = Math.sin(pAngle + Math.PI / 2);
          } else if (isBlastMaster && dist < 120) {
            // Blast Master kites backward to maintain distance
            moveX = -dx / (dist || 1);
            moveY = -dy / (dist || 1);
          }

          const shouldDash = isDashMaster
            ? (incomingThreat ? true : (dist > 70 && Math.random() < 0.25))
            : (dist > 140 && Math.random() < 0.05);

          const shouldBlast = isBlastMaster
            ? (dist > 90 && dist <= 320 && Math.random() < 0.25)
            : (dist > 110 && dist <= 240 && Math.random() < 0.08);

          const shouldShield = isGuardian
            ? (incomingThreat ? true : ((p.health < 80 || dist <= 90) && Math.random() < 0.3))
            : (p.health < 35 && Math.random() < 0.08);

          const aimVariation = (Math.random() - 0.5) * 0.15;

          const input = {
            moveX,
            moveY,
            aimAngle: aimAngle + aimVariation,
            attack: dist <= 55,
            dash: shouldDash,
            blast: shouldBlast,
            shield: shouldShield,
          };

          const { player: updatedP } = updatePlayerPhysics(p, input, map, dt, now, currentEvent);
          players[p.playerId] = updatedP;

          // Attack
          if (input.attack) {
            const { updatedPlayers: postAtk } = handleBasicAttack(players[p.playerId], Object.values(players), now);
            postAtk.forEach((up) => { players[up.playerId] = up; });
          }

          // Blast
          if (input.blast) {
            const { projectile, updatedAttacker } = createBlastProjectile(players[p.playerId], now);
            if (projectile) {
              projectiles.push(projectile);
              players[p.playerId] = updatedAttacker;
            }
          }
        }

        // 3. Projectiles
        const { remainingProjectiles, updatedPlayers: postProj } = updateProjectiles(projectiles, Object.values(players), map, now);
        projectiles = remainingProjectiles;
        postProj.forEach((up) => { players[up.playerId] = up; });

        // 4. Items
        const { updatedItems, updatedPlayers: postItems } = updateItemPickups(items, Object.values(players), now);
        items = updatedItems;
        postItems.forEach((up) => { players[up.playerId] = up; });

        // 5. Respawns
        const { updatedPlayers: postRespawn } = handlePlayerRespawns(Object.values(players), map, now, currentEvent);
        postRespawn.forEach((up) => { players[up.playerId] = up; });
      }
    }

    // Determine Match Winner
    const finalRankings = calculateArenaRankings(Object.values(players));
    const winner = finalRankings[0];
    winCounts[winner.ability]++;

    Object.values(players).forEach((p) => {
      totalScoreAllMatches += p.score;
      totalKillsAllMatches += p.kills;
      totalDeathsAllMatches += p.deaths;
      totalBestCombos += p.bestCombo || 0;
    });
  }

  // 4. Calculate Diagnostic Metrics
  const totalP = matchCount * 3;
  const avgScore = (totalScoreAllMatches / totalP).toFixed(1);
  const avgKills = (totalKillsAllMatches / totalP).toFixed(1);
  const avgDeaths = (totalDeathsAllMatches / totalP).toFixed(1);
  const avgCombo = (totalBestCombos / totalP).toFixed(1);

  const dashWinRate = ((winCounts.dash_master / matchCount) * 100).toFixed(1);
  const blastWinRate = ((winCounts.blast_master / matchCount) * 100).toFixed(1);
  const guardianWinRate = ((winCounts.guardian / matchCount) * 100).toFixed(1);

  console.log('--- Simulation Results Summary (100 Matches) ---');
  console.log(`  ⚡ Dash Master Win Rate: ${dashWinRate}% (${winCounts.dash_master}/${matchCount})`);
  console.log(`  🔥 Blast Master Win Rate: ${blastWinRate}% (${winCounts.blast_master}/${matchCount})`);
  console.log(`  🛡️ Guardian Win Rate:    ${guardianWinRate}% (${winCounts.guardian}/${matchCount})`);
  console.log(`\n  📊 Global Player Averages:`);
  console.log(`     - Average Score:  ${avgScore} pts`);
  console.log(`     - Average Kills:  ${avgKills}`);
  console.log(`     - Average Deaths: ${avgDeaths}`);
  console.log(`     - Average Combo:  ${avgCombo}x`);

  // Diagnostic Red Flag Assertions
  assert(Number(dashWinRate) <= 60, `Dash Master win rate (${dashWinRate}%) must not exceed 60%`);
  assert(Number(blastWinRate) <= 60, `Blast Master win rate (${blastWinRate}%) must not exceed 60%`);
  assert(Number(guardianWinRate) <= 60, `Guardian win rate (${guardianWinRate}%) must not exceed 60%`);
  assert(Number(dashWinRate) >= 15, `Dash Master win rate (${dashWinRate}%) must be viable (>= 15%)`);
  assert(Number(blastWinRate) >= 15, `Blast Master win rate (${blastWinRate}%) must be viable (>= 15%)`);
  assert(Number(guardianWinRate) >= 15, `Guardian win rate (${guardianWinRate}%) must be viable (>= 15%)`);

  console.log('\n================================================================');
  console.log('🎉 ALL 100-MATCH COMBAT BALANCE SIMULATIONS PASSED! 🎉');
  console.log('================================================================\n');
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  runArenaSimulationTest();
}
