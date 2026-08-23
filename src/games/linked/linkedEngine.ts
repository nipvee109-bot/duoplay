/**
 * LINKED 2.1 — 15 Core Mini-Game Diversity & Replayability Engine
 * Features:
 * - 15 Distinct Core Mini-Game Mechanics (Signal, Circuit, Maze, Drone, Target, Memory, Rhythm, Chem, Scan, Tile, Bridge, Lock, Lost, Risk, Override)
 * - Category Balancer (Spatial, Communication, Timing/Memory, Logic/Risk, Multitask)
 * - Anti-Repetition Filter across consecutive matches
 * - 100% Deterministic PRNG Seed Generation for real-time multiplayer
 */

import { linkedText } from './linkedLocalization';

export type LinkedRole = 'navigator' | 'operator';

export type MiniGameType =
  | 'SIGNAL_CODE'
  | 'CIRCUIT_BUILDER'
  | 'BLIND_MAZE'
  | 'DRONE_PILOT'
  | 'TARGET_CALL'
  | 'MEMORY_GRID'
  | 'RHYTHM_SYNC'
  | 'CHEMISTRY_MIX'
  | 'SECURITY_SCAN'
  | 'TILE_ASSEMBLY'
  | 'BRIDGE_BUILDER'
  | 'LOCKPICK_LOGIC'
  | 'LOST_OBJECT'
  | 'RISK_ROUTE'
  | 'SYSTEM_OVERRIDE';

export type MissionId =
  | 'MISSION_01'
  | 'MISSION_02'
  | 'MISSION_03'
  | 'MISSION_04'
  | 'MISSION_05'
  | 'MISSION_06'
  | 'MISSION_07'
  | 'MISSION_08';

export interface MissionDef {
  id: MissionId;
  title: string;
  codename: string;
  briefing: string;
  icon: string;
  preferredMiniGames: MiniGameType[];
}

export type ModifierType =
  | 'NONE'
  | 'LOW_VISIBILITY'
  | 'TIME_PRESSURE'
  | 'MOVING_DATA'
  | 'REVERSED_CONTROLS'
  | 'HIDDEN_SYMBOLS'
  | 'LIMITED_HINTS'
  | 'DOUBLE_OBJECTIVE'
  | 'FAKE_SIGNAL'
  | 'ROLE_INTERRUPTION'
  | 'RAPID_CHANGE';

export type ChaosEventType =
  | 'NONE'
  | 'BLACKOUT'
  | 'SIGNAL_FLIP'
  | 'SYSTEM_GLITCH'
  | 'TIME_SPIKE'
  | 'ROLE_LOCK'
  | 'FALSE_SIGNAL';

// ─── Individual Mini-Game Data Models ──────────────────────────────────────

export interface SignalCodePuzzle {
  targetColors: string[];
  targetSymbols: string[];
  solutionSequence: number[];
  fakeSymbolIndex?: number;
}

export interface CircuitBuilderPuzzle {
  grid: { id: number; orientation: number; targetOrientation: number }[];
  connections: string;
}

export interface BlindMazePuzzle {
  gridSize: number;
  startPos: [number, number];
  endPos: [number, number];
  safePath: [number, number][];
  traps: [number, number][];
}

export interface DronePilotPuzzle {
  droneStart: [number, number];
  targetLanding: [number, number];
  obstacles: [number, number][];
}

export interface TargetCallPuzzle {
  targets: { id: number; shape: string; color: string; isTarget: boolean; label: string }[];
  correctTargetId: number;
  clueText: string;
}

export interface MemoryGridPuzzle {
  gridSize: number;
  starredCoordinates: [number, number][];
}

export interface RhythmSyncPuzzle {
  targetCount: number;
  bpmPattern: string;
}

export interface ChemistryMixPuzzle {
  ingredients: { id: number; name: string; color: string }[];
  targetMixOrder: number[];
  recipeNotes: string;
}

export interface SecurityScanPuzzle {
  zones: { id: string; name: string; isAnomaly: boolean }[];
  correctZoneId: string;
  hint: string;
}

export interface TileAssemblyPuzzle {
  targetLayout: number[];
  initialScramble: number[];
}

