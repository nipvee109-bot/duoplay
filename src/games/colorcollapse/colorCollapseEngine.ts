// Deterministic Round & Layout Engine for Color Collapse
// 4x4 Grid Arena with 4 Balanced Colors (Red, Blue, Green, Yellow)

export type GridColor = 'red' | 'blue' | 'green' | 'yellow';

export const COLORS: GridColor[] = ['red', 'blue', 'green', 'yellow'];

export const COLOR_CONFIG: Record<GridColor, { name: string; hex: string; bgClass: string; symbol: string; icon: string }> = {
  red: { name: 'สีแดง', hex: '#ef4444', bgClass: 'bg-red-500', symbol: '▲', icon: '❤️' },
  blue: { name: 'สีน้ำเงิน', hex: '#3b82f6', bgClass: 'bg-blue-500', symbol: '◆', icon: '💎' },
  green: { name: 'สีเขียว', hex: '#10b981', bgClass: 'bg-emerald-500', symbol: '●', icon: '☘️' },
  yellow: { name: 'สีเหลือง', hex: '#f59e0b', bgClass: 'bg-amber-500', symbol: '★', icon: '⚡' },
};

export interface TileInfo {
  index: number;
  row: number;
  col: number;
  color: GridColor;
  isSafe: boolean;
}

export interface ColorCollapseRound {
  roundId: string;
  roundNumber: number;
  safeColor: GridColor;
  tiles: TileInfo[];
  safeTileCount: number;
  revealDurationMs: number;
  moveDurationMs: number;
  collapseDurationMs: number;
  isTrickRound: boolean;
  trickColor?: GridColor;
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

export function generateColorCollapseRound(
  seed: string | number,
  roundNumber: number
): ColorCollapseRound {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x7feb352d)) >>> 0 };

  // 1. Pick Safe Color evenly (Red, Blue, Green, Yellow)
  const safeColorIndex = Math.floor(splitMix32(prngState) * 4);
  const safeColor = COLORS[safeColorIndex];

  // 2. Determine Difficulty Parameters based on Round
  let revealDurationMs = 1500;
  let moveDurationMs = 2600;
  const collapseDurationMs = 700;
  let targetSafeCount = 4;

  if (roundNumber <= 2) {
    revealDurationMs = 1800;
    moveDurationMs = 3000;
    targetSafeCount = 5;
  } else if (roundNumber <= 4) {
    revealDurationMs = 1400;
    moveDurationMs = 2400;
    targetSafeCount = 4;
  } else {
    revealDurationMs = 1100;
    moveDurationMs = 1900;
    targetSafeCount = 3;
  }

  // 3. Optional trick round on round 4+ (20% chance)
  const isTrickRound = roundNumber >= 4 && splitMix32(prngState) < 0.25;
  let trickColor: GridColor | undefined;
  if (isTrickRound) {
    const otherColors = COLORS.filter((c) => c !== safeColor);
    trickColor = otherColors[Math.floor(splitMix32(prngState) * otherColors.length)];
  }

  // 4. Generate 4x4 Grid Tile Layout (16 tiles total)
  // Ensure targetSafeCount (3 to 6) tiles of safeColor are well distributed
  const allIndices = Array.from({ length: 16 }, (_, i) => i);
  // Fisher-Yates deterministic shuffle
  for (let i = allIndices.length - 1; i > 0; i--) {
    const j = Math.floor(splitMix32(prngState) * (i + 1));
    [allIndices[i], allIndices[j]] = [allIndices[j], allIndices[i]];
  }

  const safeTileIndices = new Set(allIndices.slice(0, targetSafeCount));
  const otherColors = COLORS.filter((c) => c !== safeColor);

  const tiles: TileInfo[] = [];
  for (let idx = 0; idx < 16; idx++) {
    const row = Math.floor(idx / 4);
    const col = idx % 4;
    const isSafe = safeTileIndices.has(idx);

    let color: GridColor = safeColor;
    if (!isSafe) {
      // Pick among other 3 colors evenly
      const otherIdx = Math.floor(splitMix32(prngState) * otherColors.length);
      color = otherColors[otherIdx];
    }

    tiles.push({
      index: idx,
      row,
      col,
      color,
      isSafe,
    });
  }

  return {
    roundId: `cc_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    safeColor,
    tiles,
    safeTileCount: targetSafeCount,
    revealDurationMs,
    moveDurationMs,
    collapseDurationMs,
    isTrickRound,
    trickColor,
  };
}
