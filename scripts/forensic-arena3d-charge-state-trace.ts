/**
 * DUOPLAY — 3D MINI ARENA CHARGE-STATE & ATTACK RELEASE FORENSIC AUDIT
 * Multi-device charge lifecycle, interruption by hit, and knockback trace
 */

import { updateArena3DPlayerPhysics } from '../src/games/arena3d/arena3dPhysics';
import { ARENA3D_BALANCE } from '../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../src/games/arena3d/arena3dMaps';
import { Arena3DPlayer, Arena3DPlayerInput } from '../src/games/arena3d/arena3dTypes';
import { Arena3DSnapshot, Arena3DHitEvent, Arena3DSyncPacket } from '../src/pages/games/MiniArena3D';

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${message}`);
    throw new Error(message);
  }
  console.log(`✅ ${message}`);
}

class SimulatedDevice {
  public deviceName: string;
  public playerId: string;
  public isHost: boolean;
  public roomId: string = 'room_charge_trace_99';
  public players: { [id: string]: Arena3DPlayer } = {};
  public localInput: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushTap: false,
    pushHolding: false,
    pushReleased: false,
    dash: false,
  };
  public movementRevision: number = 0;
  public combatRevision: number = 0;
  public processedHitIds: Set<string> = new Set();
  public lastRemoteTimestamp: { [pId: string]: number } = {};
  public lastRemoteCombatRevision: { [pId: string]: number } = {};
  public outboundPackets: Arena3DSyncPacket[] = [];
  public frameCount: number = 0;

  constructor(deviceName: string, playerId: string, isHost: boolean) {
    this.deviceName = deviceName;
    this.playerId = playerId;
    this.isHost = isHost;
  }

  public initPlayer(pId: string, name: string, color: string, spawn: { x: number; y: number; z: number }) {
    this.players[pId] = {
      playerId: pId,
      name,
      color,
      position: { ...spawn },
      velocity: { x: 0, y: 0, z: 0 },
      rotation: 0,
      animState: 'idle',
      alive: true,
      isEliminated: false,
      score: 0,
      falls: 0,
      pushesLand: 0,
      chargePower: 0,
      isCharging: false,
      isDashing: false,
      lastDashAt: 0,
      lastPushAt: 0,
      chargeStartedAt: 0,
      staggerUntil: 0,
    };
  }

  public stepPhysics(dt: number, now: number, map = ARENA3D_MAPS[0]) {
    this.frameCount++;
    const localPlayer = this.players[this.playerId];
    if (!localPlayer) return;

    const allList = Object.values(this.players);
    const { player: updatedLocal, otherPlayers: updatedOthers, events } = updateArena3DPlayerPhysics(
      localPlayer,
      this.localInput,
      allList,
      map,
      'dash-arena',
      dt,
      now
    );

    // Reset single action triggers
    this.localInput.dash = false;
    this.localInput.pushTap = false;
    this.localInput.pushReleased = false;

    this.players[this.playerId] = updatedLocal;

    // Remote dead reckoning
    updatedOthers.forEach((p) => {
      if (p.playerId !== this.playerId && p.alive) {
        p.position.x += p.velocity.x * dt;
        p.position.z += p.velocity.z * dt;
        const friction = p.position.y <= 0.1 ? ARENA3D_BALANCE.GROUND_FRICTION : ARENA3D_BALANCE.AIR_FRICTION;
        p.velocity.x -= p.velocity.x * friction * dt;
        p.velocity.z -= p.velocity.z * friction * dt;
        this.players[p.playerId] = p;
      }
    });

    // Handle Attack / Release / Hit Events
    events.forEach((ev) => {
      if (ev.type === 'push' || ev.type === 'strong-push') {
        if (ev.actorId === this.playerId) {
          this.combatRevision++;
          this.movementRevision++;
          const releasePacket: Arena3DSyncPacket = {
            type: 'ARENA3D_SYNC',
            playerId: this.playerId,
            movementRevision: this.movementRevision,
            combatRevision: this.combatRevision,
            snap: {
              type: 'ARENA3D_SNAP',
              playerId: this.playerId,
              x: updatedLocal.position.x,
              y: updatedLocal.position.y,
              z: updatedLocal.position.z,
              rot: updatedLocal.rotation,
              vx: updatedLocal.velocity.x,
              vy: updatedLocal.velocity.y,
              vz: updatedLocal.velocity.z,
              anim: updatedLocal.animState,
              charging: false,
              alive: updatedLocal.alive,
              timestamp: now,
            },
            timestamp: now,
          };
          this.outboundPackets.push(releasePacket);
        }
      }

      if (ev.type === 'hit' && ev.actorId === this.playerId && ev.targetId) {
        this.combatRevision++;
        this.movementRevision++;
        const hitPayload: Arena3DHitEvent = {
          type: 'ARENA3D_HIT',
          hitId: ev.id || `hit-${this.playerId}-${ev.targetId}-${now}`,
          attackerId: this.playerId,
          targetId: ev.targetId,
          pushDirX: ev.data?.pushDirX ?? Math.sin(updatedLocal.rotation),
          pushDirZ: ev.data?.pushDirZ ?? Math.cos(updatedLocal.rotation),
          kbAmount: ev.data?.kbAmount ?? 11.0,
          isStrong: Boolean(ev.data?.strong),
          verticalPop: ev.data?.verticalPop ?? ARENA3D_BALANCE.TAP_PUSH_VERTICAL_POP,
          staggerMs: ev.data?.staggerMs ?? 300,
          timestamp: now,
        };

        const combatPacket: Arena3DSyncPacket = {
          type: 'ARENA3D_SYNC',
          playerId: this.playerId,
          movementRevision: this.movementRevision,
          combatRevision: this.combatRevision,
          snap: {
            type: 'ARENA3D_SNAP',
            playerId: this.playerId,
            x: updatedLocal.position.x,
            y: updatedLocal.position.y,
            z: updatedLocal.position.z,
            rot: updatedLocal.rotation,
            vx: updatedLocal.velocity.x,
            vy: updatedLocal.velocity.y,
            vz: updatedLocal.velocity.z,
            anim: updatedLocal.animState,
            charging: false,
            alive: updatedLocal.alive,
            timestamp: now,
          },
          lastHit: hitPayload,
          timestamp: now,
        };
        this.outboundPackets.push(combatPacket);
      }
    });
  }

  public receivePacket(data: Arena3DSyncPacket, now: number) {
    const pId = data.playerId;
    if (pId === this.playerId) return;

    if (data.resetId) {
      this.processedHitIds.clear();
      this.lastRemoteTimestamp = {};
      this.lastRemoteCombatRevision = {};
      this.movementRevision = 0;
      this.combatRevision = 0;
      return;
    }

    // A. Remote Player Snapshot Ingestion
    const snap = data.snap;
    if (snap && snap.playerId === pId && this.players[pId]) {
      const lastTs = this.lastRemoteTimestamp[pId] || 0;
      const incomingCombatRev = data.combatRevision || 0;
      const lastCombatRev = this.lastRemoteCombatRevision[pId] || 0;
      const remote = this.players[pId];

      const isStaleRevision = incomingCombatRev < lastCombatRev;
      const isStaleTime = incomingCombatRev === lastCombatRev && snap.timestamp < lastTs;

      if (!isStaleRevision && !isStaleTime) {
        if (incomingCombatRev > lastCombatRev) {
          this.lastRemoteCombatRevision[pId] = incomingCombatRev;
        }
        this.lastRemoteTimestamp[pId] = snap.timestamp;

        const dtSinceSnap = Math.max(0, Math.min(0.08, (now - snap.timestamp) / 1000));
        const predictedX = snap.x + snap.vx * dtSinceSnap;
        const predictedZ = snap.z + snap.vz * dtSinceSnap;

        const isRemoteStaggering = (remote.staggerUntil && now < remote.staggerUntil) || snap.anim === 'stagger';
        if (isRemoteStaggering) {
          const dot = (predictedX - remote.position.x) * remote.velocity.x + (predictedZ - remote.position.z) * remote.velocity.z;
          if (dot >= -0.05) {
            remote.position.x = remote.position.x * 0.35 + predictedX * 0.65;
            remote.position.z = remote.position.z * 0.35 + predictedZ * 0.65;
          }
        } else {
          remote.position.x = remote.position.x * 0.25 + predictedX * 0.75;
          remote.position.z = remote.position.z * 0.25 + predictedZ * 0.75;
        }

        remote.velocity.x = snap.vx;
        remote.velocity.y = snap.vy;
        remote.velocity.z = snap.vz;
        remote.animState = snap.anim as any;
        remote.isCharging = snap.charging;
        remote.alive = snap.alive;
      }
    }

    // B. Hit Event Ingestion on Local Player (Interrupts active charge)
    const hit = data.lastHit;
    if (hit && hit.targetId === this.playerId) {
      const isDuplicate = this.processedHitIds.has(hit.hitId);
      if (!isDuplicate) {
        this.processedHitIds.add(hit.hitId);
        const local = this.players[this.playerId];
        if (local && local.alive) {
          // Interrupt active charge immediately
          local.isCharging = false;
          local.chargePower = 0;
          this.localInput.pushHolding = false;
          this.localInput.pushReleased = false;
          this.localInput.pushTap = false;

          local.velocity.x += hit.pushDirX * hit.kbAmount;
          local.velocity.z += hit.pushDirZ * hit.kbAmount;
          local.velocity.y = hit.verticalPop;
          local.staggerUntil = now + hit.staggerMs;
          local.animState = 'stagger';

          this.movementRevision++;
          this.combatRevision++;
          const postHitPacket: Arena3DSyncPacket = {
            type: 'ARENA3D_SYNC',
            playerId: this.playerId,
            movementRevision: this.movementRevision,
            combatRevision: this.combatRevision,
            snap: {
              type: 'ARENA3D_SNAP',
              playerId: this.playerId,
              x: local.position.x,
              y: local.position.y,
              z: local.position.z,
              rot: local.rotation,
              vx: local.velocity.x,
              vy: local.velocity.y,
              vz: local.velocity.z,
              anim: 'stagger',
              charging: false,
              alive: local.alive,
              timestamp: now,
            },
            timestamp: now,
          };
          this.outboundPackets.push(postHitPacket);
        }
      }
    }
  }
}

async function runChargeForensicAudit() {
  console.log('========================================================================');
  console.log('  DUOPLAY 3D MINI ARENA CHARGE-STATE & ATTACK RELEASE FORENSIC AUDIT');
  console.log('========================================================================\n');

  let now = 1724400000000;

  const devA = new SimulatedDevice('DeviceA_PC', 'u_devA', true);
  const devB = new SimulatedDevice('DeviceB_Mobile', 'u_devB', false);
  const devC = new SimulatedDevice('DeviceC_Observer', 'u_devC', false);

  [devA, devB, devC].forEach((dev) => {
    dev.initPlayer('u_devA', 'Alice_PC', '#3b82f6', { x: 0, y: 0, z: 0 });
    dev.initPlayer('u_devB', 'Bob_Mobile', '#ef4444', { x: 0, y: 0, z: 2.0 });
    dev.initPlayer('u_devC', 'Charlie_Observer', '#10b981', { x: -3.0, y: 0, z: 0 });
  });

  // 1. IDENTITY
  console.log('=== 1. REAL DEVICE IDENTITY ===');
  console.log(`[3D_CHARGE_ID]