export interface BridgeBuilderPuzzle {
  spans: { id: number; capacityRequired: number; targetMaterial: 'wood' | 'steel' | 'rope' }[];
  rules: string;
}

export interface LockpickLogicPuzzle {
  targetCombination: number[]; // e.g. [3, 7, 2]
  directions: ('left' | 'right')[];
}

export interface LostObjectPuzzle {
  hiddenCoordinates: [number, number];
  clues: string[];
}

export interface RiskRoutePuzzle {
  safePathDuration: number;
  riskPathDuration: number;
  riskSuccessRoll: number;
  rewardMultiplier: number;
}

export interface SystemOverridePuzzle {
  valves: { id: number; name: string; currentVal: number; targetVal: number }[];
}

export interface LinkedMiniGameStage {
  stageNumber: number;
  miniGameType: MiniGameType;
  title: string;
  category: string;
  timeLimit: number;
  modifier: ModifierType;
  chaosEvent?: ChaosEventType;

  // Mini-Game Specific Payloads
  signalCode?: SignalCodePuzzle;
  circuitBuilder?: CircuitBuilderPuzzle;
  blindMaze?: BlindMazePuzzle;
  dronePilot?: DronePilotPuzzle;
  targetCall?: TargetCallPuzzle;
  memoryGrid?: MemoryGridPuzzle;
  rhythmSync?: RhythmSyncPuzzle;
  chemistryMix?: ChemistryMixPuzzle;
  securityScan?: SecurityScanPuzzle;
  tileAssembly?: TileAssemblyPuzzle;
  bridgeBuilder?: BridgeBuilderPuzzle;
  lockpickLogic?: LockpickLogicPuzzle;
  lostObject?: LostObjectPuzzle;
  riskRoute?: RiskRoutePuzzle;
  systemOverride?: SystemOverridePuzzle;
}

export interface LinkedMatchState {
  matchId: string;
  matchNumber: number;
  mode: 'standard' | 'endless' | 'daily';
  seed: number;
  mission: MissionDef;
  currentStageIndex: number;
  stages: LinkedMiniGameStage[];
  recentMiniGames?: MiniGameType[];
  score: number;
  combo: number;
  mistakes: number;
  perfectCount: number;
  stageTimeRemaining: number;
  activeModifier: ModifierType;
  activeEvent: ChaosEventType;
  isStageCleared: boolean;
  isGameOver: boolean;
  isVictory: boolean;
  playerRoles: Record<string, LinkedRole>;
  quickPrompts: { senderId: string; prompt: string; timestamp: number }[];
  streak?: number;
}

// Deterministic PRNG (SplitMix32)
function createPRNG(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
  };
}

export const ALL_MINI_GAMES: MiniGameType[] = [
  'SIGNAL_CODE',
  'CIRCUIT_BUILDER',
  'BLIND_MAZE',
  'DRONE_PILOT',
  'TARGET_CALL',
  'MEMORY_GRID',
  'RHYTHM_SYNC',
  'CHEMISTRY_MIX',
  'SECURITY_SCAN',
  'TILE_ASSEMBLY',
  'BRIDGE_BUILDER',
  'LOCKPICK_LOGIC',
  'LOST_OBJECT',
  'RISK_ROUTE',
  'SYSTEM_OVERRIDE',
];

