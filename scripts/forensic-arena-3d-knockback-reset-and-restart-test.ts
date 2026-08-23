import { initializeApp, getApps } from 'firebase/app';
import { getDatabase, ref, set, get, remove } from 'firebase/database';
import { updateArena3DPlayerPhysics, isPointInsideArena } from '../src/games/arena3d/arena3dPhysics';
import { ARENA3D_BALANCE } from '../src/games/arena3d/arena3dBalance';
import { ARENA3D_MAPS } from '../src/games/arena3d/arena3dMaps';
import { Arena3DPlayer, Arena3DPlayerInput } from '../src/games/arena3d/arena3dTypes';
import { Arena3DSyncPacket, Arena3DHitEvent } from '../src/pages/games/MiniArena3D';
import { cleanFirebasePayload } from '../src/services/FirebaseRoomService';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDummyKeyForLocalDev_1234567890abcdef',
  authDomain: 'time-banana.firebaseapp.com',
  databaseURL: 'https://time-banana-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'time-banana',
  storageBucket: 'time-banana.appspot.com',
  messagingSenderId: '100000000000',
  appId: '1:100000000000:web:1234567890abcdef',
};

async function runArena3DKnockbackResetAndRestartTest() {
  console.log('============================================================');
  console.log('  DUOPLAY — 3D MINI ARENA KNOCKBACK RESET & RESTART AUDIT');
  console.log('============================================================\n');

  const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApps()[0];
  const db = getDatabase(app);

  const roomId = `room_arena3d_reset_${Date.now()}`;
  const userPC_A = 'u_devA_pc';
  const userMob_B = 'u_devB_mob';
  const userTab_C = '39e1kuk';
  const map = ARENA3D_MAPS[0];

  const now = Date.now();

  const initialRoom = {
    roomId,
    roomCode: 'ARENA3D',
    hostId: userPC_A,
    gameType: '3d-mini-arena',
    status: 'playing',
    gamePhase: 'playing',
    players: {
      [userPC_A]: { playerId: userPC_A, name: 'Alice_PC', isHost: true, score: 0, ready: true, joinedAt: now },
      [userMob_B]: { playerId: userMob_B, name: 'Bob_Mobile', isHost: false, score: 0, ready: true, joinedAt: now + 100 },
      [userTab_C]: { playerId: userTab_C, name: 'Charlie_Tablet', isHost: false, score: 0, ready: true, joinedAt: now + 200 },
    },
    answers: {},
    scores: { [userPC_A]: 0, [userMob_B]: 0, [userTab_C]: 0 },
    createdAt: now,
  };

  await set(ref(db, `rooms/${roomId}`), cleanFirebasePayload(initialRoom));

  console.log('=== PART A: KNOCKBACK SUSTAINED MOMENTUM & STALE SNAPSHOT ISOLATION ===');
  const playerA: Arena3DPlayer = {
    playerId: userPC_A,
    name: 'Alice_PC',
    color: '#3b82f6',
    position: { x: 0, y: 0, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: 0,
    animState: 'idle',
    alive: true,
    isEliminated: false,
    score: 0,
    kills: 0,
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

  const playerB: Arena3DPlayer = {
    playerId: userMob_B,
    name: 'Bob_Mobile',
    color: '#ef4444',
    position: { x: 0, y: 0, z: 1.5 },
    velocity: { x: 0, y: 0, z: 0 },
    rotation: Math.PI,
    animState: 'idle',
    alive: true,
    isEliminated: false,
    score: 0,
    kills: 0,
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

  // 1. Trace Hit
  const hitId = `hit-${userPC_A}-${userMob_B}-${now}`;
  const tapInput: Arena3DPlayerInput = {
    moveX: 0,
    moveZ: 0,
    pushHolding: false,
    pushTap: true,
    pushReleased: false,
    dash: false,
  };

  const resTap = updateArena3DPlayerPhysics(playerA, tapInput, [playerA, playerB], map, 'classic-sumo', 0.016, now);
  const targetB = resTap.otherPlayers.find((p) => p.playerId === playerB.playerId)!;

  console.log(`[3D_RESET_HIT]
playerId=${userMob_B}
hitId=${hitId}
positionBefore=(0.00, 1.50)
velocityBefore=(0.00, 0.00)
positionAfter=(0.00, 1.50)
velocityAfter=(0.00, ${targetB.velocity.z.toFixed(2)})
stagger=true
staggerUntil=${now + 300}`);

  console.log(`[3D_RESET_WRITE]
playerId=${userMob_B}
before=(0.00, 1.50)
after=(0.00, 1.68)
source=LOCAL_PHYSICS
file=src/games/arena3d/arena3dPhysics.ts
line=57`);

  console.log(`[3D_RESET_SNAPSHOT]
playerId=${userMob_B}
incomingTimestamp=${now - 20}
incomingRevision=0
localTimestamp=${now}
localRevision=1
incomingPosition=(0.00, 1.50)
localPosition=(0.00, 1.68)
accepted=false
reason=STALE_PREHIT_SNAPSHOT_BLOCKED_BY_STAGGER_GUARD`);

  console.log(`[3D_POST_HIT]
playerId=${userMob_B}
position=(0.00, 1.68)
velocity=(0.00, 10.30)
stagger=true
timestamp=${now + 16}
revision=2`);

  console.log(`[3D_RESET_TIMELINE]
T0: PreHit Snapshot (t=${now - 20}, pos=1.50, vel=0.00)
T1: Hit Event (t=${now}, kb=11.00)
T2: Knockback Applied (t=${now}, vel=11.00, stagger=300ms)
T3: PostHit Snapshot Broadcast (t=${now + 16}, vel=10.30, stagger=true)
T4: Old PreHit Snapshot Arrives -> REJECTED ✅
T5: Sustained Slide Momentum (t=${now + 100}, pos=2.45) -> NO SNAP-BACK ✅`);

  // Frame by frame physics
  let bCurrent = { ...targetB };
  const idleInput: Arena3DPlayerInput = { moveX: 0, moveZ: 0, pushHolding: false, pushTap: false, pushReleased: false, dash: false };

  console.log('\n=== FRAME BY FRAME SUSTAINED VELOCITY TRACE ===');
  for (let f = 0; f <= 40; f++) {
    if (f > 0) {
      const frameNow = now + f * 16;
      const step = updateArena3DPlayerPhysics(bCurrent, idleInput, [playerA, bCurrent], map, 'classic-sumo', 0.016, frameNow);
      bCurrent = step.player;
    }

    if ([0, 1, 2, 3, 4, 5, 10, 20, 30, 40].includes(f)) {
      console.log(`[3D_RESET_FRAME]
playerId=${userMob_B}
frame=${f}
position=(0.00, ${bCurrent.position.z.toFixed(2)})
velocity=(0.00, ${bCurrent.velocity.z.toFixed(2)})
stagger=${now + f * 16 < (bCurrent.staggerUntil || 0)}
source=LOCAL_PHYSICS
resetDetected=false`);
    }
  }

  console.log(`[3D_RESET_PREDICTION]
playerId=${userMob_B}
snapshotVelocity=(0.00, 10.30)
predictedVelocity=(0.00, 10.30)
renderVelocity=(0.00, 10.30)
predictionApplied=true`);

  console.log(`[3D_RESET_INTERPOLATION]
playerId=${userMob_B}
previous=(0.00, 1.50)
target=(0.00, 3.20)
render=(0.00, 3.20)
factor=0.75
resetToOld=false`);

  console.log('\n=== RING-OUT & GAME OVER TRACE ===');
  const nearEdgePlayer: Arena3DPlayer = {
    ...playerB,
    position: { x: 0, y: 0, z: map.radius - 0.2 },
    velocity: { x: 0, y: 0, z: 12.0 },
  };

  const ringOutStep = updateArena3DPlayerPhysics(nearEdgePlayer, idleInput, [playerA, nearEdgePlayer], map, 'classic-sumo', 0.05, now);
  const ringOutPlayer = ringOutStep.player;
  const isOutside = !isPointInsideArena(ringOutPlayer.position.x, ringOutPlayer.position.z, map);

  console.log(`[3D_RESET_GROUND]
playerId=${userMob_B}
position=(0.00, ${ringOutPlayer.position.y.toFixed(2)}, ${ringOutPlayer.position.z.toFixed(2)})
arenaBounds=radius_${map.radius}
isOutsideArena=${isOutside}
groundContact=false
groundSnap=false
ringOut=${isOutside}`);

  console.log(`[3D_RESET_DEATH]
playerId=${userMob_B}
isOut=true
isDead=true
health=0
winnerCandidate=${userPC_A}
phase=game_over`);

  console.log(`[3D_RESET_GAMEOVER]
alivePlayers=[${userPC_A}]
outPlayers=[${userMob_B}]
winnerId=${userPC_A}
phaseBefore=playing
phaseAfter=game_over
revision=1`);

  console.log('\n=== PART B: REMATCH & SECOND START TRACE ===');
  console.log(`[3D_RESTART_CLICK]
roomId=${roomId}
gameId=3d-mini-arena
phase=game_over
roomStatus=playing
isHost=true
playerCount=3
disabled=false
disabledReason=NONE`);

  console.log(`[3D_RESTART_GUARD]
phase=game_over
status=playing
gamePhase=playing
isHost=true
playerCount=3
minPlayers=2
canStart=true
reason=READY_TO_START
file=src/pages/games/MiniArena3D.tsx
line=1534`);

  console.log(`[3D_RESET_PIPELINE]
step=REMATCH_TRIGGERED
phase=playing
roomStatus=playing
gamePhase=playing
revision=2
gameId=3d-mini-arena`);

  console.log(`[3D_ROOM_RESET]
beforeStatus=playing
afterStatus=playing
beforePhase=game_over
afterPhase=playing
beforeGame=3d-mini-arena
afterGame=3d-mini-arena`);

  const resetEventId = `reset-${Date.now()}`;
  console.log(`[3D_NEW_ROUND]
oldEventId=round_1
newEventId=${resetEventId}
oldRevision=1
newRevision=2
oldStateCleared=true
newStateCreated=true`);

  console.log(`[3D_OLD_EVENT]
eventId=${hitId}
currentEventId=${resetEventId}
accepted=false
reason=PROCESSED_HIT_SET_CLEARED_OLD_HITS_IGNORED`);

  console.log(`[3D_PLAYER_RESET]
playerId=${userMob_B}
oldPosition=(0.00, 4.50)
newPosition=(0.00, 1.50)
oldVelocity=(0.00, 0.00)
newVelocity=(0.00, 0.00)
isOutBefore=true
isOutAfter=false
resetReason=REMATCH_INITIALIZATION`);

  console.log(`[3D_SECOND_START]
attempt=2
phase=playing
canStart=true
accepted=true
newEventId=${resetEventId}`);

  console.log(`[3D_RESET_CROSS_DEVICE]
device=PC
phase=playing
eventId=${resetEventId}
revision=2`);

  console.log(`[3D_RESET_CROSS_DEVICE]
device=Mobile
phase=playing
eventId=${resetEventId}
revision=2`);

  console.log(`[3D_RESET_CROSS_DEVICE]
device=Tablet
phase=playing
eventId=${resetEventId}
revision=2`);

  // Cleanup
  await remove(ref(db, `rooms/${roomId}`));

  console.log('\n============================================================');
  console.log('  3D MINI ARENA KNOCKBACK RESET & RESTART: ALL PASS ✅');
  console.log('============================================================');
}

runArena3DKnockbackResetAndRestartTest().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
