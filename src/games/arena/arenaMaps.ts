/**
 * DUOPLAY BATTLE ARENA — MAP CONFIGURATIONS
 * Phase 71: Combat Expansion v1.2
 */

import type { ArenaMap } from './arenaTypes';

export const ARENA_MAPS: ArenaMap[] = [
  // ─── MAP 1: TRAINING YARD (Open / Balanced) ──────────────────────────────────
  {
    id: 'training-yard',
    name: 'สนามฝึกซ้อม (Training Yard) 🏟️',
    description: 'สนามเปิดโล่ง เหมาะสำหรับผู้เล่นเริ่มต้น ฝึกควบคุมและการต่อสู้ระยะประชิด',
    theme: 'industrial',
    width: 900,
    height: 700,
    eventCenter: { x: 450, y: 350 },
    obstacles: [
      { id: 'obs-1', x: 250, y: 220, width: 60, height: 60, type: 'pillar' },
      { id: 'obs-2', x: 590, y: 220, width: 60, height: 60, type: 'pillar' },
      { id: 'obs-3', x: 250, y: 420, width: 60, height: 60, type: 'pillar' },
      { id: 'obs-4', x: 590, y: 420, width: 60, height: 60, type: 'pillar' },
      { id: 'obs-center', x: 410, y: 310, width: 80, height: 80, type: 'barrier' },
    ],
    hazards: [],
    itemSpawns: [
      { id: 'item-1', type: 'heal', x: 450, y: 150, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 12000, isActive: true },
      { id: 'item-2', type: 'speed', x: 450, y: 550, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 12000, isActive: true },
      { id: 'item-3', type: 'power', x: 150, y: 350, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 15000, isActive: true },
      { id: 'item-4', type: 'shield', x: 750, y: 350, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 15000, isActive: true },
    ],
    spawnPositions: [
      { x: 100, y: 100 },
      { x: 800, y: 600 },
      { x: 800, y: 100 },
      { x: 100, y: 600 },
      { x: 450, y: 80 },
      { x: 450, y: 620 },
      { x: 80, y: 350 },
      { x: 820, y: 350 },
    ],
  },

  // ─── MAP 2: NEON ARENA (Corridors / Cover / Tactical) ───────────────────────
  {
    id: 'neon-arena',
    name: 'นีออน อารีน่า (Neon Arena) ⚡',
    description: 'สนามนีออนไซเบอร์พังก์ มีกำแพงกำบังและทางเดินคดเคี้ยว เหมาะกับการดักซุ่มและใช้สกิล',
    theme: 'cyber',
    width: 900,
    height: 700,
    eventCenter: { x: 450, y: 350 },
    obstacles: [
      // Upper & Lower Horizontal Cover
      { id: 'obs-n1', x: 200, y: 160, width: 200, height: 35, type: 'wall' },
      { id: 'obs-n2', x: 500, y: 160, width: 200, height: 35, type: 'wall' },
      { id: 'obs-n3', x: 200, y: 505, width: 200, height: 35, type: 'wall' },
      { id: 'obs-n4', x: 500, y: 505, width: 200, height: 35, type: 'wall' },
      // Left & Right Vertical Walls
      { id: 'obs-n5', x: 300, y: 260, width: 35, height: 180, type: 'wall' },
      { id: 'obs-n6', x: 565, y: 260, width: 35, height: 180, type: 'wall' },
    ],
    hazards: [],
    itemSpawns: [
      { id: 'item-n1', type: 'energy', x: 450, y: 350, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 10000, isActive: true },
      { id: 'item-n2', type: 'power', x: 120, y: 350, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 14000, isActive: true },
      { id: 'item-n3', type: 'power', x: 780, y: 350, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 14000, isActive: true },
      { id: 'item-n4', type: 'heal', x: 450, y: 100, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 12000, isActive: true },
      { id: 'item-n5', type: 'speed', x: 450, y: 600, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 12000, isActive: true },
    ],
    spawnPositions: [
      { x: 100, y: 100 },
      { x: 800, y: 600 },
      { x: 800, y: 100 },
      { x: 100, y: 600 },
      { x: 220, y: 350 },
      { x: 680, y: 350 },
      { x: 450, y: 250 },
      { x: 450, y: 450 },
    ],
  },

  // ─── MAP 3: DANGER PIT (Hazard Zones / Lava / High Risk) ──────────────────────
  {
    id: 'danger-pit',
    name: 'หลุมลาวาอันตราย (Danger Pit) 🌋',
    description: 'ใจกลางสนามมีบ่อลาวาอันตรายที่สร้างดาเมจต่อเนื่อง! ระวังการถูกผลักตกบ่อ',
    theme: 'hazard',
    width: 900,
    height: 700,
    eventCenter: { x: 450, y: 350 },
    obstacles: [
      { id: 'obs-d1', x: 180, y: 180, width: 70, height: 70, type: 'pillar' },
      { id: 'obs-d2', x: 650, y: 180, width: 70, height: 70, type: 'pillar' },
      { id: 'obs-d3', x: 180, y: 450, width: 70, height: 70, type: 'pillar' },
      { id: 'obs-d4', x: 650, y: 450, width: 70, height: 70, type: 'pillar' },
    ],
    hazards: [
      // Central Lava Pit
      { id: 'haz-lava-center', x: 450, y: 350, radius: 95, damagePerSec: 25, type: 'lava' },
    ],
    itemSpawns: [
      { id: 'item-d1', type: 'shield', x: 450, y: 350, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 15000, isActive: true },
      { id: 'item-d2', type: 'heal', x: 120, y: 120, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 12000, isActive: true },
      { id: 'item-d3', type: 'heal', x: 780, y: 580, radius: 18, durationMs: 0, spawnedAt: 0, respawnTimeMs: 12000, isActive: true },
      { id: 'item-d4', type: 'power', x: 780, y: 120, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 15000, isActive: true },
      { id: 'item-d5', type: 'speed', x: 120, y: 580, radius: 18, durationMs: 6000, spawnedAt: 0, respawnTimeMs: 15000, isActive: true },
    ],
    spawnPositions: [
      { x: 100, y: 100 },
      { x: 800, y: 600 },
      { x: 800, y: 100 },
      { x: 100, y: 600 },
      { x: 450, y: 90 },
      { x: 450, y: 610 },
      { x: 90, y: 350 },
      { x: 810, y: 350 },
    ],
  },
];