export const MISSIONS: MissionDef[] = [
  {
    id: 'MISSION_01',
    title: linkedText.th.missions.MISSION_01.title,
    codename: 'PROJECT ICARUS',
    briefing: linkedText.th.missions.MISSION_01.briefing,
    icon: 'DoorOpen',
    preferredMiniGames: ['SIGNAL_CODE', 'BLIND_MAZE', 'DRONE_PILOT', 'SYSTEM_OVERRIDE', 'CIRCUIT_BUILDER'],
  },
  {
    id: 'MISSION_02',
    title: linkedText.th.missions.MISSION_02.title,
    codename: 'CRITICAL MELTDOWN',
    briefing: linkedText.th.missions.MISSION_02.briefing,
    icon: 'Flame',
    preferredMiniGames: ['CHEMISTRY_MIX', 'CIRCUIT_BUILDER', 'RHYTHM_SYNC', 'SYSTEM_OVERRIDE', 'LOCKPICK_LOGIC'],
  },
  {
    id: 'MISSION_03',
    title: linkedText.th.missions.MISSION_03.title,
    codename: 'DEEP SPACE LINK',
    briefing: linkedText.th.missions.MISSION_03.briefing,
    icon: 'Radio',
    preferredMiniGames: ['SIGNAL_CODE', 'SECURITY_SCAN', 'RHYTHM_SYNC', 'LOST_OBJECT', 'MEMORY_GRID'],
  },
  {
    id: 'MISSION_04',
    title: linkedText.th.missions.MISSION_04.title,
    codename: 'GRID BLACKOUT',
    briefing: linkedText.th.missions.MISSION_04.briefing,
    icon: 'Zap',
    preferredMiniGames: ['CIRCUIT_BUILDER', 'BRIDGE_BUILDER', 'SYSTEM_OVERRIDE', 'BLIND_MAZE', 'RISK_ROUTE'],
  },
  {
    id: 'MISSION_05',
    title: linkedText.th.missions.MISSION_05.title,
    codename: 'BLIND RECON',
    briefing: linkedText.th.missions.MISSION_05.briefing,
    icon: 'Compass',
    preferredMiniGames: ['DRONE_PILOT', 'TARGET_CALL', 'BLIND_MAZE', 'SECURITY_SCAN', 'LOST_OBJECT'],
  },
  {
    id: 'MISSION_06',
    title: linkedText.th.missions.MISSION_06.title,
    codename: 'VAULT 99 PROTOCOL',
    briefing: linkedText.th.missions.MISSION_06.briefing,
    icon: 'Lock',
    preferredMiniGames: ['LOCKPICK_LOGIC', 'MEMORY_GRID', 'TILE_ASSEMBLY', 'SIGNAL_CODE', 'SYSTEM_OVERRIDE'],
  },
  {
    id: 'MISSION_07',
    title: linkedText.th.missions.MISSION_07.title,
    codename: 'AEGIS INTRUSION',
    briefing: linkedText.th.missions.MISSION_07.briefing,
    icon: 'ShieldAlert',
    preferredMiniGames: ['SECURITY_SCAN', 'TARGET_CALL', 'DRONE_PILOT', 'LOCKPICK_LOGIC', 'RISK_ROUTE'],
  },
  {
    id: 'MISSION_08',
    title: linkedText.th.missions.MISSION_08.title,
    codename: 'SUPERNOVA RECOVERY',
    briefing: linkedText.th.missions.MISSION_08.briefing,
    icon: 'Sparkles',
    preferredMiniGames: ['MEMORY_GRID', 'BRIDGE_BUILDER', 'CHEMISTRY_MIX', 'LOST_OBJECT', 'TILE_ASSEMBLY'],
  },
];

export const MODIFIERS: ModifierType[] = [
  'NONE',
  'LOW_VISIBILITY',
  'TIME_PRESSURE',
  'MOVING_DATA',
  'REVERSED_CONTROLS',
  'HIDDEN_SYMBOLS',
  'LIMITED_HINTS',
  'DOUBLE_OBJECTIVE',
  'FAKE_SIGNAL',
  'RAPID_CHANGE',
];

export const CHAOS_EVENTS: ChaosEventType[] = [
  'NONE',
  'BLACKOUT',
  'SIGNAL_FLIP',
  'SYSTEM_GLITCH',
  'TIME_SPIKE',
  'ROLE_LOCK',
  'FALSE_SIGNAL',
];

export const QUICK_PROMPTS = linkedText.th.quickPrompts;

/**
 * Generate Procedural Mini-Game Stage Payload
 */
