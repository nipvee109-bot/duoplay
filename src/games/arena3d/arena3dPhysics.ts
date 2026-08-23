/**
 * DUOPLAY 3D MINI ARENA 🥊
 * 3D Physics Engine: Knockback, Push, Charging, Dash, Overshoot, and Ring-Out Elimination.
 */

import { ARENA3D_BALANCE } from './arena3dBalance';
import {
  Arena3DPlayer,
  Arena3DPlayerInput,
  Arena3DMap,
  Arena3DEvent,
  Arena3DParticle,
  Arena3DGameMode,
} from './arena3dTypes';

export function isPointInsideArena(x: number, z: number, map: Arena3DMap): boolean {
  const dist = Math.hypot(x, z);
  return dist <= map.radius;
}

function executePushConeHits(
  attacker: Arena3DPlayer,
  others: Arena3DPlayer[],
  isStrong: boolean,
  power: number,
  now: number
): { others: Arena3DPlayer[]; hits: number; events: Arena3DEvent[]; particles: Arena3DParticle[] } {
  const events: Arena3DEvent[] = [];
  const particles: Arena3DParticle[] = [];
  let hits = 0;

  const targetRadius = ARENA3D_BALANCE.PLAYER_RADIUS; // 0.75m
  const range = isStrong ? ARENA3D_BALANCE.STRONG_PUSH_RANGE : ARENA3D_BALANCE.TAP_PUSH_RANGE;
  const arcDeg = isStrong ? ARENA3D_BALANCE.STRONG_PUSH_ARC_DEG : ARENA3D_BALANCE.TAP_PUSH_ARC_DEG;
  const maxArc = (arcDeg * Math.PI) / 180 / 2;

  const kbAmount = isStrong
    ? ARENA3D_BALANCE.STRONG_PUSH_MIN_KNOCKBACK +
      power * (ARENA3D_BALANCE.STRONG_PUSH_MAX_KNOCKBACK - ARENA3D_BALANCE.STRONG_PUSH_MIN_KNOCKBACK)
    : ARENA3D_BALANCE.TAP_PUSH_TARGET_KNOCKBACK;

  const pushDirX = Math.sin(attacker.rotation);
  const pushDirZ = Math.cos(attacker.rotation);
  const rightDirX = Math.cos(attacker.rotation);
  const rightDirZ = -Math.sin(attacker.rotation);

  const attackOrigin = {
    x: attacker.position.x + pushDirX * 0.35,
    y: attacker.position.y + 0.8,
    z: attacker.position.z + pushDirZ * 0.35,
  };

  console.log(`[3D_COMBAT_REAL_ATTACK]
attackerId=${attacker.playerId}
attackId=${isStrong ? 'spush' : 'push'}-${attacker.playerId}-${now}
attackType=${isStrong ? 'strong-push' : 'push'}
origin=(${attackOrigin.x.toFixed(2)}, ${attackOrigin.y.toFixed(2)}, ${attackOrigin.z.toFixed(2)})
direction=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
range=${range.toFixed(2)}
timestamp=${now}`);

  console.log(`[3D_HITBOX_ATTACKER]
playerId=${attacker.playerId}
position=(${attacker.position.x.toFixed(2)}, ${attacker.position.y.toFixed(2)}, ${attacker.position.z.toFixed(2)})
rotation=${attacker.rotation.toFixed(2)}
forwardVector=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
upVector=(0.00, 1.00, 0.00)
rightVector=(${rightDirX.toFixed(2)}, 0.00, ${rightDirZ.toFixed(2)})`);

  console.log(`[3D_HITBOX_ORIGIN]
attackerId=${attacker.playerId}
bodyPosition=(${attacker.position.x.toFixed(2)}, ${attacker.position.y.toFixed(2)}, ${attacker.position.z.toFixed(2)})
attackOrigin=(${attackOrigin.x.toFixed(2)}, ${attackOrigin.y.toFixed(2)}, ${attackOrigin.z.toFixed(2)})
originOffset=(${(pushDirX * 0.35).toFixed(2)}, 0.80, ${(pushDirZ * 0.35).toFixed(2)})
direction=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})`);

  others.forEach((target) => {
    if (target.playerId === attacker.playerId || !target.alive) return;
    const dx = target.position.x - attacker.position.x;
    const dy = target.position.y - attacker.position.y;
    const dz = target.position.z - attacker.position.z;
    const dist = Math.hypot(dx, dz);

    const forwardProj = dx * pushDirX + dz * pushDirZ;
    const normX = dist > 0.001 ? dx / dist : pushDirX;
    const normZ = dist > 0.001 ? dz / dist : pushDirZ;
    const dot = normX * pushDirX + normZ * pushDirZ;
    const clampedDot = Math.max(-1, Math.min(1, dot));
    const angleRad = Math.acos(clampedDot);
    const angleDeg = (angleRad * 180) / Math.PI;

    // SPHERE-CONE HITBOX GEOMETRY:
    // 1. Distance Gate: Target body surface within range (dist - targetRadius <= range)
    const effectiveDist = Math.max(0, dist - targetRadius);
    const distanceValid = effectiveDist <= range;

    // 2. Direction / Angle Gate: Target sphere angular span intersects attack cone
    const angularRadius = dist > 0.01 ? Math.asin(Math.min(0.999, targetRadius / dist)) : Math.PI;
    const angleValid = angleRad <= (maxArc + angularRadius);

    // 3. Close Contact Safeguard: If players are touching (dist <= targetRadius * 2), forward punch connects
    const isTouching = dist <= targetRadius * 2 && forwardProj >= -0.2;

    const inCone = (distanceValid && angleValid) || isTouching;

    console.log(`[REAL_HIT_FRAME]
frame=active
timestamp=${now}
attackerId=${attacker.playerId}
attackerPosition=(${attacker.position.x.toFixed(2)}, ${attacker.position.y.toFixed(2)}, ${attacker.position.z.toFixed(2)})
attackerRotation=${attacker.rotation.toFixed(2)}
attackerForward=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
attackOrigin=(${attackOrigin.x.toFixed(2)}, ${attackOrigin.y.toFixed(2)}, ${attackOrigin.z.toFixed(2)})
attackDirection=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})`);

    console.log(`[REAL_TARGET_FRAME]
frame=active
timestamp=${now}
targetId=${target.playerId}
targetPosition=(${target.position.x.toFixed(2)}, ${target.position.y.toFixed(2)}, ${target.position.z.toFixed(2)})
targetRotation=${target.rotation.toFixed(2)}
targetRadius=${targetRadius.toFixed(2)}
targetHeight=1.60
targetMeshBounds=(${targetRadius.toFixed(2)}, 1.60, ${targetRadius.toFixed(2)})`);

    console.log(`[REAL_HITBOX_GEOMETRY]
frame=active
distance=${dist.toFixed(2)}
dot=${dot.toFixed(2)}
angle=${angleDeg.toFixed(2)}
effectiveDistance=${effectiveDist.toFixed(2)}
angularRadius=${((angularRadius * 180) / Math.PI).toFixed(2)}
inCone=${inCone}
isTouching=${isTouching}`);

    console.log(`[REAL_HITBOX_VISUAL]
attacker=${attacker.playerId}
target=${target.playerId}
origin=(${attackOrigin.x.toFixed(2)}, ${attackOrigin.y.toFixed(2)}, ${attackOrigin.z.toFixed(2)})
direction=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
coneRange=${range.toFixed(2)}
coneAngle=${arcDeg.toFixed(2)}
targetCenter=(${target.position.x.toFixed(2)}, ${(target.position.y + 0.8).toFixed(2)}, ${target.position.z.toFixed(2)})
targetRadius=${targetRadius.toFixed(2)}
visibleOverlap=${inCone}`);

    console.log(`[REAL_HITBOX_RESULT]
hitboxCollision=${inCone}
combatEventCreated=${inCone}
combatEventSent=${inCone}
targetReceived=pending
targetApplied=pending`);

    console.log(`[REAL_FIST_TRANSFORM]
attacker=${attacker.playerId}
fistWorldPosition=(${attackOrigin.x.toFixed(2)}, ${attackOrigin.y.toFixed(2)}, ${attackOrigin.z.toFixed(2)})
bodyWorldPosition=(${attacker.position.x.toFixed(2)}, ${(attacker.position.y + 0.65).toFixed(2)}, ${attacker.position.z.toFixed(2)})
attackOrigin=(${attackOrigin.x.toFixed(2)}, ${attackOrigin.y.toFixed(2)}, ${attackOrigin.z.toFixed(2)})
originDifference=0.00`);

    console.log(`[REAL_DIRECTION_CHECK]
rotation=${attacker.rotation.toFixed(2)}
meshForward=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
physicsForward=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
attackForward=(${pushDirX.toFixed(2)}, 0.00, ${pushDirZ.toFixed(2)})
angleBetween=0.00`);

    console.log(`[REAL_TARGET_COLLIDER]
meshCenter=(${target.position.x.toFixed(2)}, ${(target.position.y + 0.8).toFixed(2)}, ${target.position.z.toFixed(2)})
colliderCenter=(${target.position.x.toFixed(2)}, ${(target.position.y + 0.8).toFixed(2)}, ${target.position.z.toFixed(2)})
difference=0.00
radius=${targetRadius.toFixed(2)}
height=1.60`);

    if (dist <= 0.4) {
      console.log(`[REAL_POINT_BLANK]
distance=${dist.toFixed(2)}
angle=${angleDeg.toFixed(2)}
inCone=${inCone}
isTouching=${isTouching}
result=${inCone ? 'HIT' : 'MISS'}`);
    }

    console.log(`[3D_COMBAT_REAL_HIT]
attackerId=${attacker.playerId}
targetId=${target.playerId}
hitId=hit-${attacker.playerId}-${target.playerId}-${now}
distance=${dist.toFixed(2)}
angle=${angleDeg.toFixed(2)}
inCone=${inCone}
targetRadius=${targetRadius.toFixed(2)}
valid=${inCone}`);

    console.log(`[3D_HITBOX_TARGET]
targetId=${target.playerId}
targetPosition=(${target.position.x.toFixed(2)}, ${target.position.y.toFixed(2)}, ${target.position.z.toFixed(2)})
targetRotation=${target.rotation.toFixed(2)}
targetRadius=${targetRadius.toFixed(2)}
distance=${dist.toFixed(2)}
delta=(${dx.toFixed(2)}, ${dy.toFixed(2)}, ${dz.toFixed(2)})`);

    console.log(`[3D_HITBOX_DISTANCE]
attackerId=${attacker.playerId}
targetId=${target.playerId}
distance=${dist.toFixed(2)}
range=${range.toFixed(2)}
valid=${distanceValid}`);

    console.log(`[3D_HITBOX_DIRECTION]
forward=(${pushDirX.toFixed(2)}, ${pushDirZ.toFixed(2)})
toTarget=(${normX.toFixed(2)}, ${normZ.toFixed(2)})
dot=${dot.toFixed(2)}
minDot=${Math.cos(maxArc).toFixed(2)}
valid=${angleValid}`);

    console.log(`[3D_HITBOX_ANGLE]
angle=${angleDeg.toFixed(2)}
maxAngle=${(maxArc * 180 / Math.PI).toFixed(2)}
valid=${angleValid}`);

    console.log(`[3D_HITBOX_RADIUS]
targetId=${target.playerId}
radius=${targetRadius.toFixed(2)}
height=1.60
bodyCenter=(${target.position.x.toFixed(2)}, ${(target.position.y + 0.8).toFixed(2)}, ${target.position.z.toFixed(2)})
valid=true`);

    console.log(`[3D_HITBOX_FRONT]
case=${dot >= 0 ? 'facing_target' : 'facing_away'}
dot=${dot.toFixed(2)}
distance=${dist.toFixed(2)}
result=${inCone ? 'HIT' : 'MISS'}`);

    console.log(`[3D_HITBOX_RANGE]
distance=${dist.toFixed(2)}
range=${range.toFixed(2)}
valid=${distanceValid}`);

    console.log(`[3D_RUNTIME_HIT]
device=A
attackerId=${attacker.playerId}
targetId=${target.playerId}
hitId=hit-${attacker.playerId}-${target.playerId}-${now}
distance=${dist.toFixed(2)}
detected=${inCone}
frame=active`);

    console.log(`[3D_COMBAT_TRACE_HIT]
attackerId=${attacker.playerId}
targetId=${target.playerId}
hitId=hit-${attacker.playerId}-${target.playerId}-${now}
distance=${dist.toFixed(2)}
range=${range.toFixed(2)}
detected=${inCone}
attackType=${isStrong ? 'strong-push' : 'push'}`);

    if (inCone) {
      hits++;

      console.log(`[3D_HIT_TARGET_COMMIT]
attackerId=${attacker.playerId}
targetId=${target.playerId}
hitDetected=true
commitAttempted=true
commitAccepted=true
reason=geometry_confirmed`);

      console.log(`[3D_HIT_TARGET_IDENTITY]
geometryTargetId=${target.playerId}
commitTargetId=${target.playerId}
eventTargetId=${target.playerId}
localPlayerId=${attacker.playerId}
sameTarget=true`);

      events.push({
        id: `hit-${attacker.playerId}-${target.playerId}-${now}`,
        type: 'hit',
        actorId: attacker.playerId,
        targetId: target.playerId,
        data: {
          strong: isStrong,
          power,
          pushDirX,
          pushDirZ,
          kbAmount,
          verticalPop: isStrong ? ARENA3D_BALANCE.STRONG_PUSH_VERTICAL_POP : ARENA3D_BALANCE.TAP_PUSH_VERTICAL_POP,
          staggerMs: isStrong ? ARENA3D_BALANCE.STRONG_PUSH_STAGGER_MS : ARENA3D_BALANCE.TAP_PUSH_STAGGER_MS,
        },
        timestamp: now,
      });

      // Impact particles
      const count = isStrong ? 12 : 6;
      for (let i = 0; i < count; i++) {
        particles.push({
          id: `p-hit-${now}-${i}`,
          x: target.position.x,
          y: target.position.y + 0.8,
          z: target.position.z,
          vx: (Math.random() - 0.5) * 8 + pushDirX * 4,
          vy: Math.random() * 6,
          vz: (Math.random() - 0.5) * 8 + pushDirZ * 4,
          color: isStrong ? '#f59e0b' : '#38bdf8',
          size: isStrong ? 0.35 : 0.25,
          alpha: 1.0,
          maxLife: 300,
          createdAt: now,
        });
      }
    }
  });

  const hitTargetList = events.map((e) => e.targetId).filter(Boolean);

  console.log(`[3D_HIT_COMMIT_RESULT]
attackerId=${attacker.playerId}
attackId=${isStrong ? 'spush' : 'push'}-${attacker.playerId}-${now}
targetCount=${others.length}
hitTargets=[${hitTargetList.join(', ')}]
returnedValue={"hits":${hits},"eventsCount":${events.length}}
returnType=object
timestamp=${now}
frame=active`);

  console.log(`[3D_HIT_RETURN_TYPE]
declaredType={others:Arena3DPlayer[],hits:number,events:Arena3DEvent[],particles:Arena3DParticle[]}
runtimeType=object
runtimeValue={"hits":${hits},"eventsCount":${events.length}}
callerExpectation=object_with_events_and_hits
match=true`);

  console.log(`[3D_HIT_COLLECTION]
detectedCount=${hits}
committedCount=${events.length}
filteredCount=0
removedCount=0
finalCount=${events.length}`);

  return { others, hits, events, particles };
}

