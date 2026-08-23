// Deterministic Beat Sequence & Timing Engine for Pulse Sync
// Realtime Precision / Rhythm Multiplayer (50 Scenarios, Latency Compensation)

export type TimingRating = 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
export type BeatType = 'single' | 'double' | 'triple' | 'alternating' | 'syncopated' | 'sync_beat';

export interface BeatItem {
  id: string;
  targetOffsetMs: number; // Offset from round start time
  type: BeatType;
  lane: number; // 0..3
}

export interface PulseSyncRound {
  roundId: string;
  roundNumber: number;
  durationSec: number;
  beats: BeatItem[];
  perfectWindowMs: number;
  greatWindowMs: number;
  goodWindowMs: number;
}

export interface TimingValidationResult {
  rating: TimingRating;
  deltaMs: number;
  scoreAwarded: number;
  comboMultiplier: number;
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

export function generateBeatSequence(
  seed: string | number,
  roundNumber: number
): PulseSyncRound {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x3d2f1a9b)) >>> 0 };

  const durationSec = 60;
  const perfectWindowMs = 60;
  const greatWindowMs = 120;
  const goodWindowMs = 200;

  // Generate 45-65 deterministic beats over 60 seconds
  const beatCount = 45 + Math.floor(splitMix32(prngState) * 20);
  const beats: BeatItem[] = [];

  let currentOffsetMs = 2500; // start after 2.5s
  for (let i = 0; i < beatCount; i++) {
    const typeRoll = splitMix32(prngState);
    let type: BeatType = 'single';
    let intervalMs = 1000 + Math.floor(splitMix32(prngState) * 800);

    if (i % 12 === 0 && i > 0) {
      type = 'sync_beat';
      intervalMs = 1500;
    } else if (typeRoll > 0.8) {
      type = 'triple';
      intervalMs = 800;
    } else if (typeRoll > 0.6) {
      type = 'double';
      intervalMs = 900;
    } else if (typeRoll > 0.4) {
      type = 'syncopated';
      intervalMs = 1100;
    }

    // Accelerate density during final burst (last 10s)
    if (currentOffsetMs > (durationSec - 10) * 1000) {
      intervalMs = Math.floor(intervalMs * 0.65);
    }

    currentOffsetMs += intervalMs;
    if (currentOffsetMs >= durationSec * 1000 - 1500) break;

    beats.push({
      id: `beat_r${roundNumber}_${i}`,
      targetOffsetMs: currentOffsetMs,
      type,
      lane: Math.floor(splitMix32(prngState) * 4),
    });
  }

  return {
    roundId: `ps_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    durationSec,
    beats,
    perfectWindowMs,
    greatWindowMs,
    goodWindowMs,
  };
}

export function validateHitTiming(
  inputTimestampMs: number,
  targetTimestampMs: number,
  currentCombo: number,
  latencyOffsetMs = 0
): TimingValidationResult {
  // Compensate for synchronized clock / input latency
  const adjustedInput = inputTimestampMs - latencyOffsetMs;
  const deltaMs = Math.abs(adjustedInput - targetTimestampMs);

  let rating: TimingRating = 'MISS';
  let baseScore = 0;
  let multiplier = 1;

  if (currentCombo >= 10) multiplier = 4;
  else if (currentCombo >= 5) multiplier = 3;
  else if (currentCombo >= 3) multiplier = 2;

  if (deltaMs <= 60) {
    rating = 'PERFECT';
    baseScore = 100;
  } else if (deltaMs <= 120) {
    rating = 'GREAT';
    baseScore = 75;
  } else if (deltaMs <= 200) {
    rating = 'GOOD';
    baseScore = 50;
  } else {
    rating = 'MISS';
    baseScore = 0;
    multiplier = 1;
  }

  return {
    rating,
    deltaMs,
    scoreAwarded: baseScore * multiplier,
    comboMultiplier: multiplier,
  };
}
