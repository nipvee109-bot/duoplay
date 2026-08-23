/**
 * THE HAUNTING 2.0 — Horror Scenarios & Jumpscare Engine
 *
 * 10 distinct build-up scenarios, fakeouts, 4 intensity levels,
 * anti-repetition cooldown management, solo vs multiplayer targeting,
 * and local vs shared horror event dispatching.
 */

import type { JumpscareAudioType } from './hauntingAudioDirector';

export type HorrorScenarioId =
  | 'SCENARIO_01_FOOTSTEPS'
  | 'SCENARIO_02_DOOR'
  | 'SCENARIO_03_MIRROR'
  | 'SCENARIO_04_BEHIND_YOU'
  | 'SCENARIO_05_WINDOW'
  | 'SCENARIO_06_CLOSET'
  | 'SCENARIO_07_FRIEND_FAKEOUT'
  | 'SCENARIO_08_NAME_WHISPER'
  | 'SCENARIO_09_FALSE_SAFE'
  | 'SCENARIO_10_CHASE_START';

export type JumpscareType =
  | 'DOOR_POP'
  | 'WINDOW_POP'
  | 'MIRROR_POP'
  | 'BEHIND_PLAYER'
  | 'CEILING_DROP'
  | 'SHADOW_RUSH'
  | 'ROOM_MANIFEST'
  | 'FRIEND_MIMIC';

export type HorrorIntensity = 1 | 2 | 3 | 4;
// Level 1: Strange / Atmospheric
// Level 2: Startle / Fakeout
// Level 3: Strong Jumpscare
// Level 4: Chase Trigger

export interface ScenarioStep {
  delayMs: number;
  action: 'AUDIO_SFX' | 'SILENCE_WINDOW' | 'LIGHT_FLICKER' | 'SPAWN_APPARITION' | 'JUMPSCARE' | 'CHASE_START' | 'FAKEOUT_RELIEF';
  audioType?: JumpscareAudioType | 'FOOTSTEP' | 'KNOCK' | 'DOOR_CREAK' | 'WHISPER' | 'COLD_BREATH';
  durationMs?: number;
  visualIntensity?: number; // 0 to 1
  textHint?: string;
  isShared?: boolean;
}

export interface HorrorScenarioDef {
  id: HorrorScenarioId;
  name: string;
  intensity: HorrorIntensity;
  jumpscareType?: JumpscareType;
  minCooldownMs: number;
  steps: ScenarioStep[];
  isMultiplayerOnly?: boolean;
  canTriggerChase?: boolean;
}

