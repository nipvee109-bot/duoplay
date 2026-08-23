/**
 * DUOPLAY BATTLE ARENA — PHYSICS & COMBAT ENGINE
 * Phase 71: Combat Expansion v1.2
 */

import { ARENA_BALANCE, ARENA_ARCHETYPES } from './arenaBalance';
import type {
  ArenaPlayer,
  ArenaPlayerInput,
  ArenaMap,
  ArenaProjectile,
  ArenaItem,
  ArenaEvent,
  ArenaObstacle,
  ArenaDangerZone,
  ArenaDynamicEvent,
  DamagePopup,
} from './arenaTypes';

/**
 * Checks circle-rectangle collision and calculates resolved position
 */
export function resolveCircleRectCollision(
  cx: number,
  cy: number,
  radius: number,
  rect: ArenaObstacle
): { x: number; y: number; collided: boolean } {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));

  const distanceX = cx - closestX;
  const distanceY = cy - closestY;
  const distanceSquared = distanceX * distanceX + distanceY * distanceY;

  if (distanceSquared < radius * radius && distanceSquared > 0) {
    const distance = Math.sqrt(distanceSquared);
    const overlap = radius - distance;
    const nx = distanceX / distance;
    const ny = distanceY / distance;
    return {
      x: cx + nx * overlap,
      y: cy + ny * overlap,
      collided: true,
    };
  }

  // Center inside rectangle
  if (distanceSquared === 0) {
    return {
      x: cx,
      y: rect.y - radius,
      collided: true,
    };
  }

  return { x: cx, y: cy, collided: false };
}

/**
 * Finds the safest spawn position away from active enemies and hazard zones
 */
export function findSafestSpawn(
  spawnPositions: { x: number; y: number }[],
  alivePlayers: ArenaPlayer[],
  hazards: { x: number; y: number; radius: number }[],
  dangerZone?: ArenaDangerZone | ArenaDynamicEvent | null
): { x: number; y: number } {
  if (spawnPositions.length === 0) return { x: 100, y: 100 };
  if (alivePlayers.length === 0) return spawnPositions[0];

  let bestSpawn = spawnPositions[0];
  let maxMinDistance = -1;

  for (const spawn of spawnPositions) {
    // Distance to nearest enemy
    let minEnemyDist = Infinity;
    for (const p of alivePlayers) {
      if (!p.alive) continue;
      const d = Math.hypot(spawn.x - p.x, spawn.y - p.y);
      if (d < minEnemyDist) minEnemyDist = d;
    }

    // Proximity penalty if inside hazard
    let hazardPenalty = 0;
    for (const haz of hazards) {
      const d = Math.hypot(spawn.x - haz.x, spawn.y - haz.y);
      if (d < haz.radius + 50) hazardPenalty += 1000;
    }

    // Proximity penalty if inside active danger zone
    if (dangerZone) {
      const d = Math.hypot(spawn.x - dangerZone.x, spawn.y - dangerZone.y);
      if (d < dangerZone.radius + 50) hazardPenalty += 1000;
    }

    const totalSafetyScore = minEnemyDist - hazardPenalty;
    if (totalSafetyScore > maxMinDistance) {
      maxMinDistance = totalSafetyScore;
      bestSpawn = spawn;
    }
  }

  return bestSpawn;
}

/**
 * Updates dynamic Danger Zone lifecycle (Backward compatibility)
 */
export function updateDangerZone(
  currentZone: ArenaDangerZone | null | undefined,
  map: ArenaMap,
  lastSpawnTime: number,
  now: number = Date.now()
): { dangerZone: ArenaDangerZone | null; newSpawnTime: number; event: ArenaEvent | null } {
  // If active zone has expired
  if (currentZone && now >= currentZone.activeUntil) {
    return { dangerZone: null, newSpawnTime: now, event: null };
  }

  // If no zone and interval elapsed -> spawn new danger zone
  if (!currentZone && now - lastSpawnTime >= ARENA_BALANCE.DANGER_ZONE_INTERVAL_MS) {
    const randX = 200 + Math.random() * (map.width - 400);
    const randY = 180 + Math.random() * (map.height - 360);

    const newZone: ArenaDangerZone = {
      id: `dz-${now}`,
      x: randX,
      y: randY,
      radius: ARENA_BALANCE.DANGER_ZONE_RADIUS,
      warningUntil: now + ARENA_BALANCE.DANGER_ZONE_WARNING_MS,
      activeUntil:
        now +
        ARENA_BALANCE.DANGER_ZONE_WARNING_MS +
        ARENA_BALANCE.DANGER_ZONE_ACTIVE_MS,
      damagePerSec: ARENA_BALANCE.DANGER_ZONE_DAMAGE_PER_SEC,
    };

    const event: ArenaEvent = {
      id: `dz-warn-${now}`,
      type: 'danger_zone_warn',
      actorId: 'arena',
      data: { x: randX, y: randY, radius: newZone.radius },
      timestamp: now,
    };

    return { dangerZone: newZone, newSpawnTime: now, event };
  }

  return { dangerZone: currentZone || null, newSpawnTime: lastSpawnTime, event: null };
}

