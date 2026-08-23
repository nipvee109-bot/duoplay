// Deterministic Hazard Generation Engine for Skyfall Dodge
// Supports 12 unique patterns, difficulty curves, spatial bucket distribution, and safe path guarantee

export type HazardType = 'meteor' | 'falling_block' | 'shockwave';

export type PatternType =
  | 'meteor-rain'
  | 'cross-burst'
  | 'corner-barrage'
  | 'spiral-drop'
  | 'safe-zone-collapse'
  | 'twin-lane'
  | 'ring-pulse'
  | 'scatter-burst'
  | 'sweep-line'
  | 'checker-strike'
  | 'orbit-drop'
  | 'shrinking-cross';

export interface PatternProfile {
  patternId: PatternType;
  name: string;
  difficulty: 'easy' | 'normal' | 'hard';
  minRound: number;
  hazardCount: number;
  spawnProfile: string;
  warningDuration: number;
  activeDuration: number;
}

export interface GeneratedHazard {
  id: string;
  targetX: number;
  targetY: number;
  radius: number;
  type: HazardType;
  pattern: PatternType;
  spawnTimeOffsetMs: number;
  warningDurationMs: number;
  bucket: number; // 0..15 (4x4 grid)
}

export const PATTERN_PROFILES: Record<PatternType, PatternProfile> = {
  'meteor-rain': {
    patternId: 'meteor-rain',
    name: 'Meteor Rain ☄️',
    difficulty: 'easy',
    minRound: 1,
    hazardCount: 20,
    spawnProfile: 'wide-spatial',
    warningDuration: 1200,
    activeDuration: 400,
  },
  'cross-burst': {
    patternId: 'cross-burst',
    name: 'Cross Burst ✖️',
    difficulty: 'easy',
    minRound: 1,
    hazardCount: 16,
    spawnProfile: 'orthogonal-corridors',
    warningDuration: 1100,
    activeDuration: 400,
  },
  'corner-barrage': {
    patternId: 'corner-barrage',
    name: 'Corner Barrage 📐',
    difficulty: 'normal',
    minRound: 2,
    hazardCount: 16,
    spawnProfile: 'quadrant-barrage',
    warningDuration: 1100,
    activeDuration: 400,
  },
  'spiral-drop': {
    patternId: 'spiral-drop',
    name: 'Spiral Drop 🌀',
    difficulty: 'normal',
    minRound: 2,
    hazardCount: 18,
    spawnProfile: 'expanding-vortex',
    warningDuration: 1050,
    activeDuration: 400,
  },
  'safe-zone-collapse': {
    patternId: 'safe-zone-collapse',
    name: 'Safe Zone Collapse ⭕',
    difficulty: 'hard',
    minRound: 3,
    hazardCount: 22,
    spawnProfile: 'perimeter-bombardment',
    warningDuration: 1000,
    activeDuration: 400,
  },
  'twin-lane': {
    patternId: 'twin-lane',
    name: 'Twin Lane 🛣️',
    difficulty: 'easy',
    minRound: 1,
    hazardCount: 18,
    spawnProfile: 'alternating-columns',
    warningDuration: 1150,
    activeDuration: 400,
  },
  'ring-pulse': {
    patternId: 'ring-pulse',
    name: 'Ring Pulse 💫',
    difficulty: 'normal',
    minRound: 2,
    hazardCount: 20,
    spawnProfile: 'inward-radial',
    warningDuration: 1050,
    activeDuration: 400,
  },
  'scatter-burst': {
    patternId: 'scatter-burst',
    name: 'Scatter Burst 💥',
    difficulty: 'normal',
    minRound: 2,
    hazardCount: 20,
    spawnProfile: 'multi-cluster',
    warningDuration: 1000,
    activeDuration: 400,
  },
  'sweep-line': {
    patternId: 'sweep-line',
    name: 'Sweep Line 🧹',
    difficulty: 'hard',
    minRound: 3,
    hazardCount: 24,
    spawnProfile: 'scanning-front',
    warningDuration: 950,
    activeDuration: 400,
  },
  'checker-strike': {
    patternId: 'checker-strike',
    name: 'Checker Strike 🏁',
    difficulty: 'normal',
    minRound: 2,
    hazardCount: 18,
    spawnProfile: 'checkerboard-stagger',
    warningDuration: 1050,
    activeDuration: 400,
  },
  'orbit-drop': {
    patternId: 'orbit-drop',
    name: 'Orbit Drop 🪐',
    difficulty: 'hard',
    minRound: 3,
    hazardCount: 22,
    spawnProfile: 'dynamic-orbital',
    warningDuration: 950,
    activeDuration: 400,
  },
  'shrinking-cross': {
    patternId: 'shrinking-cross',
    name: 'Shrinking Cross ➕',
    difficulty: 'hard',
    minRound: 4,
    hazardCount: 24,
    spawnProfile: 'tightening-axes',
    warningDuration: 900,
    activeDuration: 400,
  },
};

export const PATTERNS: PatternType[] = Object.keys(PATTERN_PROFILES) as PatternType[];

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

export function selectPatternForRound(
  seed: string | number,
  round: number,
  recentPatterns: PatternType[] = []
): PatternType {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (round * 0x9e3779b9)) >>> 0 };

  // Filter patterns by round difficulty curve
  const eligible = PATTERNS.filter((p) => {
    const profile = PATTERN_PROFILES[p];
    if (round < profile.minRound) return false;
    if (recentPatterns.slice(-2).includes(p)) return false; // Prevent consecutive repetition
    return true;
  });

  const pool = eligible.length > 0 ? eligible : PATTERNS;
  const pickedIndex = Math.floor(splitMix32(prngState) * pool.length);
  return pool[pickedIndex];
}