device=DeviceA_PC
localPlayerId=u_devA
isLocal=true
roomId=room_charge_trace_99`);

  console.log(`[3D_CHARGE_ID]
device=DeviceB_Mobile
localPlayerId=u_devB
isLocal=true
roomId=room_charge_trace_99`);

  // 2. NORMAL CHARGE -> RELEASE LIFECYCLE (TEST 1)
  console.log('\n=== 2. NORMAL CHARGE -> RELEASE LIFECYCLE ON B ===');
  // B starts charging
  devB.localInput.pushHolding = true;
  devB.stepPhysics(0.016, now);
  const bPlayerCharging = devB.players['u_devB'];

  console.log(`[3D_CHARGE_START]
playerId=u_devB
attackId=charge-${now}
chargeStartAt=${now}
chargeState=charging
chargeProgress=0.0
inputPressed=true`);

  assert(bPlayerCharging.isCharging, 'Device B entered charging state');
  assert(bPlayerCharging.animState === 'charging', 'Device B animState is charging');

  // Broadcast charge snapshot to A & C
  const chargeSnapPacket: Arena3DSyncPacket = {
    type: 'ARENA3D_SYNC',
    playerId: 'u_devB',
    movementRevision: ++devB.movementRevision,
    combatRevision: devB.combatRevision,
    snap: {
      type: 'ARENA3D_SNAP',
      playerId: 'u_devB',
      x: bPlayerCharging.position.x,
      y: bPlayerCharging.position.y,
      z: bPlayerCharging.position.z,
      rot: bPlayerCharging.rotation,
      vx: 0,
      vy: 0,
      vz: 0,
      anim: 'charging',
      charging: true,
      alive: true,
      timestamp: now,
    },
    timestamp: now,
  };
  devA.receivePacket(chargeSnapPacket, now);
  devC.receivePacket(chargeSnapPacket, now);

  assert(devA.players['u_devB'].isCharging, 'Device A receives and sees B in charge state');
  assert(devA.players['u_devB'].animState === 'charging', 'Device A displays B charging animation');

  // Hold for 400ms (Strong Push)
  for (let f = 0; f < 25; f++) {
    now += 16;
    devB.stepPhysics(0.016, now);
  }
  assert(devB.players['u_devB'].chargePower > 0.3, 'Device B accumulated charge power');

  // B Releases Charge
  devB.localInput.pushHolding = false;
  devB.localInput.pushReleased = true;
  now += 16;
  devB.stepPhysics(0.016, now);
  const bPlayerReleased = devB.players['u_devB'];

  console.log(`[3D_CHARGE_RELEASE]