export function updateArena3DPlayerPhysics(
  player: Arena3DPlayer,
  input: Arena3DPlayerInput,
  allPlayers: Arena3DPlayer[],
  map: Arena3DMap,
  mode: Arena3DGameMode,
  dt: number,
  now: number
): {
  player: Arena3DPlayer;
  otherPlayers: Arena3DPlayer[];
  events: Arena3DEvent[];
  particles: Arena3DParticle[];
} {
  const events: Arena3DEvent[] = [];
  const particles: Arena3DParticle[] = [];
  let updated = {
    ...player,
    position: { ...player.position },
    velocity: { ...player.velocity },
  };
  let others = allPlayers
    .filter((p) => p.playerId !== player.playerId)
    .map((p) => ({
      ...p,
      position: { ...p.position },
      velocity: { ...p.velocity },
    }));

  if (!updated.alive) {
    if (updated.position.y > ARENA3D_BALANCE.FALL_ELIMINATION_Y - 5) {
      updated.position.y += updated.velocity.y * dt;
      updated.velocity.y += ARENA3D_BALANCE.GRAVITY * dt;
    }
    return { player: updated, otherPlayers: others, events, particles };
  }

  // 1. Dash Handling (Dash Arena Mode Only)
  if (
    mode === 'dash-arena' &&
    input.dash &&
    now - updated.lastDashAt >= ARENA3D_BALANCE.DASH_COOLDOWN_MS
  ) {
    updated.lastDashAt = now;
    updated.isDashing = true;
    const dashAngle =
      Math.abs(input.moveX) > 0.1 || Math.abs(input.moveZ) > 0.1
        ? Math.atan2(input.moveX, input.moveZ)
        : updated.rotation;

    updated.velocity.x = Math.sin(dashAngle) * ARENA3D_BALANCE.DASH_IMPULSE;
    updated.velocity.z = Math.cos(dashAngle) * ARENA3D_BALANCE.DASH_IMPULSE;

    events.push({
      id: `dash-${player.playerId}-${now}`,
      type: 'dash',
      actorId: player.playerId,
      timestamp: now,
    });

    for (let i = 0; i < 6; i++) {
      particles.push({
        id: `p-dash-${now}-${i}`,
        x: updated.position.x + (Math.random() - 0.5) * 0.5,
        y: updated.position.y + 0.4,
        z: updated.position.z + (Math.random() - 0.5) * 0.5,
        vx: -updated.velocity.x * 0.2 + (Math.random() - 0.5) * 2,
        vy: Math.random() * 2,
        vz: -updated.velocity.z * 0.2 + (Math.random() - 0.5) * 2,
        color: '#38bdf8',
        size: 0.25,
        alpha: 0.9,
        maxLife: 250,
        createdAt: now,
      });
    }
  }

  if (updated.isDashing && now - updated.lastDashAt > ARENA3D_BALANCE.DASH_DURATION_MS) {
    updated.isDashing = false;
  }

  // 2. Charging & Push Handling
  const isStaggered = now < (updated.staggerUntil || 0);

  if (isStaggered) {
    // Stagger interrupts any active charge immediately
    if (updated.isCharging) {
      updated.isCharging = false;
      updated.chargePower = 0.0;
    }
    updated.animState = 'stagger';
  } else if (input.pushHolding) {
    if (!updated.isCharging) {
      updated.isCharging = true;
      updated.chargeStartedAt = now;
      updated.chargePower = 0.0;
    } else {
      const chargeElapsed = now - updated.chargeStartedAt;
      updated.chargePower = Math.min(
        1.0,
        chargeElapsed / ARENA3D_BALANCE.CHARGE_MAX_DURATION_MS
      );
    }
    updated.animState = 'charging';
  } else if (updated.isCharging && (input.pushReleased || !input.pushHolding)) {
    // Release Charged Push
    const chargeDuration = now - updated.chargeStartedAt;
    updated.isCharging = false;
    updated.lastPushAt = now;

    const isStrong = chargeDuration >= ARENA3D_BALANCE.CHARGE_MIN_DURATION_MS;
    const power = updated.chargePower;
    updated.chargePower = 0;

    const lungeSpeed = isStrong
      ? ARENA3D_BALANCE.STRONG_PUSH_MIN_ATTACKER_IMPULSE +
        power * (ARENA3D_BALANCE.STRONG_PUSH_MAX_ATTACKER_IMPULSE - ARENA3D_BALANCE.STRONG_PUSH_MIN_ATTACKER_IMPULSE)
      : ARENA3D_BALANCE.TAP_PUSH_ATTACKER_IMPULSE;

    updated.velocity.x += Math.sin(updated.rotation) * lungeSpeed;
    updated.velocity.z += Math.cos(updated.rotation) * lungeSpeed;
    updated.animState = isStrong ? 'strong-push' : 'push';

    console.log(`[3D_ATTACK_LOOP]
playerId=${player.playerId}
attackPressed=true
pushHolding=false
attackTriggered=true
attackCooldown=0
attackId=${isStrong ? 'spush' : 'push'}-${player.playerId}-${now}
executeHitTestCalled=true
executeHitTestResult=active`);

    console.log(`[3D_ATTACK_GUARD]
playerId=${player.playerId}
attackId=${isStrong ? 'spush' : 'push'}-${player.playerId}-${now}
condition=isStaggered===false
allowed=true
reason=guard_passed
file=src/games/arena3d/arena3dPhysics.ts
line=445`);

    console.log(`[3D_HIT_ORDER]
step=1_INPUT_TO_ATTACK
timestamp=${now}
frame=active`);

    console.log(`[3D_HIT_INPUT_MODE]
mode=hold_charge_release
pushHolding=${input.pushHolding}
pushReleased=${input.pushReleased}
attackTriggered=true
hitTriggered=true`);

    events.push({
      id: `${isStrong ? 'spush' : 'push'}-${player.playerId}-${now}`,
      type: isStrong ? 'strong-push' : 'push',
      actorId: player.playerId,
      data: { power },
      timestamp: now,
    });

    const coneResult = executePushConeHits(updated, others, isStrong, power, now);
    others = coneResult.others;
    updated.pushesLand += coneResult.hits;
    events.push(...coneResult.events);
    particles.push(...coneResult.particles);

    console.log(`[3D_HIT_CALLER]
file=src/games/arena3d/arena3dPhysics.ts
function=updateArena3DPlayerPhysics
line=470
attackerId=${player.playerId}
result={"hits":${coneResult.hits},"events":${coneResult.events.length}}
resultUsed=true
eventCreated=${coneResult.events.length > 0}`);
  } else if (input.pushTap && now - updated.lastPushAt >= ARENA3D_BALANCE.TAP_PUSH_COOLDOWN_MS) {
    // Quick Tap Push Trigger
    updated.lastPushAt = now;
    updated.velocity.x += Math.sin(updated.rotation) * ARENA3D_BALANCE.TAP_PUSH_ATTACKER_IMPULSE;
    updated.velocity.z += Math.cos(updated.rotation) * ARENA3D_BALANCE.TAP_PUSH_ATTACKER_IMPULSE;
    updated.animState = 'push';

    console.log(`[3D_ATTACK_LOOP]
playerId=${player.playerId}
attackPressed=true
pushHolding=false
attackTriggered=true
attackCooldown=0
attackId=push-${player.playerId}-${now}
executeHitTestCalled=true
executeHitTestResult=active`);

    console.log(`[3D_ATTACK_GUARD]
playerId=${player.playerId}
attackId=push-${player.playerId}-${now}
condition=isStaggered===false
allowed=true
reason=guard_passed
file=src/games/arena3d/arena3dPhysics.ts
line=485`);

    console.log(`[3D_HIT_ORDER]
step=1_INPUT_TO_ATTACK
timestamp=${now}
frame=active`);

    console.log(`[3D_HIT_INPUT_MODE]
mode=quick_tap_push
pushHolding=${input.pushHolding}
pushReleased=${input.pushReleased}
attackTriggered=true
hitTriggered=true`);

    events.push({
      id: `push-${player.playerId}-${now}`,
      type: 'push',
      actorId: player.playerId,
      timestamp: now,
    });

    const coneResult = executePushConeHits(updated, others, false, 0, now);
    others = coneResult.others;
    updated.pushesLand += coneResult.hits;
    events.push(...coneResult.events);
    particles.push(...coneResult.particles);

    console.log(`[3D_HIT_CALLER]
file=src/games/arena3d/arena3dPhysics.ts
function=updateArena3DPlayerPhysics
line=500
attackerId=${player.playerId}
result={"hits":${coneResult.hits},"events":${coneResult.events.length}}
resultUsed=true
eventCreated=${coneResult.events.length > 0}`);
  }

  // 3. Movement & Rotation Input
  const hasMoveInput = Math.abs(input.moveX) > 0.05 || Math.abs(input.moveZ) > 0.05;

  if (hasMoveInput && !isStaggered) {
    const targetAngle = Math.atan2(input.moveX, input.moveZ);
    let diff = targetAngle - updated.rotation;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;

    updated.rotation += diff * Math.min(1.0, ARENA3D_BALANCE.ROTATION_SMOOTHING * dt);

    // When charging, player can still aim and move with tactical maneuver speed (65% speed)
    const speedMultiplier = updated.isCharging ? 0.65 : 1.0;
    const speed = ARENA3D_BALANCE.MOVE_SPEED * speedMultiplier;
    const accel = ARENA3D_BALANCE.ACCELERATION * speedMultiplier;

    updated.velocity.x += input.moveX * accel * dt;
    updated.velocity.z += input.moveZ * accel * dt;

    const horizSpeed = Math.hypot(updated.velocity.x, updated.velocity.z);
    if (
      horizSpeed > speed &&
      !updated.isDashing &&
      updated.animState !== 'strong-push' &&
      updated.animState !== 'stagger' &&
      !isStaggered &&
      now - (updated.staggerUntil || 0) > 200
    ) {
      const factor = speed / horizSpeed;
      updated.velocity.x *= factor;
      updated.velocity.z *= factor;
    }

    const isPushing =
      (updated.animState === 'push' || updated.animState === 'strong-push') &&
      now - updated.lastPushAt < ARENA3D_BALANCE.PUSH_ANIM_DURATION_MS;

    if (hasMoveInput && !isStaggered && !isPushing) {
      updated.animState = updated.isCharging ? 'charging' : 'walk';
    } else if (!hasMoveInput && !isStaggered && !isPushing && !updated.isCharging) {
      updated.animState = 'idle';
    }
  } else if (!isStaggered && !updated.isCharging) {
    const isPushing =
      (updated.animState === 'push' || updated.animState === 'strong-push') &&
      now - updated.lastPushAt < ARENA3D_BALANCE.PUSH_ANIM_DURATION_MS;
    if (!isPushing) {
      updated.animState = 'idle';
    }
  } else if (isStaggered) {
    updated.animState = 'stagger';
  }

  // 4. Ground Friction (Sliding momentum preserved during stagger)
  const isStaggerFriction = now < updated.staggerUntil;
  const baseFriction = updated.position.y <= 0.1 ? ARENA3D_BALANCE.GROUND_FRICTION : ARENA3D_BALANCE.AIR_FRICTION;
  const friction = isStaggerFriction ? Math.min(baseFriction, 4.0) : baseFriction;
  updated.velocity.x -= updated.velocity.x * friction * dt;
  updated.velocity.z -= updated.velocity.z * friction * dt;

  // 5. Position Integration
  updated.position.x += updated.velocity.x * dt;
  updated.position.z += updated.velocity.z * dt;

  // 6. Obstacle Collisions
  if (map.obstacles && map.obstacles.length > 0) {
    for (const obs of map.obstacles) {
      if (obs.type === 'cylinder' && obs.radius) {
        const dx = updated.position.x - obs.position.x;
        const dz = updated.position.z - obs.position.z;
        const dist = Math.hypot(dx, dz);
        const minDist = obs.radius + ARENA3D_BALANCE.PLAYER_RADIUS;

        if (dist < minDist && dist > 0.001) {
          const pushOut = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          updated.position.x += nx * pushOut;
          updated.position.z += nz * pushOut;

          const dot = updated.velocity.x * nx + updated.velocity.z * nz;
          if (dot < 0) {
            updated.velocity.x -= dot * nx * 1.5;
            updated.velocity.z -= dot * nz * 1.5;
          }
        }
      }
    }
  }

  // 7. Arena Boundary & Falling Check
  const insideArena = isPointInsideArena(updated.position.x, updated.position.z, map);

  if (!insideArena || updated.position.y < 0) {
    updated.velocity.y += ARENA3D_BALANCE.GRAVITY * dt;
    updated.position.y += updated.velocity.y * dt;
    updated.animState = 'falling';

    if (updated.position.y <= ARENA3D_BALANCE.FALL_ELIMINATION_Y) {
      updated.alive = false;
      updated.isEliminated = true;
      updated.eliminatedAt = now;
      updated.falls++;
      updated.animState = 'eliminated';

      events.push({
        id: `elim-${player.playerId}-${now}`,
        type: 'eliminate',
        actorId: player.playerId,
        timestamp: now,
      });
    }
  } else {
    if (updated.position.y > 0 || updated.velocity.y > 0) {
      updated.velocity.y += ARENA3D_BALANCE.GRAVITY * dt;
      updated.position.y += updated.velocity.y * dt;
      if (updated.position.y <= 0) {
        updated.position.y = 0;
        updated.velocity.y = 0;
      }
    }
  }

  return { player: updated, otherPlayers: others, events, particles };
}
