/**
 * THE HAUNTING 2.3 — Unified Platform Input System
 *
 * Provides a single unified input layer across Desktop (Keyboard + Mouse Look + PointerLock)
 * and Mobile/Tablet (Virtual Joystick on bottom-left, Touch Drag Look on right, Large Action Buttons).
 */

export interface InputVector {
  x: number; // Left (-1) to Right (+1)
  z: number; // Forward (-1) to Backward (+1)
}

export interface LookDelta {
  rotY: number; // Yaw delta (radians)
  rotX: number; // Pitch delta (radians)
}

export interface PlatformInputState {
  moveVector: InputVector;
  lookDelta: LookDelta;
  isSprinting: boolean;
  interactRequested: boolean;
  flashlightRequested: boolean;
}

export interface JoystickData {
  active: boolean;
  pointerId: number | null;
  originX: number;
  originY: number;
  currentX: number;
  currentY: number;
  radius: number;
}

export class HauntingInputController {
  public state: PlatformInputState = {
    moveVector: { x: 0, z: 0 },
    lookDelta: { rotY: 0, rotX: 0 },
    isSprinting: false,
    interactRequested: false,
    flashlightRequested: false,
  };

  // PC Keyboard & Mouse
  private keysDown: Set<string> = new Set();
  private mouseSensitivity = 0.0024;
  private touchSensitivity = 0.0042;
  private isPointerLocked = false;

  // Mobile Touch Controls
  public joystick: JoystickData = {
    active: false,
    pointerId: null,
    originX: 0,
    originY: 0,
    currentX: 0,
    currentY: 0,
    radius: 48,
  };

  private lookPointerId: number | null = null;
  private lastLookPos = { x: 0, y: 0 };
  private containerElement: HTMLElement | null = null;

  constructor() {}

  public init(container: HTMLElement) {
    this.containerElement = container;
    this.attachEventListeners();
  }

  public setSensitivity(multiplier: number) {
    this.mouseSensitivity = 0.0024 * multiplier;
    this.touchSensitivity = 0.0042 * multiplier;
  }

  // ─── Event Listeners ─────────────────────────────────────────────────────────

