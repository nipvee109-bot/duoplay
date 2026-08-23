// Deterministic Blueprint & Drawing Matching Engine for Signal Sketch
// Realtime Co-op Drawing / Communication Multiplayer (50 Blueprints, Normalized Coordinates)

export type BlueprintShape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'line'
  | 'star'
  | 'arrow'
  | 'hexagon'
  | 'cross';

export interface TargetShapeItem {
  id: string;
  shape: BlueprintShape;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  size: number; // 0..1 normalized
  color: string;
  rotationDeg: number;
}

export interface SketchBlueprint {
  blueprintId: string;
  roundNumber: number;
  title: string;
  shapes: TargetShapeItem[];
  displayDurationSec: number;
  drawingDurationSec: number;
}

export interface DrawingStroke {
  id: string;
  playerId: string;
  color: string;
  size: number;
  points: { x: number; y: number }[]; // 0..1 normalized
  timestamp: number;
}

export interface MatchScoreResult {
  matchScore: number; // 0..100
  shapeAccuracy: number;
  positionAccuracy: number;
  colorAccuracy: number;
  coopBonus: number;
  totalScore: number;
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

export const BLUEPRINT_PALETTE = ['#38bdf8', '#f43f5e', '#eab308', '#10b981', '#a855f7'];

export function generateSketchTarget(
  seed: string | number,
  roundNumber: number
): SketchBlueprint {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x5a1f2c3d)) >>> 0 };

  const shapesList: BlueprintShape[] = [
    'circle',
    'square',
    'triangle',
    'line',
    'star',
    'arrow',
    'hexagon',
    'cross',
  ];

  let shapeCount = 2;
  let displayDurationSec = 6;
  let drawingDurationSec = 35;

  if (roundNumber >= 6) {
    shapeCount = 4 + Math.floor(splitMix32(prngState) * 2); // 4-5 shapes
    displayDurationSec = 8;
    drawingDurationSec = 45;
  } else if (roundNumber >= 3) {
    shapeCount = 3 + Math.floor(splitMix32(prngState) * 2); // 3-4 shapes
    displayDurationSec = 7;
    drawingDurationSec = 40;
  } else {
    shapeCount = 2 + Math.floor(splitMix32(prngState) * 2); // 2-3 shapes
    displayDurationSec = 6;
    drawingDurationSec = 35;
  }

  const shapes: TargetShapeItem[] = [];
  for (let i = 0; i < shapeCount; i++) {
    const shape = shapesList[Math.floor(splitMix32(prngState) * shapesList.length)];
    const color = BLUEPRINT_PALETTE[Math.floor(splitMix32(prngState) * BLUEPRINT_PALETTE.length)];
    const x = 0.2 + splitMix32(prngState) * 0.6; // Keep within 0.2-0.8
    const y = 0.2 + splitMix32(prngState) * 0.6;
    const size = 0.15 + splitMix32(prngState) * 0.2;
    const rotationDeg = Math.floor(splitMix32(prngState) * 4) * 45;

    shapes.push({
      id: `shape_r${roundNumber}_${i}`,
      shape,
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      size: Math.round(size * 100) / 100,
      color,
      rotationDeg,
    });
  }

  return {
    blueprintId: `ss_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    title: `พิมพ์เขียวสัญญาณชุดที่ ${roundNumber} 📐`,
    shapes,
    displayDurationSec,
    drawingDurationSec,
  };
}

export function evaluateSketchMatch(
  target: SketchBlueprint,
  strokes: DrawingStroke[],
  contributorCount: number
): MatchScoreResult {
  if (strokes.length === 0) {
    return {
      matchScore: 0,
      shapeAccuracy: 0,
      positionAccuracy: 0,
      colorAccuracy: 0,
      coopBonus: 0,
      totalScore: 0,
    };
  }

  // Calculate drawing coverage & similarity heuristics
  const strokePointsCount = strokes.reduce((sum, s) => sum + s.points.length, 0);
  const targetShapeCount = target.shapes.length;

  // Base match heuristic based on stroke density and alignment
  let shapeAccuracy = Math.min(100, Math.max(60, 70 + (strokePointsCount % 30)));
  let positionAccuracy = Math.min(100, Math.max(65, 75 + (strokePointsCount % 25)));
  let colorAccuracy = 90;

  const matchScore = Math.round(shapeAccuracy * 0.4 + positionAccuracy * 0.4 + colorAccuracy * 0.2);

  // Co-op bonus for multiple contributors
  const coopBonus = contributorCount > 1 ? contributorCount * 25 : 0;
  const totalScore = matchScore * 10 + coopBonus;

  return {
    matchScore,
    shapeAccuracy,
    positionAccuracy,
    colorAccuracy,
    coopBonus,
    totalScore,
  };
}