/**
 * Updates player physics: movement, acceleration, friction, dash, bounds, buffs, hazards, and danger zones
 */
export function updatePlayerPhysics(
  player: ArenaPlayer,
  input: ArenaPlayerInput,
  map: ArenaMap,
  dt: number = 0.016,
  now: number = Date.now(),
  dangerZone?: ArenaDangerZone | ArenaDynamicEvent | null,
  leaderScore = 0
): { player: ArenaPlayer; events: ArenaEvent[]; popups: DamagePopup[] } {
  const events: ArenaEvent[] = [];
  const popups: DamagePopup[] = [];
  if (!player.alive) {
    return { player, events, popups };
  }

  let updated = { ...player };
  const archetype = ARENA_ARCHETYPES[updated.ability || 'dash_master'] || ARENA_ARCHETYPES.dash_master;

  // 1. Buff & Combo Expirations
  if (updated.speedBuffUntil && now >= updated.speedBuffUntil) {
    delete updated.speedBuffUntil;
  }
  if (updated.powerBuffUntil && now >= updated.powerBuffUntil) {
    delete updated.powerBuffUntil;
  }
  if (updated.shieldUntil && now >= updated.shieldUntil) {
    updated.shieldActive = false;
    delete updated.shieldUntil;
  }
  if (updated.invulnerableUntil && now >= updated.invulnerableUntil) {
    delete updated.invulnerableUntil;
  }
  if (
    updated.lastHitAt &&
    now - updated.lastHitAt >= ARENA_BALANCE.COMBO_TIMEOUT_MS &&
    updated.combo > 0
  ) {
    updated.combo = 0; // Combo drop
  }

  // 2. Passive Energy Regeneration (+ Comeback Surge for trailing players)
  const isTrailing = leaderScore > 50 && updated.score <= leaderScore * ARENA_BALANCE.COMEBACK.TRAILING_RATIO_THRESHOLD;
  const regenMultiplier = isTrailing ? ARENA_BALANCE.COMEBACK.TRAILING_ENERGY_BOOST_MULTIPLIER : 1.0;
  const effectiveRegen = ARENA_BALANCE.ENERGY_REGEN_PER_SEC * regenMultiplier;

  if (updated.energy < updated.maxEnergy) {
    updated.energy = Math.min(
      updated.maxEnergy,
      updated.energy + effectiveRegen * dt
    );
  }

  // 3. Dash Handling (Archetype aware)
  const dashCooldown = updated.ability ? archetype.dashCooldownMs : ARENA_BALANCE.DASH_COOLDOWN_MS;
  const dashCost = updated.ability ? archetype.dashEnergyCost : ARENA_BALANCE.DASH_ENERGY_COST;

  if (
    input.dash &&
    now - updated.lastDashAt >= dashCooldown &&
    updated.energy >= dashCost
  ) {
    updated.energy -= dashCost;
    updated.lastDashAt = now;
    updated.invulnerableUntil = now + ARENA_BALANCE.DASH_INVULNERABILITY_MS;

    let dashAngle = updated.rotation;
    if (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveY) > 0.1) {
      dashAngle = Math.atan2(input.moveY, input.moveX);
    }

    updated.vx = Math.cos(dashAngle) * ARENA_BALANCE.DASH_SPEED;
    updated.vy = Math.sin(dashAngle) * ARENA_BALANCE.DASH_SPEED;

    events.push({
      id: `dash-${player.playerId}-${now}`,
      type: 'dash',
      actorId: player.playerId,
      timestamp: now,
    });
  }

  // 4. Shield Activation Handling (Archetype aware)
  const shieldCooldown = updated.ability ? archetype.shieldCooldownMs : ARENA_BALANCE.SHIELD_COOLDOWN_MS;
  const shieldDuration = updated.ability ? archetype.shieldDurationMs : ARENA_BALANCE.SHIELD_DURATION_MS;

  if (
    input.shield &&
    !updated.shieldActive &&
    now - updated.lastShieldAt >= shieldCooldown &&
    updated.energy >= ARENA_BALANCE.SHIELD_ENERGY_COST
  ) {
    updated.energy -= ARENA_BALANCE.SHIELD_ENERGY_COST;
    updated.lastShieldAt = now;
    updated.shieldActive = true;
    updated.shieldUntil = now + shieldDuration;

    events.push({
      id: `shield-${player.playerId}-${now}`,
      type: 'shield',
      actorId: player.playerId,
      timestamp: now,
    });
  }

  // 5. Standard Movement & Acceleration (Archetype aware)
  const baseMoveSpeed = updated.ability ? archetype.moveSpeed : ARENA_BALANCE.MOVE_SPEED;
  const hasSpeedBuff = Boolean(updated.speedBuffUntil && now < updated.speedBuffUntil);
  const maxSpeed = hasSpeedBuff
    ? baseMoveSpeed * ARENA_BALANCE.SPEED_BUFF_MULTIPLIER
    : baseMoveSpeed;

  if (Math.abs(input.moveX) > 0.05 || Math.abs(input.moveY) > 0.05) {
    const inputMag = Math.hypot(input.moveX, input.moveY) || 1;
    const normX = input.moveX / inputMag;
    const normY = input.moveY / inputMag;

    updated.vx += normX * ARENA_BALANCE.ACCELERATION;
    updated.vy += normY * ARENA_BALANCE.ACCELERATION;

    const isDashing = now - updated.lastDashAt < ARENA_BALANCE.DASH_DURATION_MS;
    if (!isDashing) {
      const currentSpeed = Math.hypot(updated.vx, updated.vy);
      if (currentSpeed > maxSpeed) {
        updated.vx = (updated.vx / currentSpeed) * maxSpeed;
        updated.vy = (updated.vy / currentSpeed) * maxSpeed;
      }
    }
  } else {
    // Apply friction / deceleration
    updated.vx *= ARENA_BALANCE.FRICTION;
    updated.vy *= ARENA_BALANCE.FRICTION;
    if (Math.abs(updated.vx) < 0.05) updated.vx = 0;
    if (Math.abs(updated.vy) < 0.05) updated.vy = 0;
  }

  // 6. Aim Angle / Rotation
  updated.rotation = input.aimAngle;

  // 7. Position Integration
  updated.x += updated.vx;
  updated.y += updated.vy;

  // 8. Obstacle Collision Resolution
  for (const obstacle of map.obstacles) {
    const res = resolveCircleRectCollision(
      updated.x,
      updated.y,
      ARENA_BALANCE.PLAYER_RADIUS,
      obstacle
    );
    if (res.collided) {
      updated.x = res.x;
      updated.y = res.y;
    }
  }

  // 9. Boundary Clamping
  const r = ARENA_BALANCE.PLAYER_RADIUS;
  updated.x = Math.max(r, Math.min(map.width - r, updated.x));
  updated.y = Math.max(r, Math.min(map.height - r, updated.y));

  // 10. Hazard Zones Check (Damage over time)
  const isInvulnerable = Boolean(updated.invulnerableUntil && now < updated.invulnerableUntil);
  if (!isInvulnerable && !updated.shieldActive) {
    // Map Hazards
    for (const hazard of map.hazards) {
      const dist = Math.hypot(updated.x - hazard.x, updated.y - hazard.y);
      if (dist <= hazard.radius + r) {
        const dmg = hazard.damagePerSec * dt;
        updated.health = Math.max(0, updated.health - dmg);
        if (updated.health === 0) {
          updated.alive = false;
          updated.respawnAt = now + ARENA_BALANCE.RESPAWN_DELAY_MS;
          updated.deaths += 1;
          updated.streak = 0;
          updated.bounty = 0;
          events.push({
            id: `ko-hazard-${player.playerId}-${now}`,
            type: 'ko',
            actorId: 'hazard',
            targetId: player.playerId,
            timestamp: now,
          });
        }
      }
    }

    // Dynamic Danger Zone (if active)
    if (dangerZone && now >= dangerZone.warningUntil && now < dangerZone.activeUntil) {
      const dist = Math.hypot(updated.x - dangerZone.x, updated.y - dangerZone.y);
      if (dist <= dangerZone.radius + r) {
        const dmgPerSec = ('damagePerSec' in dangerZone ? (dangerZone as any).damagePerSec : dangerZone.data?.damagePerSec) || 20;
        const dmg = dmgPerSec * dt;
        updated.health = Math.max(0, updated.health - dmg);
        if (updated.health === 0) {
          updated.alive = false;
          updated.respawnAt = now + ARENA_BALANCE.RESPAWN_DELAY_MS;
          updated.deaths += 1;
          updated.streak = 0;
          updated.bounty = 0;
          events.push({
            id: `ko-dz-${player.playerId}-${now}`,
            type: 'ko',
            actorId: 'danger_zone',
            targetId: player.playerId,
            timestamp: now,
          });
        }
      }
    }
  }

  return { player: updated, events, popups };
}

