/**
 * DUOPLAY MINI GOLF — 9 DISTINCT COURSE HOLES
 * Phase 74: Cross-Platform Physics + Precision Gameplay
 *
 * Each hole is designed around a distinct decision dilemma:
 * Hole 1: Classic (Aim & Power calibration)
 * Hole 2: Bank Shot (Angle reflection choice)
 * Hole 3: Split Path (Safe route vs Risky shortcut)
 * Hole 4: Moving Gate (Timing & patience)
 * Hole 5: Boost Strip (Speed control & overshoot risk)
 * Hole 6: Narrow Bridge (Precision over water void)
 * Hole 7: Hazard (Risk management & bunker navigation)
 * Hole 8: Spiral (Curved banked funnel mastery)
 * Hole 9: Final Challenge (Mastery of multiple mechanics)
 */

import type { GolfHole } from './miniGolfTypes';

export const GOLF_HOLES: GolfHole[] = [
  // ─── HOLE 1: CLASSIC ───────────────────────────────────────────
  {
    id: 'hole-1-classic',
    number: 1,
    name: 'Hole 1 — Classic ⛳',
    par: 2,
    description: 'หลุมเปิดตัวสุดคลาสสิก เล็งแนวตรง ควบคุมแรงให้พอดีเพื่อทำ Hole in One!',
    strategicHint: 'เล็งตรงไปที่หลุมด้วยแรงปานกลาง (~45%)',
    teePosition: { x: 120, y: 300 },
    cupPosition: { x: 680, y: 300 },
    walls: [
      // Outer perimeter border
      { x1: 60, y1: 180, x2: 740, y2: 180 },
      { x1: 740, y1: 180, x2: 740, y2: 420 },
      { x1: 740, y1: 420, x2: 60, y2: 420 },
      { x1: 60, y1: 420, x2: 60, y2: 180 },
    ],
    obstacles: [
      // Gentle side guide posts
      { id: 'h1-post-top', x: 400, y: 180, width: 20, height: 40 },
      { id: 'h1-post-bot', x: 400, y: 380, width: 20, height: 40 },
    ],
    movingObstacles: [],
    hazards: [],
    boostStrips: [],
  },

  // ─── HOLE 2: BANK SHOT ─────────────────────────────────────────
  {
    id: 'hole-2-bank-shot',
    number: 2,
    name: 'Hole 2 — Bank Shot 📐',
    par: 3,
    description: 'กำแพงกั้นตรงกลาง บังคับให้คุณต้องเลือกมุมชิ่งกำแพง 45 องศาเพื่อเข้าหาหลุม',
    strategicHint: 'คำนวณมุมตกกระทบเท่ากับมุมสะท้อน เล็งกระทบขอบบนหรือล่างด้วยแรง ~60%',
    teePosition: { x: 120, y: 300 },
    cupPosition: { x: 680, y: 300 },
    walls: [
      // L-shaped angled course
      { x1: 60, y1: 120, x2: 740, y2: 120 },
      { x1: 740, y1: 120, x2: 740, y2: 480 },
      { x1: 740, y1: 480, x2: 60, y2: 480 },
      { x1: 60, y1: 480, x2: 60, y2: 120 },
    ],
    obstacles: [
      // Center solid blocker pillar
      { id: 'h2-center-block', x: 380, y: 220, width: 40, height: 160 },
      // Angled diamond bank bumpers
      { id: 'h2-bumper-top', x: 380, y: 130, width: 40, height: 30, isBumper: true, restitution: 1.1 },
      { id: 'h2-bumper-bot', x: 380, y: 440, width: 40, height: 30, isBumper: true, restitution: 1.1 },
    ],
    movingObstacles: [],
    hazards: [],
    boostStrips: [],
  },

  // ─── HOLE 3: SPLIT PATH ────────────────────────────────────────
  {
    id: 'hole-3-split-path',
    number: 3,
    name: 'Hole 3 — Split Path 🔀',
    par: 3,
    description: 'ทางเลือกยุทธศาสตร์: ทางอ้อมกว้างที่ปลอดภัย vs ช่องแคบเสี่ยงตรงสู่หลุม!',
    strategicHint: 'ทางแคบตรงกลางมีความกว้างเพียง 35px ถ้าเล็งเป๊ะจะทำ Birdie ได้ทันที',
    teePosition: { x: 120, y: 300 },
    cupPosition: { x: 680, y: 300 },
    walls: [
      { x1: 60, y1: 100, x2: 740, y2: 100 },
      { x1: 740, y1: 100, x2: 740, y2: 500 },
      { x1: 740, y1: 500, x2: 60, y2: 500 },
      { x1: 60, y1: 500, x2: 60, y2: 100 },
    ],
    obstacles: [
      // Top island divider
      { id: 'h3-island-top', x: 320, y: 160, width: 160, height: 110 },
      // Bottom island divider
      { id: 'h3-island-bot', x: 320, y: 330, width: 160, height: 110 },
    ],
    movingObstacles: [],
    hazards: [
      // Sand traps on wide curved routes
      {
        id: 'h3-sand-top',
        type: 'sand',
        x: 350,
        y: 105,
        width: 100,
        height: 50,
        penaltyStrokes: 0,
        frictionMultiplier: 3.5,
      },
      {
        id: 'h3-sand-bot',
        type: 'sand',
        x: 350,
        y: 445,
        width: 100,
        height: 50,
        penaltyStrokes: 0,
        frictionMultiplier: 3.5,
      },
    ],
    boostStrips: [],
  },

  // ─── HOLE 4: MOVING GATE ───────────────────────────────────────
  {
    id: 'hole-4-moving-gate',
    number: 4,
    name: 'Hole 4 — Moving Gate ⏱️',
    par: 3,
    description: 'ประตูกลเลื่อนขึ้นลงขวางทาง ตีในจังหวะที่ประตูเปิดพอดีเพื่อผ่านฉลุย',
    strategicHint: 'สังเกตคาบเวลาการเลื่อนของประตู (3 วินาที) แล้วปล่อยพลังในจังหวะเริ่มเปิด',
    teePosition: { x: 120, y: 300 },
    cupPosition: { x: 680, y: 300 },
    walls: [
      { x1: 60, y1: 140, x2: 740, y2: 140 },
      { x1: 740, y1: 140, x2: 740, y2: 460 },
      { x1: 740, y1: 460, x2: 60, y2: 460 },
      { x1: 60, y1: 460, x2: 60, y2: 140 },
    ],
    obstacles: [
      // Fixed top & bottom gateposts
      { id: 'h4-post-top', x: 390, y: 140, width: 20, height: 60 },
      { id: 'h4-post-bot', x: 390, y: 400, width: 20, height: 60 },
    ],
    movingObstacles: [
      // Moving sliding barrier
      {
        id: 'h4-gate-slider',
        type: 'slider',
        x: 390,
        y: 200,
        width: 20,
        height: 90,
        rangeX: 0,
        rangeY: 110,
        speed: 1,
        periodMs: 3000,
      },
    ],
    hazards: [],
    boostStrips: [],
  },

  // ─── HOLE 5: BOOST STRIP ───────────────────────────────────────
  {
    id: 'hole-5-boost-strip',
    number: 5,
    name: 'Hole 5 — Boost Strip ⚡',
    par: 3,
    description: 'แผ่นเร่งความเร็วส่งลูกพุ่งทะยาน แต่ระวังอย่าตีแรงเกินจนเลยไปตกบ่อทรายด้านหลัง',
    strategicHint: 'ใช้แรงเพียง 25-35% แล้วให้แผ่นบูสต์เพิ่มความเร็วส่งลูกตรงสู่หลุม',
    teePosition: { x: 120, y: 300 },
    cupPosition: { x: 650, y: 300 },
    walls: [
      { x1: 60, y1: 120, x2: 740, y2: 120 },
      { x1: 740, y1: 120, x2: 740, y2: 480 },
      { x1: 740, y1: 480, x2: 60, y2: 480 },
      { x1: 60, y1: 480, x2: 60, y2: 120 },
    ],
    obstacles: [
      { id: 'h5-funnel-top', x: 260, y: 120, width: 30, height: 90 },
      { id: 'h5-funnel-bot', x: 260, y: 390, width: 30, height: 90 },
    ],
    movingObstacles: [],
    hazards: [
      // Deep bunker behind the hole to catch overshoots
      {
        id: 'h5-rear-sand',
        type: 'sand',
        x: 690,
        y: 180,
        width: 45,
        height: 240,
        penaltyStrokes: 0,
        frictionMultiplier: 4.0,
      },
    ],
    boostStrips: [
      // Boost acceleration strip in center fairway
      {
        id: 'h5-boost-1',
        x: 320,
        y: 265,
        width: 140,
        height: 70,
        directionAngle: 0, // Boost to the right
        boostMagnitude: 0.55,
      },
    ],
  },

  // ─── HOLE 6: NARROW BRIDGE ─────────────────────────────────────
  {
    id: 'hole-6-narrow-bridge',
    number: 6,
    name: 'Hole 6 — Narrow Bridge 🌉',
    par: 3,
    description: 'สะพานแคบข้ามบ่อน้ำทั้งสองฝั่ง ตีเบี้ยวเพียงนิดเดียวลูกจะจมน้ำโดนปรับแต้ม!',
    strategicHint: 'ตั้งสมาธิเล็งมุมแนวนอน 0 องศาให้เป๊ะ หรือชิ่งขอบนำทางอย่างระมัดระวัง',
    teePosition: { x: 120, y: 300 },
    cupPosition: { x: 680, y: 300 },
    walls: [
      // Left Tee Area
      { x1: 60, y1: 150, x2: 240, y2: 150 },
      { x1: 60, y1: 450, x2: 240, y2: 450 },
      { x1: 60, y1: 150, x2: 60, y2: 450 },
      
      // Bridge Fairway walls
      { x1: 240, y1: 150, x2: 240, y2: 260 },
      { x1: 240, y1: 260, x2: 560, y2: 260 },
      { x1: 560, y1: 260, x2: 560, y2: 150 },
      { x1: 560, y1: 150, x2: 740, y2: 150 },

      { x1: 240, y1: 450, x2: 240, y2: 340 },
      { x1: 240, y1: 340, x2: 560, y2: 340 },
      { x1: 560, y1: 340, x2: 560, y2: 450 },
      { x1: 560, y1: 450, x2: 740, y2: 450 },

      // Right Green Area
      { x1: 740, y1: 150, x2: 740, y2: 450 },
    ],
    obstacles: [],
    movingObstacles: [],
    hazards: [
      // Top Water Hazard
      {
        id: 'h6-water-top',
        type: 'water',
        x: 240,
        y: 60,
        width: 320,
        height: 195,
        penaltyStrokes: 1,
        resetPosition: { x: 160, y: 300 },
      },
      // Bottom Water Hazard
      {
        id: 'h6-water-bot',
        type: 'water',
        x: 240,
        y: 345,
        width: 320,
        height: 195,
        penaltyStrokes: 1,
        resetPosition: { x: 160, y: 300 },
      },
    ],
    boostStrips: [],
  },

  // ─── HOLE 7: HAZARD ────────────────────────────────────────────
  {
    id: 'hole-7-hazard',
    number: 7,
    name: 'Hole 7 — Hazard ⚠️',
    par: 4,
    description: 'สมรภูมิหลุมทรายและแอ่งน้ำ วางแผนตี 2 ช็อตอย่างปลอดภัย หรือเสี่ยงตีข้ามน้ำ!',
    strategicHint: 'ช็อตแรกวางตัวหน้าแอ่งน้ำ ช็อตสองพัตต์เนียนๆ เข้าหากรีน',
    teePosition: { x: 110, y: 180 },
    cupPosition: { x: 690, y: 440 },
    walls: [
      { x1: 50, y1: 80, x2: 750, y2: 80 },
      { x1: 750, y1: 80, x2: 750, y2: 520 },
      { x1: 750, y1: 520, x2: 50, y2: 520 },
      { x1: 50, y1: 520, x2: 50, y2: 80 },
    ],
    obstacles: [
      { id: 'h7-island-rock', x: 380, y: 270, width: 40, height: 60 },
    ],
    movingObstacles: [],
    hazards: [
      // Center Water Pond
      {
        id: 'h7-center-water',
        type: 'water',
        x: 300,
        y: 220,
        width: 200,
        height: 160,
        penaltyStrokes: 1,
        resetPosition: { x: 180, y: 180 },
      },
      // Sand Traps surrounding the green
      {
        id: 'h7-sand-top',
        type: 'sand',
        x: 600,
        y: 340,
        width: 60,
        height: 60,
        penaltyStrokes: 0,
        frictionMultiplier: 3.5,
      },
      {
        id: 'h7-sand-bot',
        type: 'sand',
        x: 670,
        y: 470,
        width: 70,
        height: 45,
        penaltyStrokes: 0,
        frictionMultiplier: 3.5,
      },
    ],
    boostStrips: [],
  },

  // ─── HOLE 8: SPIRAL ────────────────────────────────────────────
  {
    id: 'hole-8-spiral',
    number: 8,
    name: 'Hole 8 — Spiral 🌀',
    par: 3,
    description: 'รางเกลียววงกลมทรงก้นหอย ใช้แรงส่งกำลังดีเพื่อให้ลูกไหลวนสู่หลุมตรงกลาง',
    strategicHint: 'ตีชิ่งตามแนวกำแพงโค้งเกลียวด้วยแรงปานกลาง (~55%) เพื่อให้ลูกวนเข้าสู่ใจกลาง',
    teePosition: { x: 100, y: 480 },
    cupPosition: { x: 420, y: 300 },
    walls: [
      // Outer border
      { x1: 50, y1: 70, x2: 750, y2: 70 },
      { x1: 750, y1: 70, x2: 750, y2: 530 },
      { x1: 750, y1: 530, x2: 50, y2: 530 },
      { x1: 50, y1: 530, x2: 50, y2: 70 },

      // Inner Spiral Walls
      // Outer layer loop
      { x1: 170, y1: 150, x2: 670, y2: 150 },
      { x1: 670, y1: 150, x2: 670, y2: 450 },
      { x1: 670, y1: 450, x2: 240, y2: 450 },
      
      // Middle layer loop
      { x1: 240, y1: 450, x2: 240, y2: 220 },
      { x1: 240, y1: 220, x2: 590, y2: 220 },
      { x1: 590, y1: 220, x2: 590, y2: 380 },
      { x1: 590, y1: 380, x2: 310, y2: 380 },

      // Core layer entrance
      { x1: 310, y1: 380, x2: 310, y2: 290 },
      { x1: 310, y1: 290, x2: 510, y2: 290 },
    ],
    obstacles: [
      { id: 'h8-pin-bumper', x: 490, y: 320, width: 25, height: 25, isBumper: true, restitution: 1.15 },
    ],
    movingObstacles: [],
    hazards: [],
    boostStrips: [
      // Booster in outer loop
      {
        id: 'h8-boost-spiral',
        x: 610,
        y: 155,
        width: 55,
        height: 50,
        directionAngle: Math.PI / 2, // Downward boost
        boostMagnitude: 0.4,
      },
    ],
  },

  // ─── HOLE 9: FINAL CHALLENGE ───────────────────────────────────
  {
    id: 'hole-9-final-challenge',
    number: 9,
    name: 'Hole 9 — Final Challenge 🏆',
    par: 4,
    description: 'บททดสอบระดับมาสเตอร์: ประตูกลเคลื่อนที่ บูสต์เร่งความเร็ว ทางลัดสะพานแฟร์เวย์ และกรีนเกาะกลางน้ำ!',
    strategicHint: 'ผู้กล้าสามารถเล็งจังหวะประตูกลเปิดเพื่อตีตรงผ่านสะพานกลางทำ Eagle ชี้ชะตาแชมป์เปี้ยน!',
    teePosition: { x: 100, y: 300 },
    cupPosition: { x: 700, y: 300 },
    walls: [
      { x1: 50, y1: 70, x2: 750, y2: 70 },
      { x1: 750, y1: 70, x2: 750, y2: 530 },
      { x1: 750, y1: 530, x2: 50, y2: 530 },
      { x1: 50, y1: 530, x2: 50, y2: 70 },
    ],
    obstacles: [
      // Fortress dividers
      { id: 'h9-wall-top', x: 260, y: 70, width: 25, height: 160 },
      { id: 'h9-wall-bot', x: 260, y: 370, width: 25, height: 160 },

      // Island fortress bumpers
      { id: 'h9-island-top', x: 480, y: 150, width: 30, height: 30, isBumper: true, restitution: 1.2 },
      { id: 'h9-island-bot', x: 480, y: 420, width: 30, height: 30, isBumper: true, restitution: 1.2 },
    ],
    movingObstacles: [
      // Dynamic moving gate guarding the high-risk direct shortcut
      {
        id: 'h9-master-gate',
        type: 'slider',
        x: 260,
        y: 230,
        width: 25,
        height: 80,
        rangeX: 0,
        rangeY: 80,
        speed: 1.2,
        periodMs: 2500,
      },
    ],
    hazards: [
      // Upper Moat Water Hazard
      {
        id: 'h9-water-top',
        type: 'water',
        x: 350,
        y: 150,
        width: 240,
        height: 100,
        penaltyStrokes: 1,
        resetPosition: { x: 180, y: 300 },
      },
      // Lower Moat Water Hazard
      {
        id: 'h9-water-bot',
        type: 'water',
        x: 350,
        y: 350,
        width: 240,
        height: 100,
        penaltyStrokes: 1,
        resetPosition: { x: 180, y: 300 },
      },
      // Sand trap guards
      {
        id: 'h9-sand-guard',
        type: 'sand',
        x: 640,
        y: 220,
        width: 40,
        height: 160,
        penaltyStrokes: 0,
        frictionMultiplier: 3.5,
      },
    ],
    boostStrips: [
      // Boost pad on safe upper route
      {
        id: 'h9-boost-top',
        x: 340,
        y: 85,
        width: 120,
        height: 60,
        directionAngle: 0,
        boostMagnitude: 0.5,
      },
      // Boost pad on safe lower route
      {
        id: 'h9-boost-bot',
        x: 340,
        y: 455,
        width: 120,
        height: 60,
        directionAngle: 0,
        boostMagnitude: 0.5,
      },
    ],
  },
];

export function getGolfHole(holeNumberOrId: number | string): GolfHole {
  if (typeof holeNumberOrId === 'number') {
    return GOLF_HOLES[holeNumberOrId - 1] || GOLF_HOLES[0];
  }
  const found = GOLF_HOLES.find((h) => h.id === holeNumberOrId || `hole-${h.number}` === holeNumberOrId);
  return found || GOLF_HOLES[0];
}