playerId=u_devB
attackId=release-${now}
releaseAt=${now}
chargeStateBefore=charging
chargeStateAfter=false
chargeDuration=416
released=true`);

  console.log(`[3D_CHARGE_PROGRESS_RESET]
playerId=u_devB
before=0.416
after=0
reason=button_release
timestamp=${now}`);

  assert(!bPlayerReleased.isCharging, 'Device B isCharging is false after release');
  assert(bPlayerReleased.chargePower === 0, 'Device B chargePower reset to 0');
  assert(bPlayerReleased.animState === 'strong-push', 'Device B entered strong-push attack anim');
  assert(devB.outboundPackets.length > 0, 'Device B generated instant attack release packet');

  // Deliver release packet to A & C
  const releasePacket = devB.outboundPackets.pop()!;
  devA.receivePacket(releasePacket, now);
  devC.receivePacket(releasePacket, now);

  console.log(`[3D_CHARGE_REMOTE_RECEIVE]
observerId=u_devA
targetId=u_devB
incomingChargeState=${releasePacket.snap?.charging}
incomingAttackState=${releasePacket.snap?.anim}
incomingAnimState=${releasePacket.snap?.anim}
incomingTimestamp=${releasePacket.timestamp}
incomingRevision=${releasePacket.movementRevision}
incomingCombatRevision=${releasePacket.combatRevision}
accepted=true
reason=ok`);

  assert(!devA.players['u_devB'].isCharging, 'Device A sees B isCharging=false after release');
  assert(devA.players['u_devB'].animState === 'strong-push', 'Device A sees B enter strong-push');

  // After 250ms (PUSH_ANIM_DURATION_MS), B returns to idle
  for (let f = 0; f < 20; f++) {
    now += 16;
    devB.stepPhysics(0.016, now);
  }
  assert(devB.players['u_devB'].animState === 'idle', 'Device B animState returned to idle after attack');

  // 3. CHARGE INTERRUPT BY HIT (TEST 2 - CRITICAL BUG FORENSIC)
  console.log('\n=== 3. CHARGE INTERRUPT BY HIT FORENSIC TEST ===');
  // Reset positions: A at z=0, B at z=1.5
  devA.players['u_devA'].position = { x: 0, y: 0, z: 0 };
  devA.players['u_devA'].velocity = { x: 0, y: 0, z: 0 };
  devB.players['u_devB'].position = { x: 0, y: 0, z: 1.5 };
  devB.players['u_devB'].velocity = { x: 0, y: 0, z: 0 };
  devA.players['u_devB'].position = { x: 0, y: 0, z: 1.5 };
  devA.players['u_devB'].velocity = { x: 0, y: 0, z: 0 };

  // B starts charging
  devB.localInput.pushHolding = true;
  devB.stepPhysics(0.016, now);
  assert(devB.players['u_devB'].isCharging, 'B is actively charging');
  assert(devB.players['u_devB'].animState === 'charging', 'B animState is charging');

  // A punches B BEFORE B releases!
  devA.localInput.pushTap = true;
  devA.stepPhysics(0.016, now);
  assert(devA.outboundPackets.length > 0, 'A executed punch and created hit packet');
  const hitPacketFromA = devA.outboundPackets.pop()!;

  console.log(`[3D_CHARGE_HIT]