export function generateMiniGameStage(
  stageNum: number,
  type: MiniGameType,
  prng: () => number,
  modifier: ModifierType,
  chaosEvent: ChaosEventType
): LinkedMiniGameStage {
  const meta = linkedText.th.miniGames[type];
  let timeLimit = 35;
  if (modifier === 'TIME_PRESSURE') timeLimit = 22;

  const stage: LinkedMiniGameStage = {
    stageNumber: stageNum,
    miniGameType: type,
    title: meta.name,
    category: meta.category,
    timeLimit,
    modifier,
    chaosEvent,
  };

  switch (type) {
    case 'SIGNAL_CODE':
      stage.signalCode = {
        targetColors: ['#ef4444', '#3b82f6', '#10b981', '#f59e0b'],
        targetSymbols: ['ALPHA (α)', 'BETA (β)', 'GAMMA (γ)', 'DELTA (δ)'],
        solutionSequence: [0, 1, 2, 3].sort(() => prng() - 0.5),
        fakeSymbolIndex: modifier === 'FAKE_SIGNAL' ? Math.floor(prng() * 4) : undefined,
      };
      break;

    case 'CIRCUIT_BUILDER':
      stage.circuitBuilder = {
        grid: [
          { id: 1, orientation: Math.floor(prng() * 4), targetOrientation: 0 },
          { id: 2, orientation: Math.floor(prng() * 4), targetOrientation: 0 },
          { id: 3, orientation: Math.floor(prng() * 4), targetOrientation: 0 },
          { id: 4, orientation: Math.floor(prng() * 4), targetOrientation: 0 },
        ],
        connections: 'หมุนขั้วเชื่อมต่อทั้งหมดให้ชี้ตรงในแนวขนานเพื่อส่งกระแสไฟ',
      };
      break;

    case 'BLIND_MAZE':
      stage.blindMaze = {
        gridSize: 5,
        startPos: [0, 0],
        endPos: [4, 4],
        safePath: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2], [3, 2], [3, 3], [4, 3], [4, 4]],
        traps: [[0, 2], [1, 2], [1, 3], [3, 1], [2, 3], [0, 4], [2, 4], [3, 0]],
      };
      break;

    case 'DRONE_PILOT':
      stage.dronePilot = {
        droneStart: [0, 2],
        targetLanding: [4, 2],
        obstacles: [[1, 2], [2, 1], [2, 3], [3, 2]],
      };
      break;

    case 'TARGET_CALL': {
      const shapes = ['วงกลม 🔴', 'สี่เหลี่ยม 🟦', 'สามเหลี่ยม 🔺', 'ดาว ⭐'];
      const targetIdx = Math.floor(prng() * 4);
      stage.targetCall = {
        targets: shapes.map((label, idx) => ({
          id: idx,
          shape: label,
          color: idx === 0 ? '#ef4444' : idx === 1 ? '#3b82f6' : idx === 2 ? '#f59e0b' : '#10b981',
          isTarget: idx === targetIdx,
          label,
        })),
        correctTargetId: targetIdx,
        clueText: `เป้าหมายเรดาร์: ${shapes[targetIdx]} พิกัดโซน A`,
      };
      break;
    }

    case 'MEMORY_GRID':
      stage.memoryGrid = {
        gridSize: 4,
        starredCoordinates: [
          [Math.floor(prng() * 4), Math.floor(prng() * 2)],
          [Math.floor(prng() * 4), 2 + Math.floor(prng() * 2)],
        ],
      };
      break;

    case 'RHYTHM_SYNC':
      stage.rhythmSync = {
        targetCount: modifier === 'TIME_PRESSURE' ? 4 : 3,
        bpmPattern: '● ● ● — ●',
      };
      break;

    case 'CHEMISTRY_MIX':
      stage.chemistryMix = {
        ingredients: [
          { id: 1, name: 'กรดไนตรัส (สีแดง)', color: '#ef4444' },
          { id: 2, name: 'ตัวทำละลาย (สีฟ้า)', color: '#3b82f6' },
          { id: 3, name: 'ตัวเร่งปฏิกิริยา (สีเขียว)', color: '#10b981' },
        ],
        targetMixOrder: [1, 2, 3].sort(() => prng() - 0.5),
        recipeNotes: 'ลำดับสารเคมีตามความดันคงที่',
      };
      break;

    case 'SECURITY_SCAN': {
      const zoneNames = ['โซน A1', 'โซน B2', 'โซน C3', 'โซน D4'];
      const anomalyIdx = Math.floor(prng() * 4);
      stage.securityScan = {
        zones: zoneNames.map((name, idx) => ({
          id: `zone_${idx}`,
          name,
          isAnomaly: idx === anomalyIdx,
        })),
        correctZoneId: `zone_${anomalyIdx}`,
        hint: `พบสัญญาณผิดปกติที่ ${zoneNames[anomalyIdx]}`,
      };
      break;
    }

    case 'TILE_ASSEMBLY':
      stage.tileAssembly = {
        targetLayout: [1, 2, 3, 4],
        initialScramble: [4, 1, 3, 2],
      };
      break;

    case 'BRIDGE_BUILDER':
      stage.bridgeBuilder = {
        spans: [
          { id: 1, capacityRequired: 50, targetMaterial: 'steel' },
          { id: 2, capacityRequired: 20, targetMaterial: 'wood' },
          { id: 3, capacityRequired: 30, targetMaterial: 'rope' },
        ],
        rules: 'ช่วงที่ 1 ใช้เหล็ก, ช่วงที่ 2 ใช้ไม้, ช่วงที่ 3 ใช้เชือก',
      };
      break;

    case 'LOCKPICK_LOGIC':
      stage.lockpickLogic = {
        targetCombination: [
          1 + Math.floor(prng() * 9),
          1 + Math.floor(prng() * 9),
          1 + Math.floor(prng() * 9),
        ],
        directions: ['left', 'right', 'left'],
      };
      break;

    case 'LOST_OBJECT':
      stage.lostObject = {
        hiddenCoordinates: [Math.floor(prng() * 4), Math.floor(prng() * 4)],
        clues: ['อยู่ใกล้กับแผงไฟโซนสีน้ำเงิน', 'แถวล่างถัดจากเสาสัญญาณ'],
      };
      break;

    case 'RISK_ROUTE':
      stage.riskRoute = {
        safePathDuration: 15,
        riskPathDuration: 8,
        riskSuccessRoll: 0.8,
        rewardMultiplier: 2,
      };
      break;

    case 'SYSTEM_OVERRIDE':
      stage.systemOverride = {
        valves: [
          { id: 1, name: 'วาล์วความดัน', currentVal: 80, targetVal: 50 },
          { id: 2, name: 'เกจความร้อน', currentVal: 90, targetVal: 40 },
          { id: 3, name: 'ตัวปรับกระแสไฟ', currentVal: 30, targetVal: 70 },
        ],
      };
      break;
  }

  return stage;
}

