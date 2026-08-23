// Deterministic Layout & State Engine for Energy Clash
// 32x20 Arena, 2-Team (Blue vs Red) Objective Competition

export type TeamId = 'blue' | 'red';

export interface EnergyNode {
  id: string;
  x: number; // 0..32
  y: number; // 0..20
  energyValue: number;
  state: 'neutral' | 'blue' | 'red' | 'contested' | 'cooldown';
  claimProgress: number; // 0..100
  cooldownRemainingSec?: number;
}

export interface DroppedEnergy {
  id: string;
  x: number;
  y: number;
  value: number;
  expiresAt: number;
}

export interface EnergyClashRound {
  roundId: string;
  roundNumber: number;
  durationSec: number;
  targetScore: number;
  nodes: EnergyNode[];
  blueBase: { x: number; y: number; radius: number };
  redBase: { x: number; y: number; radius: number };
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

export function assignPlayersToTeams(playerIds: string[]): Record<string, TeamId> {
  const sorted = [...playerIds].sort();
  const assignments: Record<string, TeamId> = {};

  sorted.forEach((id, idx) => {
    assignments[id] = idx % 2 === 0 ? 'blue' : 'red';
  });

  return assignments;
}

export function generateEnergyClashRound(
  seed: string | number,
  roundNumber: number
): EnergyClashRound {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x5a1e2f7b)) >>> 0 };

  const durationSec = 90;
  const targetScore = 100;

  const blueBase = { x: 3, y: 10, radius: 4 };
  const redBase = { x: 29, y: 10, radius: 4 };

  // Generate 5-7 symmetrical energy nodes
  const nodes: EnergyNode[] = [
    // Center Major Node
    {
      id: 'node_center',
      x: 16,
      y: 10,
      energyValue: 20,
      state: 'neutral',
      claimProgress: 0,
    },
    // Top & Bottom Nodes (Symmetrical)
    {
      id: 'node_top',
      x: 16,
      y: 4,
      energyValue: 15,
      state: 'neutral',
      claimProgress: 0,
    },
    {
      id: 'node_bottom',
      x: 16,
      y: 16,
      energyValue: 15,
      state: 'neutral',
      claimProgress: 0,
    },
    // Left & Right Flank Nodes
    {
      id: 'node_left',
      x: 9,
      y: 10,
      energyValue: 10,
      state: 'neutral',
      claimProgress: 0,
    },
    {
      id: 'node_right',
      x: 23,
      y: 10,
      energyValue: 10,
      state: 'neutral',
      claimProgress: 0,
    },
  ];

  return {
    roundId: `ec_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    durationSec,
    targetScore,
    nodes,
    blueBase,
    redBase,
  };
}
