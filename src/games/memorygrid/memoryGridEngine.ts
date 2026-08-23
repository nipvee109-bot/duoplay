// Deterministic Pattern Generation & Memory Sequence Engine for Memory Grid
// Realtime Spatial Recall Multiplayer (50 Patterns, 4x4 -> 6x6 Grid Scaling)

export type PatternType =
  | 'cluster'
  | 'line'
  | 'corner'
  | 'diagonal'
  | 'cross'
  | 'zigzag'
  | 'spiral'
  | 'scattered'
  | 'mirror'
  | 'wave';

export interface MemoryCell {
  row: number;
  col: number;
  sequenceIndex: number;
}

export interface MemoryGridRound {
  roundId: string;
  roundNumber: number;
  gridSize: number; // 4, 5, or 6
  patternType: PatternType;
  sequence: MemoryCell[];
  displayDurationMs: number;
  recallDurationMs: number;
}

export interface RecallResult {
  isCorrect: boolean;
  isSequenceComplete: boolean;
  scoreAwarded: number;
  comboStreak: number;
}

function stringToSeed(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

// SplitMix32 deterministic PRNG
function splitMix32(state: { s: number }): number {
  state.s |= 0;
  state.s = (state.s + 0x9e3779b9) | 0;
  let t = state.s ^ (state.s >>> 16);
  t = Math.imul(t, 0x21f0aaad);
  t = t ^ (t >>> 15);
  t = Math.imul(t, 0x735a2d97);
  return ((t = t ^ (t >>> 15)) >>> 0) / 4294967296;
}

export function generateMemoryPattern(
  seed: string | number,
  roundNumber: number
): MemoryGridRound {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x2b7e1516)) >>> 0 };

  // 1. Grid Size scaling based on round
  let gridSize = 4;
  let sequenceLength = 4;
  let displayDurationMs = 3000;
  let recallDurationMs = 8000;

  if (roundNumber >= 6) {
    gridSize = 6;
    sequenceLength = 7 + Math.floor(splitMix32(prngState) * 3); // 7-9 cells
    displayDurationMs = 4500;
    recallDurationMs = 12000;
  } else if (roundNumber >= 3) {
    gridSize = 5;
    sequenceLength = 5 + Math.floor(splitMix32(prngState) * 2); // 5-6 cells
    displayDurationMs = 3500;
    recallDurationMs = 10000;
  } else {
    gridSize = 4;
    sequenceLength = 3 + Math.floor(splitMix32(prngState) * 2); // 3-4 cells
    displayDurationMs = 2500;
    recallDurationMs = 8000;
  }

  const patternTypes: PatternType[] = [
    'cluster',
    'line',
    'corner',
    'diagonal',
    'cross',
    'zigzag',
    'spiral',
    'scattered',
    'mirror',
    'wave',
  ];
  const patternType = patternTypes[Math.floor(splitMix32(prngState) * patternTypes.length)];

  // Generate non-duplicate sequence of distinct grid cells
  const chosen = new Set<string>();
  const sequence: MemoryCell[] = [];

  while (sequence.length < sequenceLength) {
    const r = Math.floor(splitMix32(prngState) * gridSize);
    const c = Math.floor(splitMix32(prngState) * gridSize);
    const key = `${r}_${c}`;

    if (!chosen.has(key)) {
      chosen.add(key);
      sequence.push({
        row: r,
        col: c,
        sequenceIndex: sequence.length,
      });
    }
  }

  return {
    roundId: `mg_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    gridSize,
    patternType,
    sequence,
    displayDurationMs,
    recallDurationMs,
  };
}

export function validateRecallAction(
  selectedRow: number,
  selectedCol: number,
  currentStepIndex: number,
  expectedSequence: MemoryCell[],
  currentStreak: number
): RecallResult {
  if (currentStepIndex >= expectedSequence.length) {
    return {
      isCorrect: false,
      isSequenceComplete: true,
      scoreAwarded: 0,
      comboStreak: 0,
    };
  }

  const expected = expectedSequence[currentStepIndex];
  const isCorrect = expected.row === selectedRow && expected.col === selectedCol;

  if (!isCorrect) {
    return {
      isCorrect: false,
      isSequenceComplete: false,
      scoreAwarded: 0,
      comboStreak: 0,
    };
  }

  const isComplete = currentStepIndex + 1 === expectedSequence.length;
  let score = 10;
  if (isComplete) {
    score += 50; // Completion bonus
    if (currentStreak >= 2) score += 25; // Streak bonus
  }

  return {
    isCorrect: true,
    isSequenceComplete: isComplete,
    scoreAwarded: score,
    comboStreak: isComplete ? currentStreak + 1 : currentStreak,
  };
}