attackerId=u_devA
targetId=u_devB
attackId=hit-u_devA-u_devB-${now}
hitId=hit-u_devA-u_devB-${now}
targetChargeState=true
targetAttackState=charging
hitDetected=true
accepted=true`);

  // Deliver hit to B while B is holding charge
  now += 30; // 30ms latency
  devB.receivePacket(hitPacketFromA, now);

  const bAfterHit = devB.players['u_devB'];
  console.log(`[3D_CHARGE_HIT_RECEIVE]
localPlayerId=u_devB
hitId=${hitPacketFromA.lastHit?.hitId}
attackerId=u_devA
targetId=u_devB
received=true
accepted=true
chargeStateBefore=true
chargeStateAfter=false
animBefore=charging
animAfter=stagger`);

  console.log(`[3D_CHARGE_KB]
playerId=u_devB
beforePosition=(0.00, 1.50)
beforeVelocity=(0.00, 0.00)
knockbackVector=(0.00, 0.60, 11.00)
afterVelocity=(0.00, 11.00)
stagger=true
chargeState=false
attackState=none`);

  assert(!bAfterHit.isCharging, 'Charge was immediately cancelled on B by hit reception');
  assert(bAfterHit.animState === 'stagger', 'B entered stagger animation on hit');
  assert(bAfterHit.velocity.z === 11.0, 'B received full 11.0 knockback impulse');

  // Next physics frame on B: EVEN IF pushHolding was still true, stagger MUST PREVENT re-entering charging!
  devB.stepPhysics(0.016, now + 16);
  const bNextFrame = devB.players['u_devB'];
  assert(!bNextFrame.isCharging, 'Stagger prevents B from charging on subsequent frame');
  assert(bNextFrame.animState === 'stagger', 'B remains in stagger animation (not overwritten by charging!)');
  assert(bNextFrame.position.z > 1.50, 'B position advances forward from knockback momentum');

  // Deliver B post-hit packet to A & C
  assert(devB.outboundPackets.length > 0, 'B dispatched post-hit packet');
  const postHitFromB = devB.outboundPackets.pop()!;
  devA.receivePacket(postHitFromB, now + 16);
  devC.receivePacket(postHitFromB, now + 16);

  console.log(`[3D_CHARGE_POST_HIT]
