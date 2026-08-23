/**
 * THE HAUNTING 3.0 — 10 Ghost Behavior & Visual Archetypes
 *
 * Implements 10 distinct ghost archetypes with unique behaviors, postures,
 * movement speeds, scare tactics, and acoustic signatures.
 */

export type GhostArchetypeId =
  | 'STALKER'
  | 'RUNNER'
  | 'CRAWLER'
  | 'HANGING'
  | 'WATCHER'
  | 'MIMIC'
  | 'AMBUSHER'
  | 'WANDERER'
  | 'HUNTER'
  | 'PHANTOM';

export type GhostPostureType =
  | 'STANDING_SLENDER'
  | 'HUNCHED_SPRINTER'
  | 'HORIZONTAL_CRAWL'
  | 'INVERTED_CEILING_HANG'
  | 'TALL_WATCHER'
  | 'FLOATING_SHROUD';

export interface GhostArchetypeDef {
  id: GhostArchetypeId;
  name: string;
  thaiName: string;
  emoji: string;
  posture: GhostPostureType;
  baseSpeed: number;
  chaseSpeed: number;
  stalkDistance: number;
  lethalRadius: number;
  attackLikelihood: number; // 0.0 (Harmless/Watcher) to 1.0 (Lethal Hunter)
  heightMeters: number;
  footstepType: 'NONE' | 'SOFT_SCUFF' | 'HEAVY_THUD' | 'RAPID_PATTER' | 'WET_DRAG';
  vocalType: 'WHISPER' | 'SHRIEK' | 'GROWL' | 'GASP' | 'CLICKING' | 'LAUGH';
  description: string;
  specialTrait: string;
}