/**
 * Balanced Mini-Game Selector with Anti-Repetition
 */
export function selectBalancedMiniGames(
  prng: () => number,
  preferred: MiniGameType[],
  recent: MiniGameType[] = [],
  count: number = 5
): MiniGameType[] {
  // Category groups
  const spatial: MiniGameType[] = ['CIRCUIT_BUILDER', 'BLIND_MAZE', 'DRONE_PILOT', 'BRIDGE_BUILDER'];
  const communication: MiniGameType[] = ['SIGNAL_CODE', 'TARGET_CALL', 'SECURITY_SCAN', 'LOST_OBJECT'];
  const timingMemory: MiniGameType[] = ['MEMORY_GRID', 'RHYTHM_SYNC', 'CHEMISTRY_MIX'];
  const logicRisk: MiniGameType[] = ['LOCKPICK_LOGIC', 'TILE_ASSEMBLY', 'RISK_ROUTE', 'SYSTEM_OVERRIDE'];

  const filterRecent = (arr: MiniGameType[]) => {
    const unplayed = arr.filter((g) => !recent.includes(g));
    return unplayed.length > 0 ? unplayed : arr;
  };

  const selected: MiniGameType[] = [];

  const pickOne = (pool: MiniGameType[]) => {
    const valid = filterRecent(pool).filter((g) => !selected.includes(g));
    if (valid.length > 0) {
      const chosen = valid[Math.floor(prng() * valid.length)];
      selected.push(chosen);
    } else {
      const fallback = pool.filter((g) => !selected.includes(g));
      if (fallback.length > 0) {
        selected.push(fallback[Math.floor(prng() * fallback.length)]);
      }
    }
  };

  // 1. Pick from preferred first
  if (preferred && preferred.length > 0) {
    const prefValid = filterRecent(preferred);
    selected.push(prefValid[Math.floor(prng() * prefValid.length)]);
  } else {
    pickOne(spatial);
  }

  // 2. Pick Spatial
  if (!selected.some((g) => spatial.includes(g))) pickOne(spatial);

  // 3. Pick Communication
  if (!selected.some((g) => communication.includes(g))) pickOne(communication);

  // 4. Pick Timing/Memory
  if (!selected.some((g) => timingMemory.includes(g))) pickOne(timingMemory);

  // 5. Pick Logic/Risk
  if (!selected.some((g) => logicRisk.includes(g))) pickOne(logicRisk);

  // Fill up to count if needed
  while (selected.length < count) {
    const remaining = ALL_MINI_GAMES.filter((g) => !selected.includes(g));
    pickOne(remaining);
  }

  return selected.slice(0, count);
}