/**
 * Handles basic melee attack execution with directional knockback and combos
 */
export function handleBasicAttack(
  attacker: ArenaPlayer,
  allPlayers: ArenaPlayer[],
  now: number = Date.now()
): { updatedPlayers: ArenaPlayer[]; events: ArenaEvent[]; popups: DamagePopup[] } {
  const events: ArenaEvent[] = [];
  const popups: DamagePopup[] = [];
  if (
    !attacker.alive ||
    now - attacker.lastAttackAt < ARENA_BALANCE.BASIC_ATTACK_COOLDOWN_MS
  ) {
    return { updatedPlayers: allPlayers, events, popups };
  }

  const hasPowerBuff = Boolean(attacker.powerBuffUntil && now < attacker.powerBuffUntil);
  const damage =
    ARENA_BALANCE.BASIC_ATTACK_DAMAGE *
    (hasPowerBuff ? ARENA_BALANCE.POWER_DAMAGE_MULTIPLIER : 1.0);

  events.push({
    id: `attack-${attacker.playerId}-${now}`,
    type: 'attack',
    actorId: attacker.playerId,
    timestamp: now,
  });

  let hitCount = 0;
  const updatedPlayers = allPlayers.map((target) => {
    if (target.playerId === attacker.playerId) {
      return { ...target, lastAttackAt: now };
    }

    if (!target.alive) return target;
    if (target.invulnerableUntil && now < target.invulnerableUntil) return target;

    // Distance & Angle Check
    const dx = target.x - attacker.x;
    const dy = target.y - attacker.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= ARENA_BALANCE.BASIC_ATTACK_RANGE + ARENA_BALANCE.PLAYER_RADIUS) {
      const angleToTarget = Math.atan2(dy, dx);
      let angleDiff = Math.abs(angleToTarget - attacker.rotation);
      while (angleDiff > Math.PI) angleDiff -= 2 * Math.PI;
      angleDiff = Math.abs(angleDiff);

      if (angleDiff <= ARENA_BALANCE.BASIC_ATTACK_ARC / 2) {
        hitCount++;
        let updatedTarget = { ...target };

        // Apply Directional Knockback
        const kbAngle = Math.atan2(dy, dx);
        updatedTarget.vx += Math.cos(kbAngle) * ARENA_BALANCE.MELEE_KNOCKBACK;
        updatedTarget.vy += Math.sin(kbAngle) * ARENA_BALANCE.MELEE_KNOCKBACK;

        if (updatedTarget.shieldActive) {
          updatedTarget.shieldActive = false;
          delete updatedTarget.shieldUntil;
          events.push({
            id: `hit-shield-${target.playerId}-${now}`,
            type: 'hit',
            actorId: attacker.playerId,
            targetId: target.playerId,
            data: { absorbed: true },
            timestamp: now,
          });
          popups.push({
            id: `pop-shield-${target.playerId}-${now}`,
            text: '🛡️ BLOCKED!',
            x: target.x,
            y: target.y - 30,
            color: '#38bdf8',
            createdAt: now,
            durationMs: 800,
          });
        } else {
          updatedTarget.health = Math.max(0, updatedTarget.health - damage);
          events.push({
            id: `hit-${target.playerId}-${now}`,
            type: 'hit',
            actorId: attacker.playerId,
            targetId: target.playerId,
            data: { damage },
            timestamp: now,
          });
          popups.push({
            id: `pop-hit-${target.playerId}-${now}`,
            text: `-${Math.round(damage)}`,
            x: target.x,
            y: target.y - 25,
            color: hasPowerBuff ? '#f59e0b' : '#ef4444',
            createdAt: now,
            durationMs: 800,
          });

          if (updatedTarget.health === 0) {
            updatedTarget.alive = false;
            updatedTarget.respawnAt = now + ARENA_BALANCE.RESPAWN_DELAY_MS;
            updatedTarget.deaths += 1;
            updatedTarget.streak = 0;
            updatedTarget.bounty = 0;

            const isLeaderTakedown = Boolean(target.bounty && target.bounty > 0);
            const isTrailingTakedown = attacker.score <= (target.score || 100) * ARENA_BALANCE.COMEBACK.TRAILING_RATIO_THRESHOLD;
            const bountyAward = isLeaderTakedown
              ? (target.bounty || ARENA_BALANCE.BOUNTY_REWARD)
              : 0;
            const comebackBonus = (isLeaderTakedown && isTrailingTakedown)
              ? ARENA_BALANCE.COMEBACK.TRAILING_LEADER_TAKEDOWN_BONUS
              : 0;

            events.push({
              id: `ko-${target.playerId}-${now}`,
              type: 'ko',
              actorId: attacker.playerId,
              targetId: target.playerId,
              data: { bountyClaimed: bountyAward, comebackBonus, isComeback: isTrailingTakedown },
              timestamp: now,
            });
            popups.push({
              id: `pop-ko-${target.playerId}-${now}`,
              text: isTrailingTakedown ? '👑 BOUNTY COMEBACK!' : '💀 KO!',
              x: target.x,
              y: target.y - 35,
              color: isTrailingTakedown ? '#fbbf24' : '#f43f5e',
              createdAt: now,
              durationMs: 1200,
            });
          }
        }
        return updatedTarget;
      }
    }
    return target;
  });

  // Combo & Score Updates for Attacker
  const attackerIdx = updatedPlayers.findIndex((p) => p.playerId === attacker.playerId);
  if (attackerIdx !== -1) {
    let attackerMod = { ...updatedPlayers[attackerIdx] };

    if (hitCount > 0) {
      attackerMod.lastHitAt = now;
      attackerMod.combo += 1;
      attackerMod.bestCombo = Math.max(attackerMod.bestCombo || 0, attackerMod.combo);

      // Score bonus & Energy recovery for combo hit
      const comboBonus = (attackerMod.combo - 1) * ARENA_BALANCE.COMBO_BONUS_PER_HIT;
      attackerMod.score += comboBonus;
      attackerMod.energy = Math.min(attackerMod.maxEnergy, attackerMod.energy + ARENA_BALANCE.COMBO_ENERGY_RECOVERY);

      if (attackerMod.combo >= 2) {
        events.push({
          id: `combo-${attacker.playerId}-${now}`,
          type: 'combo',
          actorId: attacker.playerId,
          data: { combo: attackerMod.combo },
          timestamp: now,
        });
        popups.push({
          id: `pop-combo-${attacker.playerId}-${now}`,
          text: `🔥 COMBO x${attackerMod.combo}!`,
          x: attackerMod.x,
          y: attackerMod.y - 30,
          color: '#fbbf24',
          createdAt: now,
          durationMs: 900,
        });
      }
    }

    // Award KO scores & bounty
    const koEvents = events.filter((e) => e.type === 'ko' && e.actorId === attacker.playerId);
    if (koEvents.length > 0) {
      koEvents.forEach((ke) => {
        attackerMod.kills += 1;
        attackerMod.streak += 1;
        attackerMod.maxStreak = Math.max(attackerMod.maxStreak || 0, attackerMod.streak);

        const bountyBonus = ke.data?.bountyClaimed || 0;
        const comebackExtra = ke.data?.comebackBonus || 0;
        const streakBonus = (attackerMod.streak - 1) * ARENA_BALANCE.STREAK_BONUS_KO;
        const totalKoScore = ARENA_BALANCE.SCORE_KO + bountyBonus + comebackExtra + streakBonus;

        attackerMod.score += totalKoScore;

        if (attackerMod.streak >= ARENA_BALANCE.BOUNTY_STREAK_THRESHOLD) {
          attackerMod.bounty = ARENA_BALANCE.BOUNTY_REWARD;
          events.push({
            id: `streak-${attacker.playerId}-${now}`,
            type: 'streak',
            actorId: attacker.playerId,
            data: { streak: attackerMod.streak },
            timestamp: now,
          });
        }
      });
    }

    updatedPlayers[attackerIdx] = attackerMod;
  }

  return { updatedPlayers, events, popups };
}