export const HORROR_SCENARIOS: Record<HorrorScenarioId, HorrorScenarioDef> = {
  // Scenario 01: Footsteps (Classic Fakeout)
  SCENARIO_01_FOOTSTEPS: {
    id: 'SCENARIO_01_FOOTSTEPS',
    name: 'เสียงฝีเท้าปริศนา 👣',
    intensity: 1,
    minCooldownMs: 30000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'FOOTSTEP', textHint: '...ตึก...' },
      { delayMs: 1200, action: 'AUDIO_SFX', audioType: 'FOOTSTEP', textHint: '...ตึก... ตึก...' },
      { delayMs: 2200, action: 'LIGHT_FLICKER', durationMs: 800 },
      { delayMs: 3000, action: 'SILENCE_WINDOW', durationMs: 400 },
      { delayMs: 3500, action: 'FAKEOUT_RELIEF', textHint: 'ความเงียบกลับมา...' },
    ],
  },

  // Scenario 02: Door Creak & Shadow
  SCENARIO_02_DOOR: {
    id: 'SCENARIO_02_DOOR',
    name: 'ประตูปริศนาเปิดเอง 🚪',
    intensity: 2,
    jumpscareType: 'DOOR_POP',
    minCooldownMs: 35000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'DOOR_CREAK', textHint: '...เอี๊ยด...' },
      { delayMs: 1500, action: 'LIGHT_FLICKER', durationMs: 1200 },
      { delayMs: 2800, action: 'SILENCE_WINDOW', durationMs: 300 },
      { delayMs: 3100, action: 'JUMPSCARE', audioType: 'METALLIC_SLAM', visualIntensity: 0.6, textHint: 'ประตูปิดกระแทก!' },
    ],
  },

  // Scenario 03: Mirror Reflection
  SCENARIO_03_MIRROR: {
    id: 'SCENARIO_03_MIRROR',
    name: 'เงาในกระจก 🪞',
    intensity: 2,
    jumpscareType: 'MIRROR_POP',
    minCooldownMs: 40000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'WHISPER', textHint: '...มองดูสิ...' },
      { delayMs: 1400, action: 'SPAWN_APPARITION', durationMs: 800, visualIntensity: 0.5 },
      { delayMs: 2400, action: 'SILENCE_WINDOW', durationMs: 200 },
      { delayMs: 2700, action: 'FAKEOUT_RELIEF', textHint: 'เมื่อหันกลับไป... ไม่มีอะไรอยู่' },
    ],
  },

  // Scenario 04: Behind You
  SCENARIO_04_BEHIND_YOU: {
    id: 'SCENARIO_04_BEHIND_YOU',
    name: 'ลมหายใจรดต้นคอ 🥶',
    intensity: 3,
    jumpscareType: 'BEHIND_PLAYER',
    minCooldownMs: 45000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'COLD_BREATH', textHint: '...ฟู่ว...' },
      { delayMs: 1200, action: 'AUDIO_SFX', audioType: 'EAR_WHISPER', textHint: '...ข้างหลัง...' },
      { delayMs: 2200, action: 'SILENCE_WINDOW', durationMs: 350 },
      { delayMs: 2600, action: 'JUMPSCARE', audioType: 'SHRIEK_HIGH', visualIntensity: 0.85, textHint: '👻 ผีโผล่ข้างหลัง!' },
    ],
  },

  // Scenario 05: Window Knock & Shadow
  SCENARIO_05_WINDOW: {
    id: 'SCENARIO_05_WINDOW',
    name: 'เสียงเคาะหน้าต่าง 🪟',
    intensity: 2,
    jumpscareType: 'WINDOW_POP',
    minCooldownMs: 30000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'KNOCK', textHint: 'ก๊อก... ก๊อก...' },
      { delayMs: 1500, action: 'AUDIO_SFX', audioType: 'KNOCK', textHint: 'ก๊อก! ก๊อก! ก๊อก!' },
      { delayMs: 2500, action: 'LIGHT_FLICKER', durationMs: 1000 },
      { delayMs: 3600, action: 'FAKEOUT_RELIEF', textHint: 'เงามืดพาดผ่านหน้าต่างแล้วจางหาย' },
    ],
  },

  // Scenario 06: Closet Trap
  SCENARIO_06_CLOSET: {
    id: 'SCENARIO_06_CLOSET',
    name: 'ตู้ปริศนา 🚪',
    intensity: 3,
    jumpscareType: 'ROOM_MANIFEST',
    minCooldownMs: 40000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'DOOR_CREAK', textHint: 'ตู้เริ่มสั่นไหว...' },
      { delayMs: 1400, action: 'LIGHT_FLICKER', durationMs: 1500 },
      { delayMs: 3000, action: 'SILENCE_WINDOW', durationMs: 300 },
      { delayMs: 3400, action: 'JUMPSCARE', audioType: 'DEEP_GROWL', visualIntensity: 0.8, textHint: '👹 เสียงคำรามจากในตู้!' },
    ],
  },

  // Scenario 07: Friend Mimic (Multiplayer Only)
  SCENARIO_07_FRIEND_FAKEOUT: {
    id: 'SCENARIO_07_FRIEND_FAKEOUT',
    name: 'เงาร่างเพื่อนหลอก 👥',
    intensity: 3,
    jumpscareType: 'FRIEND_MIMIC',
    minCooldownMs: 50000,
    isMultiplayerOnly: true,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'FOOTSTEP', textHint: 'เห็นเงาเพื่อนยืนอยู่ปลายทางเดิน...' },
      { delayMs: 1600, action: 'SPAWN_APPARITION', durationMs: 1200, visualIntensity: 0.6 },
      { delayMs: 2900, action: 'LIGHT_FLICKER', durationMs: 600 },
      { delayMs: 3600, action: 'SILENCE_WINDOW', durationMs: 300 },
      { delayMs: 4000, action: 'JUMPSCARE', audioType: 'DISTORTED_CRY', visualIntensity: 0.75, textHint: 'ไม่ใช่เพื่อน!' },
    ],
  },

  // Scenario 08: Name Whisper
  SCENARIO_08_NAME_WHISPER: {
    id: 'SCENARIO_08_NAME_WHISPER',
    name: 'เสียงกระซิบเรียกชื่อ 🗣️',
    intensity: 2,
    minCooldownMs: 35000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'WHISPER', textHint: '...ได้ยินเสียงเรียกชื่อแผ่วเบา...' },
      { delayMs: 1800, action: 'AUDIO_SFX', audioType: 'COLD_BREATH', textHint: '...มาหาฉันสิ...' },
      { delayMs: 3200, action: 'SILENCE_WINDOW', durationMs: 250 },
      { delayMs: 3600, action: 'FAKEOUT_RELIEF', textHint: 'เสียงจางหายไปในความมืด' },
    ],
  },

  // Scenario 09: False Safe Room
  SCENARIO_09_FALSE_SAFE: {
    id: 'SCENARIO_09_FALSE_SAFE',
    name: 'ความปลอดภัยลวงตา 🛡️',
    intensity: 3,
    jumpscareType: 'ROOM_MANIFEST',
    minCooldownMs: 45000,
    steps: [
      { delayMs: 0, action: 'AUDIO_SFX', audioType: 'DOOR_CREAK', textHint: 'ลูกบิดประตูด้านนอกเริ่มขยับ...' },
      { delayMs: 1500, action: 'LIGHT_FLICKER', durationMs: 2000 },
      { delayMs: 3600, action: 'SILENCE_WINDOW', durationMs: 400 },
      { delayMs: 4100, action: 'JUMPSCARE', audioType: 'SHRIEK_DISTORTED', visualIntensity: 0.85, textHint: 'ไฟดับสนิท!' },
    ],
  },

  // Scenario 10: Full Chase Start (Level 4 Major Event)
  SCENARIO_10_CHASE_START: {
    id: 'SCENARIO_10_CHASE_START',
    name: 'การไล่ล่าเริ่มต้น! 🏃‍♂️💨',
    intensity: 4,
    jumpscareType: 'SHADOW_RUSH',
    minCooldownMs: 60000,
    canTriggerChase: true,
    steps: [
      { delayMs: 0, action: 'LIGHT_FLICKER', durationMs: 1500, isShared: true, textHint: 'ไฟทั้งบ้านดับวูบ!' },
      { delayMs: 1600, action: 'AUDIO_SFX', audioType: 'DEEP_GROWL', isShared: true },
      { delayMs: 2600, action: 'SILENCE_WINDOW', durationMs: 300, isShared: true },
      { delayMs: 3000, action: 'JUMPSCARE', audioType: 'CHASE_TRIGGER_HIT', visualIntensity: 1.0, isShared: true, textHint: '⚠️ ผีเริ่มไล่ล่า! วิ่งหนีเร็ว!' },
      { delayMs: 3400, action: 'CHASE_START', isShared: true },
    ],
  },
};