  private attachEventListeners() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('mousemove', this.handleMouseMove);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    }

    if (this.containerElement && typeof window !== 'undefined') {
      this.containerElement.addEventListener('pointerdown', this.handlePointerDown);
      window.addEventListener('pointermove', this.handlePointerMove);
      window.addEventListener('pointerup', this.handlePointerUp);
      window.addEventListener('pointercancel', this.handlePointerUp);
    }
  }

  // ─── PC Keyboard ─────────────────────────────────────────────────────────────

  private handleKeyDown = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const code = e.code;
    this.keysDown.add(key);
    this.keysDown.add(code);

    if (code === 'KeyE' || key === 'e' || code === 'Space') {
      this.state.interactRequested = true;
    }
    if (code === 'KeyF' || key === 'f') {
      this.state.flashlightRequested = true;
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
      this.state.isSprinting = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    const code = e.code;
    this.keysDown.delete(key);
    this.keysDown.delete(code);

    if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
      this.state.isSprinting = false;
    }
  };

  // ─── PC Mouse Look ───────────────────────────────────────────────────────────

  private handleMouseMove = (e: MouseEvent) => {
    if (this.isPointerLocked) {
      this.state.lookDelta.rotY -= e.movementX * this.mouseSensitivity;
      this.state.lookDelta.rotX -= e.movementY * this.mouseSensitivity;
    }
  };

  private handlePointerLockChange = () => {
    this.isPointerLocked = Boolean(document.pointerLockElement);
  };

  // ─── Mobile Touch / Virtual Joystick & Touch Look ────────────────────────────

  private handlePointerDown = (e: PointerEvent) => {
    const halfWidth = window.innerWidth * 0.48;

    // Left Half = Virtual Joystick
    if (e.clientX < halfWidth && !this.joystick.active) {
      this.joystick.active = true;
      this.joystick.pointerId = e.pointerId;
      this.joystick.originX = e.clientX;
      this.joystick.originY = e.clientY;
      this.joystick.currentX = e.clientX;
      this.joystick.currentY = e.clientY;
    }
    // Right Half = Drag Look
    else if (e.clientX >= halfWidth && this.lookPointerId === null) {
      this.lookPointerId = e.pointerId;
      this.lastLookPos = { x: e.clientX, y: e.clientY };
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    // Joystick Move
    if (this.joystick.active && e.pointerId === this.joystick.pointerId) {
      const dx = e.clientX - this.joystick.originX;
      const dy = e.clientY - this.joystick.originY;
      const dist = Math.hypot(dx, dy);
      const clampedDist = Math.min(dist, this.joystick.radius);
      const angle = Math.atan2(dy, dx);

      this.joystick.currentX = this.joystick.originX + Math.cos(angle) * clampedDist;
      this.joystick.currentY = this.joystick.originY + Math.sin(angle) * clampedDist;

      // Calculate normalized move vector
      const norm = clampedDist / this.joystick.radius;
      this.state.moveVector.x = (dx / (dist || 1)) * norm;
      this.state.moveVector.z = (dy / (dist || 1)) * norm;
    }

    // Touch Look
    if (this.lookPointerId !== null && e.pointerId === this.lookPointerId) {
      const deltaX = e.clientX - this.lastLookPos.x;
      const deltaY = e.clientY - this.lastLookPos.y;
      this.lastLookPos = { x: e.clientX, y: e.clientY };

      this.state.lookDelta.rotY -= deltaX * this.touchSensitivity;
      this.state.lookDelta.rotX -= deltaY * this.touchSensitivity;
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.joystick.pointerId === e.pointerId) {
      this.joystick.active = false;
      this.joystick.pointerId = null;
      this.joystick.currentX = this.joystick.originX;
      this.joystick.currentY = this.joystick.originY;
      this.state.moveVector.x = 0;
      this.state.moveVector.z = 0;
    }

    if (this.lookPointerId === e.pointerId) {
      this.lookPointerId = null;
    }
  };

  // ─── Manual Action Button Triggers (Mobile Buttons) ──────────────────────────

  public triggerInteract() {
    this.state.interactRequested = true;
  }

  public toggleFlashlight() {
    this.state.flashlightRequested = true;
  }

  public setSprint(sprint: boolean) {
    this.state.isSprinting = sprint;
  }

  // ─── Per-Frame Update (Consumes Look Deltas & Combines Keyboard + Joystick) ──

  public update(): {
    moveVector: InputVector;
    lookDelta: LookDelta;
    isSprinting: boolean;
    interactRequested: boolean;
    flashlightRequested: boolean;
  } {
    // 1. Keyboard Movement Calculation
    let keyDx = 0;
    let keyDz = 0;

    if (this.keysDown.has('w') || this.keysDown.has('keyw') || this.keysDown.has('arrowup')) keyDz -= 1;
    if (this.keysDown.has('s') || this.keysDown.has('keys') || this.keysDown.has('arrowdown')) keyDz += 1;
    if (this.keysDown.has('a') || this.keysDown.has('keya') || this.keysDown.has('arrowleft')) keyDx -= 1;
    if (this.keysDown.has('d') || this.keysDown.has('keyd') || this.keysDown.has('arrowright')) keyDx += 1;

    let finalX = this.state.moveVector.x;
    let finalZ = this.state.moveVector.z;

    if (keyDx !== 0 || keyDz !== 0) {
      const len = Math.hypot(keyDx, keyDz);
      finalX = keyDx / len;
      finalZ = keyDz / len;
    }

    // Clone Look Delta & Reset Frame Accumulator
    const look = { ...this.state.lookDelta };
    this.state.lookDelta.rotX = 0;
    this.state.lookDelta.rotY = 0;

    // Consume One-Shot Action Triggers
    const interact = this.state.interactRequested;
    const flashlight = this.state.flashlightRequested;
    this.state.interactRequested = false;
    this.state.flashlightRequested = false;

    return {
      moveVector: { x: finalX, z: finalZ },
      lookDelta: look,
      isSprinting: this.state.isSprinting,
      interactRequested: interact,
      flashlightRequested: flashlight,
    };
  }

  public dispose() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', this.handleKeyDown);
      window.removeEventListener('keyup', this.handleKeyUp);
      window.removeEventListener('mousemove', this.handleMouseMove);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    }

    if (this.containerElement && typeof window !== 'undefined') {
      this.containerElement.removeEventListener('pointerdown', this.handlePointerDown);
      window.removeEventListener('pointermove', this.handlePointerMove);
      window.removeEventListener('pointerup', this.handlePointerUp);
      window.removeEventListener('pointercancel', this.handlePointerUp);
    }
  }
}