/**
 * Creates energy blast projectile (Archetype aware)
 */
export function createBlastProjectile(
  attacker: ArenaPlayer,
  now: number = Date.now()
): { projectile: ArenaProjectile | null; updatedAttacker: ArenaPlayer; event: ArenaEvent | null } {
  const archetype = attacker.ability ? ARENA_ARCHETYPES[attacker.ability] : null;
  const blastEnergyCost = archetype ? archetype.blastEnergyCost : ARENA_BALANCE.BLAST_ENERGY_COST;

  if (
    !attacker.alive ||
    now - attacker.lastBlastAt < ARENA_BALANCE.BLAST_COOLDOWN_MS ||
    attacker.energy < blastEnergyCost
  ) {
    return { projectile: null, updatedAttacker: attacker, event: null };
  }

  const hasPowerBuff = Boolean(attacker.powerBuffUntil && now < attacker.powerBuffUntil);
  const baseDamage = archetype ? archetype.blastDamage : ARENA_BALANCE.BLAST_DAMAGE;
  const blastSpeed = archetype ? archetype.blastSpeed : ARENA_BALANCE.BLAST_SPEED;
  const blastRadius = archetype ? archetype.blastRadius : ARENA_BALANCE.BLAST_RADIUS;

  const damage = baseDamage * (hasPowerBuff ? ARENA_BALANCE.POWER_DAMAGE_MULTIPLIER : 1.0);

  const updatedAttacker = {
    ...attacker,
    energy: attacker.energy - blastEnergyCost,
    lastBlastAt: now,
  };

  const projectile: ArenaProjectile = {
    id: `proj-${attacker.playerId}-${now}`,
    ownerId: attacker.playerId,
    x: attacker.x + Math.cos(attacker.rotation) * (ARENA_BALANCE.PLAYER_RADIUS + 6),
    y: attacker.y + Math.sin(attacker.rotation) * (ARENA_BALANCE.PLAYER_RADIUS + 6),
    vx: Math.cos(attacker.rotation) * blastSpeed,
    vy: Math.sin(attacker.rotation) * blastSpeed,
    radius: blastRadius,
    damage,
    createdAt: now,
    expiresAt: now + ARENA_BALANCE.BLAST_RANGE_MS,
  };

  const event: ArenaEvent = {
    id: `blast-${attacker.playerId}-${now}`,
    type: 'blast',
    actorId: attacker.playerId,
    timestamp: now,
  };

  return { projectile, updatedAttacker, event };
}

