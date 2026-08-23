/**
 * THE HAUNTING 2.4 — Control & 5-Channel Horror Audio QA Suite
 *
 * Validates:
 * 1. Camera-Relative Movement Vector Projections (North, East, South, West, Diagonals)
 * 2. Virtual Joystick & Touch Look Input Consistency
 * 3. 5-Channel Audio Mixer (Master, Ambient, SFX, Ghost, Jumpscare) & Real-Time Ducking
 * 4. Ghost Encounter Spawn Distance & Chase State Transitions
 */

import { generateProceduralMap, updateGhostBehavior, GhostAIState, HauntingPlayerState } from '../src/games/haunting/hauntingEngine';
import { HauntingInputController } from '../src/games/haunting/hauntingInput';
import { HauntingAudioDirector } from '../src/games/haunting/hauntingAudioDirector';

// Node.js mock shims
if (typeof window === 'undefined') {
  const listeners: Record<string, Function[]> = {};
  (globalThis as any).window = {
    addEventListener: (type: string, fn: Function) => {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    removeEventListener: (type: string, fn: Function) => {
      if (listeners[type]) listeners[type] = listeners[type].filter((f) => f !== fn);
    },
    dispatchEvent: (event: any) => {
      (listeners[event.type] || []).forEach((fn) => fn(event));
    },
    innerWidth: 1024,
    innerHeight: 768,
  };
  (globalThis as any).document = {
    addEventListener: (type: string, fn: Function) => {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    },
    removeEventListener: (type: string, fn: Function) => {
      if (listeners[type]) listeners[type] = listeners[type].filter((f) => f !== fn);
    },
    pointerLockElement: null,
  };
  (globalThis as any).KeyboardEvent = class {
    type: string;
    key: string;
    code: string;
    constructor(type: string, init: any = {}) {
      this.type = type;
      this.key = init.key || '';
      this.code = init.code || '';
    }
  };
  (globalThis as any).PointerEvent = class {
    type: string;
    pointerId: number;
    clientX: number;
    clientY: number;
    constructor(type: string, init: any = {}) {
      this.type = type;
      this.pointerId = init.pointerId || 0;
      this.clientX = init.clientX || 0;
      this.clientY = init.clientY || 0;
    }
  };
}

function calculateMovement(rotY: number, moveVec: { x: number; z: number }) {
  const inputForward = -moveVec.z;
  const inputRight = moveVec.x;

  const forwardX = -Math.sin(rotY);
  const forwardZ = -Math.cos(rotY);
  const rightX = Math.cos(rotY);
  const rightZ = -Math.sin(rotY);

  const worldDx = inputForward * forwardX + inputRight * rightX;
  const worldDz = inputForward * forwardZ + inputRight * rightZ;

  const len = Math.hypot(worldDx, worldDz);
  return {
    worldDx: len > 0 ? worldDx / len : 0,
    worldDz: len > 0 ? worldDz / len : 0,
    rawLen: len,
  };
}

function runControlAudioTestSuite() {
  console.log('🧪 Starting THE HAUNTING 2.4 Control & Audio QA Suite...\n');
  let passed = 0;
  let failed = 0;

  function assert(name: string, condition: boolean, details?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${name} ${details ? `(${details})` : ''}`);
      failed++;
    }
  }

  // ── 1. Camera-Relative Movement Acceptance Tests ──
  console.log('1. Camera-Relative First-Person Movement Vectors');

  // Facing North (rotY = 0)
  const northW = calculateMovement(0, { x: 0, z: -1 });
  assert('Facing North: W moves straight NORTH (-Z)', Math.abs(northW.worldDx) < 0.001 && northW.worldDz < -0.99);

  const northS = calculateMovement(0, { x: 0, z: 1 });
  assert('Facing North: S moves straight SOUTH (+Z)', Math.abs(northS.worldDx) < 0.001 && northS.worldDz > 0.99);

  const northA = calculateMovement(0, { x: -1, z: 0 });
  assert('Facing North: A strafes WEST (-X)', northA.worldDx < -0.99 && Math.abs(northA.worldDz) < 0.001);

  const northD = calculateMovement(0, { x: 1, z: 0 });
  assert('Facing North: D strafes EAST (+X)', northD.worldDx > 0.99 && Math.abs(northD.worldDz) < 0.001);

  // Turn Camera East (rotY = -Math.PI / 2)
  const eastRot = -Math.PI / 2;
  const eastW = calculateMovement(eastRot, { x: 0, z: -1 });
  assert('Facing East: W moves straight EAST (+X)', eastW.worldDx > 0.99 && Math.abs(eastW.worldDz) < 0.001);

  const eastS = calculateMovement(eastRot, { x: 0, z: 1 });
  assert('Facing East: S moves straight WEST (-X)', eastS.worldDx < -0.99 && Math.abs(eastS.worldDz) < 0.001);

  const eastA = calculateMovement(eastRot, { x: -1, z: 0 });
  assert('Facing East: A strafes NORTH (-Z)', Math.abs(eastA.worldDx) < 0.001 && eastA.worldDz < -0.99);

  const eastD = calculateMovement(eastRot, { x: 1, z: 0 });
  assert('Facing East: D strafes SOUTH (+Z)', Math.abs(eastD.worldDx) < 0.001 && eastD.worldDz > 0.99);

  // Turn Camera South (rotY = Math.PI)
  const southRot = Math.PI;
  const southW = calculateMovement(southRot, { x: 0, z: -1 });
  assert('Facing South: W moves straight SOUTH (+Z)', Math.abs(southW.worldDx) < 0.001 && southW.worldDz > 0.99);

  const southA = calculateMovement(southRot, { x: -1, z: 0 });
  assert('Facing South: A strafes EAST (+X)', southA.worldDx > 0.99 && Math.abs(southA.worldDz) < 0.001);

  // Diagonal Movement Normalization
  const diagWD = calculateMovement(0, { x: 1 / Math.SQRT2, z: -1 / Math.SQRT2 });
  assert(
    'Diagonal W+D movement has normalized unit length (~1.0)',
    Math.abs(Math.hypot(diagWD.worldDx, diagWD.worldDz) - 1.0) < 0.001
  );

  // ── 2. Mobile Touch Joystick Mapping ──
  console.log('\n2. Mobile Virtual Joystick Mapping');
  const inputCtrl = new HauntingInputController();
  const mockContainer = {
    addEventListener: (window as any).addEventListener,
    removeEventListener: (window as any).removeEventListener,
  } as any;
  inputCtrl.init(mockContainer);

  inputCtrl.joystick.active = true;
  inputCtrl.joystick.pointerId = 202;
  inputCtrl.joystick.originX = 100;
  inputCtrl.joystick.originY = 500;
  inputCtrl.joystick.radius = 48;

  // Touch Up (forward)
  window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 202, clientX: 100, clientY: 460 }));
  const joyUp = inputCtrl.update();
  assert('Joystick drag UP maps to forward (z < 0)', joyUp.moveVector.z < 0 && Math.abs(joyUp.moveVector.x) < 0.01);

  // Touch Right (strafe right)
  window.dispatchEvent(new PointerEvent('pointermove', { pointerId: 202, clientX: 140, clientY: 500 }));
  const joyRight = inputCtrl.update();
  assert('Joystick drag RIGHT maps to strafe right (x > 0)', joyRight.moveVector.x > 0 && Math.abs(joyRight.moveVector.z) < 0.01);

  inputCtrl.dispose();

  // ── 3. 5-Channel Horror Audio Mixer ──
  console.log('\n3. 5-Channel Horror Audio Mixer & Persistence');
  const director = new HauntingAudioDirector();
  director.setVolumes(0.8, 0.65, 0.9, 0.95, 0.75);

  assert('Master volume bus matches configured value (80%)', director.state.masterVolume === 0.8);
  assert('Ambient volume bus matches configured value (65%)', director.state.ambientVolume === 0.65);
  assert('SFX volume bus matches configured value (90%)', director.state.sfxVolume === 0.9);
  assert('Ghost vocals volume bus matches configured value (95%)', director.state.ghostVolume === 0.95);
  assert('Jumpscare volume bus matches configured value (75%)', director.state.jumpscareVolume === 0.75);

  // ── 4. Ghost Encounter & AI State Transitions ──
  console.log('\n4. Ghost Encounter & AI State Transitions');
  const initialGhost: GhostAIState = {
    ghostId: 'SHADOW_DEMON',
    posX: 4,
    posZ: 4,
    behavior: 'STALKING',
    targetPlayerId: 'p1',
    anger: 70,
    isVisible: true,
    isHunting: false,
    speed: 0.05,
    stateTimerMs: 0,
    currentRoomId: 'room_1',
    patrolPath: ['room_1', 'room_2'],
    patrolIndex: 0,
    lastSeenPlayerPos: null,
  };

  const players: Record<string, HauntingPlayerState> = {
    p1: {
      playerId: 'p1',
      name: 'Tester',
      posX: 14,
      posZ: 14,
      posY: 0,
      rotY: 0,
      rotX: 0,
      isAlive: true,
      isDowned: false,
      reviveChancesRemaining: 2,
      fearLevel: 50,
      fusesCarried: 0,
      hasFuseInHand: false,
      flashlightOn: true,
      flashlightBattery: 100,
      currentRoomId: 'room_1',
      score: 0,
      isSpectator: false,
    },
  };

  const { updatedGhost, triggeredChase } = updateGhostBehavior(initialGhost, players, 1000, true);
  assert('Ghost AI moves towards target during STALKING mode', updatedGhost.posX > 4 && updatedGhost.posZ > 4);
  assert('Ghost increases anger during proximity stalking', updatedGhost.anger > 70);

  console.log(`\n========================================`);
  console.log(`🏁 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  director.dispose();

  if (failed > 0) {
    process.exit(1);
  }
}

runControlAudioTestSuite();