// ─── Horror Director Engine & Anti-Spam Cooldown Manager ──────────────────────

export class HorrorDirectorManager {
  private globalLastScareAt = 0;
  private scenarioLastTriggered: Map<HorrorScenarioId, number> = new Map();
  private jumpscareTypeLastTriggered: Map<JumpscareType, number> = new Map();
  private recentScenarioHistory: HorrorScenarioId[] = [];
  private activeScenarioTimer: ReturnType<typeof setTimeout>[] = [];

  public isRunningScenario = false;
  public currentScenarioId: HorrorScenarioId | null = null;
  private minGlobalCooldownMs: number;

  constructor(minGlobalCooldownMs: number = 18000) {
    this.minGlobalCooldownMs = minGlobalCooldownMs;
  }

  /**
   * Check if a scenario is allowed to run based on cooldowns & context
   */
  public canTriggerScenario(
    scenarioId: HorrorScenarioId,
    context: {
      playerFear: number;
      isSolo: boolean;
      isChasing: boolean;
      playerCount: number;
    }
  ): boolean {
    if (this.isRunningScenario || context.isChasing) return false;

    const now = Date.now();

    // 1. Global Cooldown Check
    if (now - this.globalLastScareAt < this.minGlobalCooldownMs) return false;

    const def = HORROR_SCENARIOS[scenarioId];
    if (!def) return false;

    // 2. Multiplayer-only check
    if (def.isMultiplayerOnly && context.isSolo) return false;

    // 3. Per-Scenario Cooldown Check
    const lastRun = this.scenarioLastTriggered.get(scenarioId) || 0;
    if (now - lastRun < def.minCooldownMs) return false;

    // 4. Per-Jumpscare Type Cooldown
    if (def.jumpscareType) {
      const lastTypeRun = this.jumpscareTypeLastTriggered.get(def.jumpscareType) || 0;
      if (now - lastTypeRun < 40000) return false;
    }

    // 5. Anti-Repetition History (avoid triggering last 2 scenarios)
    if (this.recentScenarioHistory.slice(-2).includes(scenarioId)) return false;

    return true;
  }