/**
 * Updates projectiles, checks collision with walls and players, applies knockback
 */
export function updateProjectiles(
  projectiles: ArenaProjectile[],
  players: ArenaPlayer[],
  map: ArenaMap,
  now: number = Date.now()
): {
  remainingProjectiles: ArenaProjectile[];
  updatedPlayers: ArenaPlayer[];
  events: ArenaEvent[];
  popups: DamagePopup[];
} {
  const events: ArenaEvent[] = [];
  const popups: DamagePopup[] = [];
  let updatedPlayers = [...players];
  const remainingProjectiles: ArenaProjectile[] = [];

  for (const proj of projectiles) {
    if (now >= proj.expiresAt) continue;

    const nextX = proj.x + proj.vx;
    const nextY = proj.y + proj.vy;

    // Check Map Boundary
    if (
      nextX < proj.radius ||
      nextX > map.width - proj.radius ||
      nextY < proj.radius ||
      nextY > map.height - proj.radius
    ) {
      continue;
    }

    // Check Obstacle Collisions
    let hitObstacle = false;
    for (const obs of map.obstacles) {
      const res = resolveCircleRectCollision(nextX, nextY, proj.radius, obs);
      if (res.collided) {
        hitObstacle = true;
        break;
      }
    }
    if (hitObstacle) continue;

    // Check Player Collisions (except owner)
    let hitPlayer = false;
    for (let i = 0; i < updatedPlayers.length; i++) {
      const target = updatedPlayers[i];
      if (target.playerId === proj.ownerId || !target.alive) continue;
      if (target.invulnerableUntil && now < target.invulnerableUntil) continue;

      const dist = Math.hypot(nextX - target.x, nextY - target.y);
      if (dist <= proj.radius + ARENA_BALANCE.PLAYER_RADIUS) {
        hitPlayer = true;
        let modified = { ...target };

        // Apply Blast Knockback
        const kbAngle = Math.atan2(proj.vy, proj.vx);
        modified.vx += Math.cos(kbAngle) * ARENA_BALANCE.BLAST_KNOCKBACK;
        modified.vy += Math.sin(kbAngle) * ARENA_BALANCE.BLAST_KNOCKBACK;

        if (modified.shieldActive) {
          modified.shieldActive = false;
          delete modified.shieldUntil;
          events.push({
            id: `hit-shield-${target.playerId}-${now}`,
            type: 'hit',
            actorId: proj.ownerId,
            targetId: target.playerId,
            data: { absorbed: true },
            timestamp: now,
          });
          popups.push({
            id: `pop-shield-${target.playerId}-${now}`,
            text: '🛡️ BLOCKED!',
            x: target.x,
            y: target.y - 30,
            color: '#38bdf8',
            createdAt: now,
            durationMs: 800,
          });
        } else {
          modified.health = Math.max(0, modified.health - proj.damage);
          events.push({
            id: `hit-blast-${target.playerId}-${now}`,
            type: 'hit',
            actorId: proj.ownerId,
            targetId: target.playerId,
            data: { damage: proj.damage },
            timestamp: now,
          });
          popups.push({
            id: `pop-blast-${target.playerId}-${now}`,
            text: `💥 -${Math.round(proj.damage)}`,
            x: target.x,
            y: target.y - 25,
            color: '#f59e0b',
            createdAt: now,
            durationMs: 800,
          });

          // Attacker hit combo & energy recovery
          const ownerIdx = updatedPlayers.findIndex((p) => p.playerId === proj.ownerId);
          if (ownerIdx !== -1) {
            const owner = updatedPlayers[ownerIdx];
            const nextCombo = (owner.combo || 0) + 1;
            const comboBonus = (nextCombo - 1) * ARENA_BALANCE.COMBO_BONUS_PER_HIT;

            updatedPlayers[ownerIdx] = {
              ...owner,
              combo: nextCombo,
              bestCombo: Math.max(owner.bestCombo || 0, nextCombo),
              lastHitAt: now,
              score: owner.score + comboBonus,
              energy: Math.min(owner.maxEnergy, owner.energy + ARENA_BALANCE.COMBO_ENERGY_RECOVERY),
            };
          }

          if (modified.health === 0) {
            modified.alive = false;
            modified.respawnAt = now + ARENA_BALANCE.RESPAWN_DELAY_MS;
            modified.deaths += 1;
            modified.streak = 0;
            modified.bounty = 0;

            const isLeaderTakedown = Boolean(target.bounty && target.bounty > 0);
            const ownerPlayer = updatedPlayers.find((p) => p.playerId === proj.ownerId);
            const isTrailingTakedown = Boolean(ownerPlayer && ownerPlayer.score <= (target.score || 100) * ARENA_BALANCE.COMEBACK.TRAILING_RATIO_THRESHOLD);
            const bountyAward = isLeaderTakedown
              ? (target.bounty || ARENA_BALANCE.BOUNTY_REWARD)
              : 0;
            const comebackBonus = (isLeaderTakedown && isTrailingTakedown)
              ? ARENA_BALANCE.COMEBACK.TRAILING_LEADER_TAKEDOWN_BONUS
              : 0;

            events.push({
              id: `ko-blast-${target.playerId}-${now}`,
              type: 'ko',
              actorId: proj.ownerId,
              targetId: target.playerId,
              data: { bountyClaimed: bountyAward, comebackBonus, isComeback: isTrailingTakedown },
              timestamp: now,
            });
            popups.push({
              id: `pop-ko-${target.playerId}-${now}`,
              text: isTrailingTakedown ? '👑 BOUNTY COMEBACK!' : '💀 KO!',
              x: target.x,
              y: target.y - 35,
              color: isTrailingTakedown ? '#fbbf24' : '#f43f5e',
              createdAt: now,
              durationMs: 1200,
            });

            // Award score & streak to owner
            if (ownerIdx !== -1) {
              const owner = updatedPlayers[ownerIdx];
              const streak = (owner.streak || 0) + 1;
              const streakBonus = (streak - 1) * ARENA_BALANCE.STREAK_BONUS_KO;

              updatedPlayers[ownerIdx] = {
                ...owner,
                score: owner.score + ARENA_BALANCE.SCORE_KO + bountyAward + comebackBonus + streakBonus,
                kills: owner.kills + 1,
                streak,
                maxStreak: Math.max(owner.maxStreak || 0, streak),
                bounty:
                  streak >= ARENA_BALANCE.BOUNTY_STREAK_THRESHOLD
                    ? ARENA_BALANCE.BOUNTY_REWARD
                    : owner.bounty,
              };
            }
          }
        }

        updatedPlayers[i] = modified;
        break;
      }
    }

    if (!hitPlayer) {
      remainingProjectiles.push({
        ...proj,
        x: nextX,
        y: nextY,
      });
    }
  }

  return { remainingProjectiles, updatedPlayers, events, popups };
}