/**
 * Generate Complete Linked 2.1 Match
 */
export function generateLinkedMatch(
  seed: number,
  player1Id: string,
  player2Id: string,
  roleInverted: boolean = false,
  mode: 'standard' | 'endless' | 'daily' = 'standard',
  matchNumber: number = 1,
  recentMiniGames: MiniGameType[] = []
): LinkedMatchState {
  const prng = createPRNG(seed + matchNumber * 7919);

  // 1. Pick Mission
  const missionIndex = Math.floor(prng() * MISSIONS.length);
  const mission = MISSIONS[missionIndex];

  // 2. Balanced Mini-Game Selection
  const stageCount = mode === 'endless' ? 10 : 5;
  const chosenMiniGames = selectBalancedMiniGames(prng, mission.preferredMiniGames, recentMiniGames, stageCount);

  const stages: LinkedMiniGameStage[] = [];
  for (let i = 0; i < chosenMiniGames.length; i++) {
    const miniGameType = chosenMiniGames[i];
    const modifier = i > 1 ? MODIFIERS[Math.floor(prng() * MODIFIERS.length)] : 'NONE';
    const chaosEvent = i >= 3 ? CHAOS_EVENTS[Math.floor(prng() * CHAOS_EVENTS.length)] : 'NONE';

    stages.push(generateMiniGameStage(i + 1, miniGameType, prng, modifier, chaosEvent));
  }

  const playerRoles: Record<string, LinkedRole> = {};
  if (!roleInverted) {
    playerRoles[player1Id] = 'navigator';
    playerRoles[player2Id] = 'operator';
  } else {
    playerRoles[player1Id] = 'operator';
    playerRoles[player2Id] = 'navigator';
  }

  return {
    matchId: `linked21_${seed}_m${matchNumber}_${Date.now()}`,
    matchNumber,
    mode,
    seed,
    mission,
    currentStageIndex: 0,
    stages,
    recentMiniGames: chosenMiniGames,
    score: 0,
    combo: 0,
    mistakes: 0,
    perfectCount: 0,
    stageTimeRemaining: stages[0].timeLimit,
    activeModifier: stages[0].modifier,
    activeEvent: stages[0].chaosEvent || 'NONE',
    isStageCleared: false,
    isGameOver: false,
    isVictory: false,
    playerRoles,
    quickPrompts: [],
    streak: 0,
  };
}

export function computeCoopScore(
  baseScore: number,
  timeBonusSeconds: number,
  mistakes: number,
  combo: number,
  perfects: number
): { finalScore: number; rating: 'S' | 'A' | 'B' | 'C' } {
  const timePoints = Math.max(0, Math.floor(timeBonusSeconds * 50));
  const comboPoints = combo * 100;
  const perfectPoints = perfects * 250;
  const penalty = mistakes * 150;

  const finalScore = Math.max(0, baseScore + timePoints + comboPoints + perfectPoints - penalty);

  let rating: 'S' | 'A' | 'B' | 'C' = 'B';
  if (finalScore >= 3500 && mistakes === 0) rating = 'S';
  else if (finalScore >= 2800) rating = 'A';
  else if (finalScore >= 1800) rating = 'B';
  else rating = 'C';

  return { finalScore, rating };
}
