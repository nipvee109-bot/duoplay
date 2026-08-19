/**
 * DUOPLAY PHASE 65: TURBO RACE TRACK DEFINITIONS
 * 
 * 3 distinct tracks:
 * - Track 01 — Starter Circuit: Classic asphalt oval with chicane (4 checkpoints, 3 laps)
 * - Track 02 — Neon Loop: Cyberpunk circuit with boost pads (6 checkpoints, 3 laps)
 * - Track 03 — Hazard Highway: Technical twisty road with oil slicks & obstacles (6 checkpoints, 3 laps)
 */

import type { TrackDefinition } from './raceTypes';

export const RACE_TRACKS: TrackDefinition[] = [
  {
    id: 'starter-circuit',
    name: 'Starter Circuit',
    nameTh: 'สตาร์ตเตอร์ เซอร์กิต 🏁',
    description: 'สนามคลาสสิกวงรีพร้อมโค้งชิเคน เหมาะสำหรับผู้เริ่มต้น',
    width: 800,
    height: 500,
    totalLaps: 3,
    startLine: { x1: 400, y1: 400, x2: 400, y2: 480 },
    startDirection: 0, // Facing East / Right
    spawnPositions: [
      { x: 360, y: 420 },
      { x: 360, y: 460 },
      { x: 320, y: 420 },
      { x: 320, y: 460 },
      { x: 280, y: 420 },
      { x: 280, y: 460 },
      { x: 240, y: 420 },
      { x: 240, y: 460 },
    ],
    checkpoints: [
      { id: 0, x: 650, y: 440, radius: 80 }, // East Turn Bottom
      { id: 1, x: 680, y: 150, radius: 80 }, // East Turn Top
      { id: 2, x: 400, y: 60, radius: 80 },  // North Straight
      { id: 3, x: 120, y: 250, radius: 80 }, // West Turn
    ],
    innerBoundary: [
      { x: 250, y: 160 },
      { x: 550, y: 160 },
      { x: 600, y: 250 },
      { x: 550, y: 340 },
      { x: 250, y: 340 },
      { x: 200, y: 250 },
    ],
    outerBoundary: [
      { x: 100, y: 60 },
      { x: 700, y: 60 },
      { x: 760, y: 250 },
      { x: 700, y: 440 },
      { x: 100, y: 440 },
      { x: 40, y: 250 },
    ],
    boostPads: [
      { x: 400, y: 60 },
    ],
    backgroundColor: '#0f172a',
    roadColor: '#334155',
    accentColor: '#38bdf8',
  },
  {
    id: 'neon-loop',
    name: 'Neon Loop',
    nameTh: 'นีออน ลูป ⚡',
    description: 'สนามความเร็วสูงสไตล์ไซเบอร์พังก์ พร้อมแผ่นไนโตรเร่งความเร็ว',
    width: 800,
    height: 500,
    totalLaps: 3,
    startLine: { x1: 400, y1: 410, x2: 400, y2: 490 },
    startDirection: 0,
    spawnPositions: [
      { x: 360, y: 430 },
      { x: 360, y: 470 },
      { x: 320, y: 430 },
      { x: 320, y: 470 },
      { x: 280, y: 430 },
      { x: 280, y: 470 },
      { x: 240, y: 430 },
      { x: 240, y: 470 },
    ],
    checkpoints: [
      { id: 0, x: 680, y: 450, radius: 80 },
      { id: 1, x: 720, y: 220, radius: 80 },
      { id: 2, x: 550, y: 80, radius: 80 },
      { id: 3, x: 300, y: 120, radius: 80 },
      { id: 4, x: 100, y: 180, radius: 80 },
      { id: 5, x: 120, y: 420, radius: 80 },
    ],
    innerBoundary: [
      { x: 260, y: 220 },
      { x: 540, y: 200 },
      { x: 580, y: 280 },
      { x: 420, y: 340 },
      { x: 220, y: 340 },
    ],
    outerBoundary: [
      { x: 80, y: 50 },
      { x: 720, y: 50 },
      { x: 780, y: 300 },
      { x: 720, y: 460 },
      { x: 80, y: 460 },
      { x: 20, y: 260 },
    ],
    boostPads: [
      { x: 500, y: 450 },
      { x: 450, y: 80 },
      { x: 100, y: 300 },
    ],
    backgroundColor: '#09090b',
    roadColor: '#18181b',
    accentColor: '#ec4899',
  },
  {
    id: 'hazard-highway',
    name: 'Hazard Highway',
    nameTh: 'ฮาซาร์ด ไฮเวย์ ⚠️',
    description: 'สนามท้าทายความสามารถ โค้งหักศอกพร้อมคราบน้ำมันและอุปสรรค',
    width: 800,
    height: 500,
    totalLaps: 3,
    startLine: { x1: 400, y1: 400, x2: 400, y2: 480 },
    startDirection: 0,
    spawnPositions: [
      { x: 360, y: 420 },
      { x: 360, y: 460 },
      { x: 320, y: 420 },
      { x: 320, y: 460 },
      { x: 280, y: 420 },
      { x: 280, y: 460 },
      { x: 240, y: 420 },
      { x: 240, y: 460 },
    ],
    checkpoints: [
      { id: 0, x: 660, y: 430, radius: 80 },
      { id: 1, x: 700, y: 200, radius: 80 },
      { id: 2, x: 480, y: 100, radius: 80 },
      { id: 3, x: 350, y: 220, radius: 80 },
      { id: 4, x: 180, y: 80, radius: 80 },
      { id: 5, x: 90, y: 360, radius: 80 },
    ],
    innerBoundary: [
      { x: 280, y: 150 },
      { x: 400, y: 150 },
      { x: 400, y: 280 },
      { x: 550, y: 280 },
      { x: 550, y: 350 },
      { x: 240, y: 350 },
    ],
    outerBoundary: [
      { x: 80, y: 40 },
      { x: 740, y: 40 },
      { x: 780, y: 250 },
      { x: 720, y: 460 },
      { x: 80, y: 460 },
      { x: 30, y: 220 },
    ],
    obstacles: [
      { x: 550, y: 140, radius: 24, type: 'oil' },
      { x: 260, y: 280, radius: 24, type: 'oil' },
      { x: 620, y: 380, radius: 20, type: 'rock' },
    ],
    boostPads: [
      { x: 520, y: 440 },
    ],
    backgroundColor: '#1c1917',
    roadColor: '#292524',
    accentColor: '#f59e0b',
  },
];

export function getTrack(trackId?: string): TrackDefinition {
  return RACE_TRACKS.find((t) => t.id === trackId) || RACE_TRACKS[0];
}