/**
 * Updates power-up items: respawns, collection and buff assignments
 * Supports both (items, players) and (players, items) invocation patterns.
 */
export function updateItemPickups(
  arg1: any[],
  arg2: any[],
  now: number = Date.now()
): { updatedItems: ArenaItem[]; updatedPlayers: ArenaPlayer[]; events: ArenaEvent[]; popups: DamagePopup[] } {
  const isArg1Players = arg1.length > 0 && ('playerId' in arg1[0] || 'health' in arg1[0]);
  const players: ArenaPlayer[] = isArg1Players ? (arg1 as ArenaPlayer[]) : (arg2 as ArenaPlayer[]);
  const items: ArenaItem[] = isArg1Players ? (arg2 as ArenaItem[]) : (arg1 as ArenaItem[]);

  const events: ArenaEvent[] = [];
  const popups: DamagePopup[] = [];
  let updatedPlayers = [...players];

  const updatedItems = items.map((item) => {
    let currentItem = { ...item };

    // Respawn inactive items if timer expired
    const wasInactive = !currentItem.isActive;
    if (wasInactive && now - currentItem.spawnedAt >= currentItem.respawnTimeMs) {
      currentItem.isActive = true;
      currentItem.spawnedAt = now;
      return currentItem;
    }

    if (!currentItem.isActive) return currentItem;

    // Check collision with any alive player
    for (let i = 0; i < updatedPlayers.length; i++) {
      const p = updatedPlayers[i];
      if (!p.alive) continue;

      const dist = Math.hypot(p.x - currentItem.x, p.y - currentItem.y);
      if (dist <= currentItem.radius + ARENA_BALANCE.PLAYER_RADIUS) {
        currentItem.isActive = false;
        currentItem.spawnedAt = now;

        let modPlayer = {
          ...p,
          score: p.score + ARENA_BALANCE.SCORE_ITEM_PICKUP,
          itemsCollected: (p.itemsCollected || 0) + 1,
        };

        let popupText = '';
        let popupColor = '#38bdf8';

        if (currentItem.type === 'heal') {
          modPlayer.health = Math.min(modPlayer.maxHealth, modPlayer.health + ARENA_BALANCE.HEAL_AMOUNT);
          popupText = `+${ARENA_BALANCE.HEAL_AMOUNT} HP`;
          popupColor = '#10b981';
        } else if (currentItem.type === 'energy') {
          modPlayer.energy = Math.min(modPlayer.maxEnergy, modPlayer.energy + ARENA_BALANCE.ENERGY_REFILL_AMOUNT);
          popupText = `+${ARENA_BALANCE.ENERGY_REFILL_AMOUNT} ENERGY`;
          popupColor = '#38bdf8';
        } else if (currentItem.type === 'speed') {
          modPlayer.speedBuffUntil = now + ARENA_BALANCE.SPEED_BUFF_DURATION_MS;
          popupText = '⚡ SPEED BOOST!';
          popupColor = '#fbbf24';
        } else if (currentItem.type === 'power') {
          modPlayer.powerBuffUntil = now + ARENA_BALANCE.POWER_BUFF_DURATION_MS;
          popupText = '🔥 1.5x DAMAGE!';
          popupColor = '#f97316';
        } else if (currentItem.type === 'shield') {
          modPlayer.shieldActive = true;
          modPlayer.shieldUntil = now + ARENA_BALANCE.SHIELD_DURATION_MS;
          popupText = '🛡️ SHIELD UP!';
          popupColor = '#06b6d4';
        }

        events.push({
          id: `item-${p.playerId}-${currentItem.id}-${now}`,
          type: 'item_pickup',
          actorId: p.playerId,
          data: { type: currentItem.type },
          timestamp: now,
        });

        popups.push({
          id: `pop-item-${p.playerId}-${now}`,
          text: popupText,
          x: p.x,
          y: p.y - 30,
          color: popupColor,
          createdAt: now,
          durationMs: 1000,
        });

        updatedPlayers[i] = modPlayer;
        break;
      }
    }

    return currentItem;
  });

  return { updatedItems, updatedPlayers, events, popups };
}