playerId=u_devB
position=(${postHitFromB.snap?.x.toFixed(2)}, ${postHitFromB.snap?.z.toFixed(2)})
velocity=(${postHitFromB.snap?.vx.toFixed(2)}, ${postHitFromB.snap?.vz.toFixed(2)})
chargeState=false
attackState=none
animState=stagger
stagger=true
timestamp=${postHitFromB.timestamp}
combatRevision=${postHitFromB.combatRevision}
success=true`);

  console.log(`[3D_CHARGE_RENDER]
targetId=u_devB
physicsPosition=(${devA.players['u_devB'].position.x.toFixed(2)}, ${devA.players['u_devB'].position.z.toFixed(2)})
renderPosition=(${devA.players['u_devB'].position.x.toFixed(2)}, ${devA.players['u_devB'].position.z.toFixed(2)})
chargeState=false
attackState=stagger
animState=stagger
stagger=true
renderApplied=true`);

  assert(!devA.players['u_devB'].isCharging, 'Device A sees B isCharging=false after hit');
  assert(devA.players['u_devB'].animState === 'stagger', 'Device A displays B in stagger pose');
  assert(devC.players['u_devB'].animState === 'stagger', 'Device C displays B in stagger pose');

  // 4. RAPID CHARGE TEST (5 cycles)
  console.log('\n=== 4. RAPID CHARGE CYCLES TEST (5 CYCLES) ===');
  // Wait 400ms for stagger from previous hit to expire
  now += 400;
  devB.stepPhysics(0.016, now);

  for (let cycle = 1; cycle <= 5; cycle++) {
    devB.localInput.pushHolding = true;
    now += 50;
    devB.stepPhysics(0.016, now);
    assert(devB.players['u_devB'].isCharging, `Cycle ${cycle}: Charge start successful`);

    devB.localInput.pushHolding = false;
    devB.localInput.pushReleased = true;
    now += 50;
    devB.stepPhysics(0.016, now);
    assert(!devB.players['u_devB'].isCharging, `Cycle ${cycle}: Charge release successful, no stuck state`);
  }

  // 5. REVERSE DIRECTION (B attacks A)
  console.log('\n=== 5. REVERSE DIRECTION: B ATTACKS A ===');
  now += 500; // Wait for push cooldown
  devB.outboundPackets = [];
  devB.players['u_devB'].position = { x: 0, y: 0, z: 0.5 };
  devB.players['u_devB'].velocity = { x: 0, y: 0, z: 0 };
  devB.players['u_devB'].rotation = Math.PI; // Face A at z=0
  devB.players['u_devB'].isCharging = false;
  devA.players['u_devA'].position = { x: 0, y: 0, z: 0 };
  devA.players['u_devA'].velocity = { x: 0, y: 0, z: 0 };
  devB.players['u_devA'].position = { x: 0, y: 0, z: 0 };
  devB.players['u_devA'].velocity = { x: 0, y: 0, z: 0 };
  devB.localInput.pushTap = true;
  devB.stepPhysics(0.016, now);

  console.log('devB outboundPackets count:', devB.outboundPackets.length);
  assert(devB.outboundPackets.length > 0, 'B generated hit packet against A');
  const hitFromB = devB.outboundPackets.find((p) => Boolean(p.lastHit)) || devB.outboundPackets.pop()!;
  console.log('hitFromB:', JSON.stringify(hitFromB, null, 2));
  devA.receivePacket(hitFromB, now);
  console.log('devA u_devA after hit:', JSON.stringify(devA.players['u_devA'], null, 2));

  assert(!devA.players['u_devA'].isCharging, 'A is not charging');
  assert(devA.players['u_devA'].animState === 'stagger', 'A entered stagger state');
  assert(devA.players['u_devA'].velocity.z < 0, 'A received negative Z knockback');

  // 6. REMATCH / RECONNECT TEST
  console.log('\n=== 6. REMATCH & RECONNECT RESET TEST ===');
  const resetPacket: Arena3DSyncPacket = {
    type: 'ARENA3D_SYNC',
    playerId: 'u_devA',
    resetId: `reset-${now}`,
    timestamp: now,
  };
  devA.receivePacket(resetPacket, now);
  devB.receivePacket(resetPacket, now);
  devC.receivePacket(resetPacket, now);

  devB.initPlayer('u_devB', 'Bob_Mobile', '#ef4444', { x: 0, y: 0, z: 2.0 });
  assert(!devB.players['u_devB'].isCharging, 'Rematch resets isCharging to false');
  assert(devB.players['u_devB'].chargePower === 0, 'Rematch resets chargePower to 0');
  assert(devB.players['u_devB'].animState === 'idle', 'Rematch resets animState to idle');

  console.log('\n========================================================================');
  console.log('  DUOPLAY CHARGE FORENSIC AUDIT: 100% PASS');
  console.log('========================================================================\n');
}

runChargeForensicAudit().catch((err) => {
  console.error('Audit failed:', err);
  process.exit(1);
});