  /**
   * Smart Director: Selects the best scenario matching current fear/context
   */
  public selectNextScenario(context: {
    playerFear: number;
    ghostDistance: number;
    isSolo: boolean;
    isChasing: boolean;
    playerCount: number;
  }): HorrorScenarioDef | null {
    const candidates = (Object.keys(HORROR_SCENARIOS) as HorrorScenarioId[]).filter((id) =>
      this.canTriggerScenario(id, context)
    );

    if (candidates.length === 0) return null;

    // Weight candidate selection by context
    const weighted = candidates.map((id) => {
      const def = HORROR_SCENARIOS[id];
      let weight = 1.0;

      // Higher fear -> prefer Level 3 & 4
      if (context.playerFear > 60 && def.intensity >= 3) weight += 2.0;
      if (context.playerFear < 30 && def.intensity <= 2) weight += 2.0;

      // Ghost close -> prefer direct scares / chase start
      if (context.ghostDistance < 10 && def.intensity >= 3) weight += 2.5;

      return { def, weight };
    });

    // Weighted random pick
    const totalWeight = weighted.reduce((sum, item) => sum + item.weight, 0);
    let rand = Math.random() * totalWeight;

    for (const item of weighted) {
      rand -= item.weight;
      if (rand <= 0) return item.def;
    }

    return weighted[0]?.def || null;
  }

  /**
   * Execute Scenario step-by-step
   */
  public runScenario(
    scenario: HorrorScenarioDef,
    callbacks: {
      onStep: (step: ScenarioStep) => void;
      onComplete: (scenarioId: HorrorScenarioId) => void;
    }
  ) {
    this.cancelActiveScenario();
    this.isRunningScenario = true;
    this.currentScenarioId = scenario.id;

    const now = Date.now();
    this.globalLastScareAt = now;
    this.scenarioLastTriggered.set(scenario.id, now);
    if (scenario.jumpscareType) {
      this.jumpscareTypeLastTriggered.set(scenario.jumpscareType, now);
    }

    // Add to history
    this.recentScenarioHistory.push(scenario.id);
    if (this.recentScenarioHistory.length > 5) this.recentScenarioHistory.shift();

    let totalDuration = 0;

    scenario.steps.forEach((step) => {
      const timer = setTimeout(() => {
        callbacks.onStep(step);
      }, step.delayMs);
      this.activeScenarioTimer.push(timer);
      totalDuration = Math.max(totalDuration, step.delayMs + (step.durationMs || 500));
    });

    const completionTimer = setTimeout(() => {
      this.isRunningScenario = false;
      this.currentScenarioId = null;
      callbacks.onComplete(scenario.id);
    }, totalDuration + 200);

    this.activeScenarioTimer.push(completionTimer);
  }

  public cancelActiveScenario() {
    this.activeScenarioTimer.forEach((t) => clearTimeout(t));
    this.activeScenarioTimer = [];
    this.isRunningScenario = false;
    this.currentScenarioId = null;
  }
}