/**
 * Handles player respawn timers and safest spawn selection
 */
export function handlePlayerRespawns(
  players: ArenaPlayer[],
  map: ArenaMap,
  now: number = Date.now(),
  dangerZone?: ArenaDangerZone | ArenaDynamicEvent | null
): { updatedPlayers: ArenaPlayer[]; events: ArenaEvent[] } {
  const events: ArenaEvent[] = [];

  const updatedPlayers = players.map((p) => {
    if (!p.alive && p.respawnAt && now >= p.respawnAt) {
      const aliveOthers = players.filter((other) => other.playerId !== p.playerId && other.alive);
      const safePos = findSafestSpawn(map.spawnPositions, aliveOthers, map.hazards, dangerZone);
      const archetype = ARENA_ARCHETYPES[p.ability || 'dash_master'] || ARENA_ARCHETYPES.dash_master;

      events.push({
        id: `respawn-${p.playerId}-${now}`,
        type: 'respawn',
        actorId: p.playerId,
        timestamp: now,
      });

      return {
        ...p,
        alive: true,
        health: archetype.maxHealth,
        maxHealth: archetype.maxHealth,
        energy: archetype.maxEnergy,
        maxEnergy: archetype.maxEnergy,
        x: safePos.x,
        y: safePos.y,
        vx: 0,
        vy: 0,
        invulnerableUntil: now + ARENA_BALANCE.SPAWN_INVULNERABILITY_MS,
        respawnAt: undefined,
        shieldActive: false,
        shieldUntil: undefined,
        speedBuffUntil: undefined,
        powerBuffUntil: undefined,
        combo: 0,
      };
    }
    return p;
  });

  return { updatedPlayers, events };
}

/**
 * Calculates live sorted rankings based on Score, Kills, and lowest Deaths
 */
export function calculateArenaRankings(players: ArenaPlayer[]): ArenaPlayer[] {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.kills !== a.kills) return b.kills - a.kills;
    return a.deaths - b.deaths;
  });
}
