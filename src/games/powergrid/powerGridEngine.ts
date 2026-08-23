// Deterministic Puzzle & Layout Engine for Power Grid
// 8x8 Neon Power Station Co-op Grid with Multi-player Nodes

export type NodeType = 'generator' | 'relay' | 'terminal' | 'power_core';

export interface GridNode {
  id: string;
  x: number; // 0..7 grid col
  y: number; // 0..7 grid row
  type: NodeType;
  requiredPlayers: number;
  label: string;
  isPowered: boolean;
  isOverloaded?: boolean;
  connectedNodeIds: string[];
}

export interface PowerGridRound {
  roundId: string;
  roundNumber: number;
  timeLimitSec: number;
  nodes: GridNode[];
  targetPoweredCount: number;
  connections: Array<{ from: string; to: string }>;
  solutionExists: boolean;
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

export function generatePowerGridRound(
  seed: string | number,
  roundNumber: number
): PowerGridRound {
  const numericSeed = typeof seed === 'number' ? seed : stringToSeed(seed);
  const prngState = { s: (numericSeed ^ (roundNumber * 0x651a231f)) >>> 0 };

  const timeLimitSec = Math.max(60, 90 - roundNumber * 5);
  const targetPoweredCount = Math.min(10, 5 + Math.floor(roundNumber / 2));

  // Generate 8-12 nodes deterministically on an 8x8 grid
  const nodeCount = 8 + Math.floor(splitMix32(prngState) * 4);
  const occupied = new Set<string>();
  const nodes: GridNode[] = [];

  // Generator node is always at start
  const genX = 1 + Math.floor(splitMix32(prngState) * 2);
  const genY = 1 + Math.floor(splitMix32(prngState) * 2);
  occupied.add(`${genX},${genY}`);

  nodes.push({
    id: 'node_gen',
    x: genX,
    y: genY,
    type: 'generator',
    requiredPlayers: 1,
    label: 'Generator (1P) ⚡',
    isPowered: true,
    connectedNodeIds: [],
  });

  for (let i = 1; i < nodeCount; i++) {
    let x = 0;
    let y = 0;
    let attempts = 0;

    while (attempts < 30) {
      x = Math.floor(splitMix32(prngState) * 8);
      y = Math.floor(splitMix32(prngState) * 8);
      if (!occupied.has(`${x},${y}`)) break;
      attempts++;
    }

    occupied.add(`${x},${y}`);

    const typeRoll = splitMix32(prngState);
    let type: NodeType = 'terminal';
    let requiredPlayers = 1;
    let label = 'Terminal (1P) 🎯';

    if (typeRoll > 0.75) {
      type = 'power_core';
      requiredPlayers = 3;
      label = 'Power Core (3P) ⚛️';
    } else if (typeRoll > 0.4) {
      type = 'relay';
      requiredPlayers = 2;
      label = 'Relay (2P) 🔌';
    }

    nodes.push({
      id: `node_${i}`,
      x,
      y,
      type,
      requiredPlayers,
      label,
      isPowered: false,
      connectedNodeIds: [],
    });
  }

  // Connect nodes in a spanning tree to guarantee solution exists
  const connections: Array<{ from: string; to: string }> = [];
  for (let i = 1; i < nodes.length; i++) {
    const parentIdx = Math.floor(splitMix32(prngState) * i);
    connections.push({ from: nodes[parentIdx].id, to: nodes[i].id });
    nodes[parentIdx].connectedNodeIds.push(nodes[i].id);
    nodes[i].connectedNodeIds.push(nodes[parentIdx].id);
  }

  return {
    roundId: `pg_r${roundNumber}_${numericSeed.toString(36)}`,
    roundNumber,
    timeLimitSec,
    nodes,
    targetPoweredCount,
    connections,
    solutionExists: true,
  };
}