export const GHOST_ARCHETYPES: Record<GhostArchetypeId, GhostArchetypeDef> = {
  STALKER: {
    id: 'STALKER',
    name: 'The Stalker',
    thaiName: 'เงาสะกดรอย',
    emoji: '👤',
    posture: 'STANDING_SLENDER',
    baseSpeed: 0.04,
    chaseSpeed: 0.09,
    stalkDistance: 14,
    lethalRadius: 1.2,
    attackLikelihood: 0.35,
    heightMeters: 1.85,
    footstepType: 'SOFT_SCUFF',
    vocalType: 'WHISPER',
    description: 'แอบติดตามผู้เล่นจากระยะไกลในเงามืด มักหายตัวไปเมื่อไฟฉายส่องโดนจัง ๆ',
    specialTrait: 'VANISH_ON_DIRECT_LIGHT',
  },
  RUNNER: {
    id: 'RUNNER',
    name: 'The Sprinter',
    thaiName: 'ผีคลั่งวิ่งชาร์จ',
    emoji: '🏃‍♂️💨',
    posture: 'HUNCHED_SPRINTER',
    baseSpeed: 0.06,
    chaseSpeed: 0.13,
    stalkDistance: 10,
    lethalRadius: 1.4,
    attackLikelihood: 0.75,
    heightMeters: 1.7,
    footstepType: 'RAPID_PATTER',
    vocalType: 'SHRIEK',
    description: 'ก้มตัววิ่งด้วยความเร็วสูงเมื่อเห็นผู้เล่น ทำให้เกิดการไล่ล่าที่ตื่นเต้น',
    specialTrait: 'FAST_CHASE_ACCELERATION',
  },
  CRAWLER: {
    id: 'CRAWLER',
    name: 'The Ground Crawler',
    thaiName: 'ผีคลานสยอง',
    emoji: '🕷️',
    posture: 'HORIZONTAL_CRAWL',
    baseSpeed: 0.045,
    chaseSpeed: 0.105,
    stalkDistance: 8,
    lethalRadius: 1.3,
    attackLikelihood: 0.55,
    heightMeters: 0.45,
    footstepType: 'WET_DRAG',
    vocalType: 'CLICKING',
    description: 'คลานราบไปกับพื้น ลอดใต้โต๊ะและเฟอร์นิเจอร์ได้อย่างน่าขนลุก',
    specialTrait: 'LOW_PROFILE_AMBUSH',
  },
  HANGING: {
    id: 'HANGING',
    name: 'The Inverted Apparition',
    thaiName: 'วิญญาณห้อยหัว',
    emoji: '🦇',
    posture: 'INVERTED_CEILING_HANG',
    baseSpeed: 0.02,
    chaseSpeed: 0.08,
    stalkDistance: 6,
    lethalRadius: 1.1,
    attackLikelihood: 0.3,
    heightMeters: 1.8,
    footstepType: 'NONE',
    vocalType: 'GASP',
    description: 'ห้อยหัวลงมาจากเพดานหรือกิ่งไม้ใหญ่ในสวน มักปรากฏแวบเดียวแล้วเลือนหาย',
    specialTrait: 'CEILING_SPAWN_SCARE',
  },
  WATCHER: {
    id: 'WATCHER',
    name: 'The Tall Watcher',
    thaiName: 'ร่างเงาสูงตระหง่าน',
    emoji: '👁️',
    posture: 'TALL_WATCHER',
    baseSpeed: 0.015,
    chaseSpeed: 0.06,
    stalkDistance: 20,
    lethalRadius: 0.8,
    attackLikelihood: 0.15,
    heightMeters: 2.6,
    footstepType: 'NONE',
    vocalType: 'WHISPER',
    description: 'ยืนนิ่งมองจากริมรั้วหรือนอกหน้าต่าง สร้างความกดดันแต่ไม่ทำร้ายทันที',
    specialTrait: 'OBSERVE_FROM_DISTANCE',
  },
  MIMIC: {
    id: 'MIMIC',
    name: 'The Shadow Mimic',
    thaiName: 'เงาลวงตา',
    emoji: '👥',
    posture: 'STANDING_SLENDER',
    baseSpeed: 0.045,
    chaseSpeed: 0.095,
    stalkDistance: 12,
    lethalRadius: 1.2,
    attackLikelihood: 0.4,
    heightMeters: 1.75,
    footstepType: 'SOFT_SCUFF',
    vocalType: 'LAUGH',
    description: 'ปลอมเป็นเงาร่างคล้ายเพื่อนร่วมทีม หลอกให้ผู้เล่นเดินเข้าไปหา',
    specialTrait: 'FAKE_TEAMMATE_SILHOUETTE',
  },
  AMBUSHER: {
    id: 'AMBUSHER',
    name: 'The Corner Lurker',
    thaiName: 'ผีดักซุ่มมุมมืด',
    emoji: '👹',
    posture: 'HUNCHED_SPRINTER',
    baseSpeed: 0.03,
    chaseSpeed: 0.11,
    stalkDistance: 5,
    lethalRadius: 1.5,
    attackLikelihood: 0.65,
    heightMeters: 1.75,
    footstepType: 'HEAVY_THUD',
    vocalType: 'GROWL',
    description: 'ซ่อนอยู่หลังประตูหรือมุมเลี้ยว พุ่งชาร์จใส่ระยะประชิดเมื่อเดินผ่าน',
    specialTrait: 'CORNER_LUNGE_JUMPSCARE',
  },
  WANDERER: {
    id: 'WANDERER',
    name: 'The Lost Wanderer',
    thaiName: 'วิญญาณผู้หลงทาง',
    emoji: '🚶‍♂️',
    posture: 'FLOATING_SHROUD',
    baseSpeed: 0.035,
    chaseSpeed: 0.07,
    stalkDistance: 16,
    lethalRadius: 1.0,
    attackLikelihood: 0.1,
    heightMeters: 1.8,
    footstepType: 'SOFT_SCUFF',
    vocalType: 'GASP',
    description: 'เดินลอยผ่านทางเดินอย่างช้า ๆ ไม่สนใจผู้เล่น สร้างบรรยากาศหลอนจับใจ',
    specialTrait: 'PASSIVE_HALLWAY_PASS',
  },
  HUNTER: {
    id: 'HUNTER',
    name: 'The Climax Slayer',
    thaiName: 'มัจจุราชตามล่า',
    emoji: '💀⚡',
    posture: 'HUNCHED_SPRINTER',
    baseSpeed: 0.065,
    chaseSpeed: 0.135,
    stalkDistance: 12,
    lethalRadius: 1.6,
    attackLikelihood: 0.95,
    heightMeters: 2.1,
    footstepType: 'HEAVY_THUD',
    vocalType: 'SHRIEK',
    description: 'ศัตรูหลักช่วงท้ายเกมหลังผู้เล่นเปิดทางออก จะตามล่าอย่างไม่ลดละ',
    specialTrait: 'RELENTLESS_FINAL_HUNT',
  },
  PHANTOM: {
    id: 'PHANTOM',
    name: 'The Poltergeist Phantom',
    thaiName: 'ปีศาจปั่นประสาท',
    emoji: '🎭',
    posture: 'FLOATING_SHROUD',
    baseSpeed: 0.04,
    chaseSpeed: 0.085,
    stalkDistance: 15,
    lethalRadius: 1.0,
    attackLikelihood: 0.25,
    heightMeters: 1.85,
    footstepType: 'NONE',
    vocalType: 'LAUGH',
    description: 'ชอบทำไฟกระพริบ เคาะประตูจากระยะไกล และทำให้เกิดเสียงกระซิบข้างหู',
    specialTrait: 'ENVIRONMENTAL_POLTERGEIST',
  },
};

export const ALL_ARCHETYPE_IDS: GhostArchetypeId[] = Object.keys(GHOST_ARCHETYPES) as GhostArchetypeId[];