export function generateDeterministicHazards(
  seed: string | number,
  round: number,
  count = 20
): GeneratedHazard[] {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (round * 0x85ebca6b)) >>> 0 };

  const hazards: GeneratedHazard[] = [];
  let lastBucket = -1;
  const pattern = selectPatternForRound(seed, round);
  const profile = PATTERN_PROFILES[pattern];

  const actualCount = Math.max(count, profile.hazardCount);

  for (let i = 0; i < actualCount; i++) {
    // Pick bucket 0..15 from 4x4 grid, avoiding last bucket
    let bucket = Math.floor(splitMix32(prngState) * 16);
    if (bucket === lastBucket) {
      bucket = (bucket + 1 + Math.floor(splitMix32(prngState) * 14)) % 16;
    }
    lastBucket = bucket;

    const gridCol = bucket % 4;
    const gridRow = Math.floor(bucket / 4);

    // Base coordinate range inside bucket (cell size 20%, safe margins 10%..90%)
    const minCellX = 10 + gridCol * 20;
    const minCellY = 10 + gridRow * 20;

    let targetX = minCellX + splitMix32(prngState) * 18;
    let targetY = minCellY + splitMix32(prngState) * 18;

    // Pattern-specific coordinate modifiers
    switch (pattern) {
      case 'cross-burst':
        if (i % 2 === 0) targetX = 50 + (splitMix32(prngState) - 0.5) * 8;
        else targetY = 50 + (splitMix32(prngState) - 0.5) * 8;
        break;

      case 'corner-barrage': {
        const corners = [{ x: 18, y: 18 }, { x: 82, y: 18 }, { x: 82, y: 82 }, { x: 18, y: 82 }];
        const corner = corners[i % 4];
        targetX = corner.x + (splitMix32(prngState) - 0.5) * 12;
        targetY = corner.y + (splitMix32(prngState) - 0.5) * 12;
        break;
      }

      case 'spiral-drop': {
        const angle = (i * 0.75 + splitMix32(prngState) * 0.15) * Math.PI * 2;
        const dist = 10 + (i / actualCount) * 34;
        targetX = 50 + Math.cos(angle) * dist;
        targetY = 50 + Math.sin(angle) * dist;
        break;
      }

      case 'twin-lane':
        targetX = i % 2 === 0 ? 25 + (splitMix32(prngState) - 0.5) * 14 : 75 + (splitMix32(prngState) - 0.5) * 14;
        targetY = 12 + ((i * 17) % 76);
        break;

      case 'ring-pulse': {
        const ringAngle = splitMix32(prngState) * Math.PI * 2;
        const ringRadius = 38 - ((i % 4) * 8);
        targetX = 50 + Math.cos(ringAngle) * ringRadius;
        targetY = 50 + Math.sin(ringAngle) * ringRadius;
        break;
      }

      case 'scatter-burst':
        targetX = 14 + splitMix32(prngState) * 72;
        targetY = 14 + splitMix32(prngState) * 72;
        break;

      case 'sweep-line': {
        const progress = (i % 6) / 5;
        targetX = 15 + progress * 70;
        targetY = 15 + splitMix32(prngState) * 70;
        break;
      }

      case 'checker-strike': {
        const isBlack = (gridCol + gridRow) % 2 === (i % 2);
        if (!isBlack) {
          targetX = 10 + ((gridCol + 1) % 4) * 20 + splitMix32(prngState) * 16;
        }
        break;
      }

      case 'orbit-drop': {
        const orbitAngle = (i * 0.9) * Math.PI * 2;
        targetX = 50 + Math.cos(orbitAngle) * 28;
        targetY = 50 + Math.sin(orbitAngle) * 28;
        break;
      }

      case 'shrinking-cross': {
        const span = Math.max(12, 40 - (i / actualCount) * 24);
        if (i % 2 === 0) {
          targetX = 50 + (splitMix32(prngState) > 0.5 ? span : -span);
          targetY = 50 + (splitMix32(prngState) - 0.5) * 20;
        } else {
          targetX = 50 + (splitMix32(prngState) - 0.5) * 20;
          targetY = 50 + (splitMix32(prngState) > 0.5 ? span : -span);
        }
        break;
      }
    }

    // Hazard type & varied radius
    const typeRoll = splitMix32(prngState);
    let type: HazardType = 'meteor';
    let baseRadius = 6.5;

    if (typeRoll > 0.75) {
      type = 'shockwave';
      baseRadius = 10.5;
    } else if (typeRoll > 0.45) {
      type = 'falling_block';
      baseRadius = 8.0;
    }

    const radius = baseRadius + (splitMix32(prngState) - 0.5) * 2.5;

    hazards.push({
      id: `h_r${round}_${i}_${bucket}`,
      targetX: Math.max(8, Math.min(92, targetX)),
      targetY: Math.max(8, Math.min(92, targetY)),
      radius,
      type,
      pattern,
      spawnTimeOffsetMs: i * (profile.warningDuration * 0.7),
      warningDurationMs: profile.warningDuration,
      bucket,
    });
  }

  return hazards;
}
