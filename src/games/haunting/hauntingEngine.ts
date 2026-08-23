/**
 * THE HAUNTING 2.0 — Free-Roam Co-op Horror Engine
 *
 * Free-roam 1–6 player horror exploration without global match timer.
 * Objective: Find 3 Energy Fuses (⚡) to power the Emergency Exit Door (🚪)
 * while surviving dynamic ghost stalking, build-up events, and lethal chases.
 *
 * Includes Downed & Revive mechanics, Fear & Tension calculation,
 * and deterministic PRNG map layout.
 */

import type { HorrorScenarioId } from './hauntingScenarios';

// ─── Ghost & Evidence Types ──────────────────────────────────────────────────

export type GhostId =
  | 'WANDERER'
  | 'SHADOW_DEMON'
  | 'VENGEFUL_SPIRIT'
  | 'REVENANT'
  | 'GRUDGE'
  | 'PHANTOM';

export interface GhostDef {
  id: GhostId;
  name: string;
  emoji: string;
  huntSpeed: number;       // Base speed multiplier (1.0 = normal player speed)
  stalkDistance: number;   // Preferred stalking distance
  chaseDurationSec: number;// Duration of active chase
  specialAbility: string;
  description: string;
}

export const GHOST_DEFS: Record<GhostId, GhostDef> = {
  WANDERER: {
    id: 'WANDERER',
    name: 'วิญญาณเร่ร่อน',
    emoji: '👻',
    huntSpeed: 0.95,
    stalkDistance: 12,
    chaseDurationSec: 12,
    specialAbility: 'TELEPORT_FLANK',
    description: 'เคลื่อนที่ไร้ทิศทาง แอบวาร์ปมาดักหน้าผู้เล่น',
  },
  SHADOW_DEMON: {
    id: 'SHADOW_DEMON',
    name: 'ปีศาจเงา',
    emoji: '😈',
    huntSpeed: 1.25,
    stalkDistance: 8,
    chaseDurationSec: 15,
    specialAbility: 'SHADOW_DASH',
    description: 'แฝงตัวในมุมมืด พุ่งชาร์จอย่างรวดเร็วเมื่อเริ่มไล่ล่า',
  },
  VENGEFUL_SPIRIT: {
    id: 'VENGEFUL_SPIRIT',
    name: 'ผีดุ',
    emoji: '💀',
    huntSpeed: 1.15,
    stalkDistance: 10,
    chaseDurationSec: 14,
    specialAbility: 'RAGE_BURST',
    description: 'โกรธง่ายเมื่อผู้เล่นเข้าใกล้ตู้เซฟหรือฟิวส์ไฟฟ้า',
  },
  REVENANT: {
    id: 'REVENANT',
    name: 'ซอมบี้คลั่ง',
    emoji: '🧟',
    huntSpeed: 0.85,
    stalkDistance: 14,
    chaseDurationSec: 20,
    specialAbility: 'RELENTLESS_TRACK',
    description: 'เดินช้าแต่ตามรอยต่อเนื่องไม่หยุด',
  },
  GRUDGE: {
    id: 'GRUDGE',
    name: 'ผีแค้น',
    emoji: '👹',
    huntSpeed: 1.1,
    stalkDistance: 9,
    chaseDurationSec: 14,
    specialAbility: 'TARGET_ISOLATED',
    description: 'เลือกตามล่าคนที่อยู่คนเดียวหรือกลัวมากที่สุด',
  },
  PHANTOM: {
    id: 'PHANTOM',
    name: 'ผีหลอน',
    emoji: '🎭',
    huntSpeed: 1.05,
    stalkDistance: 11,
    chaseDurationSec: 13,
    specialAbility: 'HALLUCINATIONS',
    description: 'สร้างภาพลวงตาและเสียงเคาะรอบทิศทาง',
  },
};

export const ALL_GHOST_IDS: GhostId[] = Object.keys(GHOST_DEFS) as GhostId[];

// ─── Map & Room Types ────────────────────────────────────────────────────────

export interface MapRoom {
  id: string;
  name: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  type: 'hallway' | 'bedroom' | 'bathroom' | 'kitchen' | 'living' | 'basement' | 'attic' | 'closet' | 'exit' | 'fuse_box';
  hasDoor: boolean;
  doorOpen: boolean;
  lightOn: boolean;
  lightFlicker: boolean;
  hasFuse: boolean;           // Contains an objective fuse pickup
  fuseCollected?: boolean;
  isGhostRoom: boolean;
  connectedTo: string[];
}

export interface HauntingMapData {
  rooms: Record<string, MapRoom>;
  roomOrder: string[];
  ghostRoomId: string;
  exitRoomId: string;
  fuseBoxRoomId: string;      // Room where collected fuses are installed
  spawnRoomId: string;
  gridWidth: number;
  gridDepth: number;
  totalFusesRequired: number;
}

// ─── Player State ────────────────────────────────────────────────────────────

export const PLAYER_THEMES = [
  { index: 0, color: '#3b82f6', name: 'Blue', emoji: '🔵' },
  { index: 1, color: '#ec4899', name: 'Pink', emoji: '🩷' },
  { index: 2, color: '#10b981', name: 'Green', emoji: '🟢' },
  { index: 3, color: '#f59e0b', name: 'Yellow', emoji: '🟡' },
  { index: 4, color: '#a855f7', name: 'Purple', emoji: '🟣' },
  { index: 5, color: '#06b6d4', name: 'Cyan', emoji: '🩵' },
];

export interface HauntingPlayerState {
  playerId: string;
  name: string;
  playerIndex: number;
  themeColor: string;
  avatarEmoji: string;

  // 3D Coordinates
  posX: number;
  posY: number;
  posZ: number;
  rotY: number;
  rotX: number;

  // Health & Psychology
  fearLevel: number;          // 0 to 100
  sanity: number;             // 0 to 100
  isAlive: boolean;
  isDowned: boolean;          // Downed on ghost catch, can be revived
  downedAt?: number;
  reviveProgress: number;     // 0 to 100
  reviveChancesRemaining: number; // For Solo self-revive (starts at 2)

  // Equipment & Inventory
  flashlightOn: boolean;
  flashlightBattery: number;  // 0 to 100
  hasFuseInHand: boolean;
  fusesCarried: number;

  currentRoomId: string;
  lastCallout?: { message: string; timestamp: number };
  lastSyncAt: number;
}

// ─── Ghost AI State Machine ──────────────────────────────────────────────────

export type GhostBehaviorState =
  | 'IDLE_PATROL'    // Wandering between rooms calmly
  | 'STALKING'       // Lurking near a target player in shadows
  | 'BUILD_UP'       // Building tension before scare/chase
  | 'JUMPSCARE'      // Executing quick scare
  | 'CHASING'        // Full sprint chasing target
  | 'SEARCHING'      // Searching area after losing sight
  | 'COOLDOWN';      // Recovery period after chase/scare

export interface GhostAIState {
  ghostId: GhostId;
  behavior: GhostBehaviorState;
  currentRoomId: string;
  posX: number;
  posZ: number;
  targetPlayerId: string | null;
  stateTimerMs: number;
  anger: number;              // 0 to 100
  isVisible: boolean;
  isHunting: boolean;
  favoriteRoomId: string;
  patrolPath: string[];
  patrolIndex: number;
}

// ─── Free-Roam Match State ───────────────────────────────────────────────────

export type HauntingMatchStatus = 'WAITING' | 'EXPLORING' | 'CHASE_ACTIVE' | 'ESCAPED' | 'FAILED';

export interface HauntingMatchState {
  matchId: string;
  seed: number;
  status: HauntingMatchStatus;
  startedAt: number;
  elapsedSec: number;

  map: HauntingMapData;
  ghost: GhostAIState;
  players: Record<string, HauntingPlayerState>;

  fusesCollected: number;
  fusesInstalled: number;
  exitUnlocked: boolean;
  exitDoorOpen: boolean;

  escapedPlayers: string[];
  downedPlayers: string[];

  activeScenarioId: HorrorScenarioId | null;
  lastScareAt: number;
  narrativeLog: string[];
}

// ─── Deterministic PRNG ─────────────────────────────────────────────────────

export function createPRNG(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
  };
}

// ─── Procedural Map Generation (With Fuses & Fuse Box) ──────────────────────

const ROOM_TEMPLATES: { type: MapRoom['type']; name: string; minSize: number; maxSize: number }[] = [
  { type: 'hallway', name: 'ทางเดินชั้นล่าง', minSize: 2, maxSize: 3 },
  { type: 'living', name: 'ห้องนั่งเล่นเก่า', minSize: 3, maxSize: 4 },
  { type: 'kitchen', name: 'ห้องครัวมืด', minSize: 3, maxSize: 4 },
  { type: 'bedroom', name: 'ห้องนอนใหญ่', minSize: 3, maxSize: 4 },
  { type: 'bathroom', name: 'ห้องน้ำชื้นแฉะ', minSize: 2, maxSize: 3 },
  { type: 'basement', name: 'ห้องใต้ดิน', minSize: 3, maxSize: 5 },
  { type: 'attic', name: 'ห้องใต้หลังคา', minSize: 3, maxSize: 4 },
  { type: 'closet', name: 'ห้องเก็บของ', minSize: 2, maxSize: 2 },
];

export function generateProceduralMap(seed: number): HauntingMapData {
  const prng = createPRNG(seed);
  const rooms: Record<string, MapRoom> = {};
  const roomOrder: string[] = [];

  const numRooms = 9 + Math.floor(prng() * 4);
  const gridWidth = 5;
  const gridDepth = 4;
  const occupied: Set<string> = new Set();

  // 1. Entrance Spawn Room
  const spawnId = 'room_spawn';
  rooms[spawnId] = {
    id: spawnId,
    name: 'ทางเข้าบ้านร้าง 🏠',
    type: 'hallway',
    x: 2,
    z: 0,
    width: 3,
    depth: 2,
    hasDoor: false,
    doorOpen: true,
    lightOn: true,
    lightFlicker: false,
    hasFuse: false,
    isGhostRoom: false,
    connectedTo: [],
  };
  roomOrder.push(spawnId);
  occupied.add('2,0');

  let lastX = 2, lastZ = 0;
  const directions = [
    { dx: 1, dz: 0 }, { dx: -1, dz: 0 },
    { dx: 0, dz: 1 }, { dx: 0, dz: -1 },
  ];

  for (let i = 1; i < numRooms; i++) {
    let placed = false;
    for (let attempt = 0; attempt < 25; attempt++) {
      const dir = directions[Math.floor(prng() * directions.length)];
      const nx = lastX + dir.dx;
      const nz = lastZ + dir.dz;
      const key = `${nx},${nz}`;

      if (nx >= 0 && nx < gridWidth && nz >= 0 && nz < gridDepth && !occupied.has(key)) {
        const template = ROOM_TEMPLATES[Math.floor(prng() * ROOM_TEMPLATES.length)];
        const roomId = `room_${i}`;

        rooms[roomId] = {
          id: roomId,
          name: `${template.name} ${i}`,
          type: template.type,
          x: nx,
          z: nz,
          width: template.minSize,
          depth: template.minSize,
          hasDoor: template.type !== 'hallway',
          doorOpen: prng() > 0.4,
          lightOn: prng() > 0.35,
          lightFlicker: false,
          hasFuse: false,
          isGhostRoom: false,
          connectedTo: [],
        };

        roomOrder.push(roomId);
        occupied.add(key);

        // Connect graph
        const prevId = roomOrder[roomOrder.length - 2];
        rooms[roomId].connectedTo.push(prevId);
        rooms[prevId].connectedTo.push(roomId);

        lastX = nx;
        lastZ = nz;
        placed = true;
        break;
      }
    }

    if (!placed) {
      const existingIdx = Math.floor(prng() * roomOrder.length);
      const er = rooms[roomOrder[existingIdx]];
      lastX = er.x;
      lastZ = er.z;
    }
  }

  // 2. Designate Ghost Room (furthest depth)
  const nonSpawnRooms = roomOrder.filter((id) => id !== spawnId);
  const ghostRoomId = nonSpawnRooms[Math.floor(prng() * (nonSpawnRooms.length - 2)) + 1] || nonSpawnRooms[1];
  rooms[ghostRoomId].isGhostRoom = true;
  rooms[ghostRoomId].lightOn = false;

  // 3. Designate Fuse Box Room
  const fuseBoxCandidates = nonSpawnRooms.filter((id) => id !== ghostRoomId);
  const fuseBoxRoomId = fuseBoxCandidates[0] || nonSpawnRooms[0];
  rooms[fuseBoxRoomId].type = 'fuse_box';
  rooms[fuseBoxRoomId].name = 'แผงควบคุมไฟฟ้าหลัก ⚡';

  // 4. Designate Exit Room (emergency back exit)
  const exitCandidates = nonSpawnRooms.filter((id) => id !== ghostRoomId && id !== fuseBoxRoomId);
  const exitRoomId = exitCandidates[exitCandidates.length - 1] || exitCandidates[0];
  rooms[exitRoomId].type = 'exit';
  rooms[exitRoomId].name = 'ประตูทางออกฉุกเฉิน 🚪';

  // 5. Place 3 Objective Fuses across distinct rooms
  const fuseRooms = nonSpawnRooms
    .filter((id) => id !== exitRoomId && id !== fuseBoxRoomId)
    .sort(() => prng() - 0.5)
    .slice(0, 3);

  fuseRooms.forEach((rId) => {
    if (rooms[rId]) {
      rooms[rId].hasFuse = true;
    }
  });

  return {
    rooms,
    roomOrder,
    ghostRoomId,
    exitRoomId,
    fuseBoxRoomId,
    spawnRoomId: spawnId,
    gridWidth,
    gridDepth,
    totalFusesRequired: 3,
  };
}

// ─── Match Initialization ────────────────────────────────────────────────────

export function initializeHauntingMatch(
  seed: number,
  playerList: { playerId: string; name: string }[]
): HauntingMatchState {
  const prng = createPRNG(seed);
  const map = generateProceduralMap(seed);

  const ghostId = ALL_GHOST_IDS[Math.floor(prng() * ALL_GHOST_IDS.length)];
  const ghostRoom = map.rooms[map.ghostRoomId];

  const ghost: GhostAIState = {
    ghostId,
    behavior: 'IDLE_PATROL',
    currentRoomId: map.ghostRoomId,
    posX: ghostRoom.x * 6 + 3,
    posZ: ghostRoom.z * 6 + 3,
    targetPlayerId: null,
    stateTimerMs: 0,
    anger: 0,
    isVisible: false,
    isHunting: false,
    favoriteRoomId: map.ghostRoomId,
    patrolPath: map.roomOrder.filter((id) => id !== map.spawnRoomId).sort(() => prng() - 0.5),
    patrolIndex: 0,
  };

  const players: Record<string, HauntingPlayerState> = {};
  const spawnRoom = map.rooms[map.spawnRoomId];

  playerList.forEach((p, idx) => {
    const theme = PLAYER_THEMES[idx % PLAYER_THEMES.length];
    players[p.playerId] = {
      playerId: p.playerId,
      name: p.name,
      playerIndex: idx,
      themeColor: theme.color,
      avatarEmoji: theme.emoji,
      posX: spawnRoom.x * 6 + 1.5 + (idx % 3) * 1.5,
      posY: 1.0,
      posZ: spawnRoom.z * 6 + 1.5 + Math.floor(idx / 3) * 1.5,
      rotY: 0,
      rotX: 0,
      fearLevel: 0,
      sanity: 100,
      isAlive: true,
      isDowned: false,
      reviveProgress: 0,
      reviveChancesRemaining: playerList.length === 1 ? 2 : 0,
      flashlightOn: true,
      flashlightBattery: 100,
      hasFuseInHand: false,
      fusesCarried: 0,
      currentRoomId: map.spawnRoomId,
      lastSyncAt: Date.now(),
    };
  });

  return {
    matchId: `haunting2_${seed}_${Date.now()}`,
    seed,
    status: 'WAITING',
    startedAt: Date.now(),
    elapsedSec: 0,
    map,
    ghost,
    players,
    fusesCollected: 0,
    fusesInstalled: 0,
    exitUnlocked: false,
    exitDoorOpen: false,
    escapedPlayers: [],
    downedPlayers: [],
    activeScenarioId: null,
    lastScareAt: 0,
    narrativeLog: ['🏚️ เดินสำรวจบ้านร้าง... ค้นหาฟิวส์ไฟฟ้า 3 ตัว เพื่อเปิดประตูทางออกฉุกเฉิน'],
  };
}

// ─── Real-Time Fear & Tension Calculation ───────────────────────────────────

export function calculatePlayerFear(
  player: HauntingPlayerState,
  ghost: GhostAIState,
  room: MapRoom | null,
  isChasing: boolean,
  nearbyTeammatesCount: number
): number {
  let fear = 0;

  // 1. Ghost Distance
  const dx = player.posX - ghost.posX;
  const dz = player.posZ - ghost.posZ;
  const dist = Math.sqrt(dx * dx + dz * dz);

  if (dist < 20) {
    fear += (20 - dist) * 3.5;
  }
  if (player.currentRoomId === ghost.currentRoomId) {
    fear += 30;
  }

  // 2. Darkness & Flashlight
  if (room && !room.lightOn) {
    fear += player.flashlightOn ? 8 : 25;
  }

  // 3. Isolation in multiplayer
  if (nearbyTeammatesCount === 0) {
    fear += 12;
  } else {
    fear = Math.max(0, fear - nearbyTeammatesCount * 8);
  }

  // 4. Chase spike
  if (isChasing && ghost.targetPlayerId === player.playerId) {
    fear = 100;
  }

  return Math.min(100, Math.max(0, Math.round(fear)));
}

// ─── Ghost AI Update Machine ────────────────────────────────────────────────

export function updateGhostBehavior(
  ghost: GhostAIState,
  players: Record<string, HauntingPlayerState>,
  deltaMs: number,
  isSolo: boolean
): { updatedGhost: GhostAIState; triggeredChase: boolean } {
  const updated = { ...ghost };
  updated.stateTimerMs += deltaMs;
  let triggeredChase = false;
  const ghostDef = GHOST_DEFS[ghost.ghostId] || GHOST_DEFS['SHADOW_DEMON'];

  const alivePlayers = Object.values(players).filter((p) => p.isAlive && !p.isDowned);
  if (alivePlayers.length === 0) {
    updated.behavior = 'IDLE_PATROL';
    updated.isHunting = false;
    return { updatedGhost: updated, triggeredChase: false };
  }

  // Find target candidate
  let target = alivePlayers[0];
  if (ghostDef.specialAbility === 'TARGET_ISOLATED' && alivePlayers.length > 1) {
    // Find player with highest fear or furthest from others
    target = alivePlayers.reduce((a, b) => (a.fearLevel > b.fearLevel ? a : b));
  } else {
    // Nearest player
    let minDist = Infinity;
    for (const p of alivePlayers) {
      const d = Math.hypot(p.posX - ghost.posX, p.posZ - ghost.posZ);
      if (d < minDist) {
        minDist = d;
        target = p;
      }
    }
  }

  updated.targetPlayerId = target ? target.playerId : null;

  switch (updated.behavior) {
    case 'IDLE_PATROL': {
      updated.isHunting = false;
      updated.isVisible = false;
      // Change patrol room every 8-12 seconds
      if (updated.stateTimerMs > 9000) {
        updated.stateTimerMs = 0;
        updated.patrolIndex = (updated.patrolIndex + 1) % updated.patrolPath.length;
        updated.currentRoomId = updated.patrolPath[updated.patrolIndex];
      }

      // Check transition to STALKING
      if (target) {
        const dist = Math.hypot(target.posX - ghost.posX, target.posZ - ghost.posZ);
        if (dist < 15) {
          updated.behavior = 'STALKING';
          updated.stateTimerMs = 0;
        }
      }
      break;
    }

    case 'STALKING': {
      updated.isHunting = false;
      updated.isVisible = Math.random() < 0.15; // Occasional flicker in shadows

      if (target) {
        // Move slowly towards stalking distance
        const dx = target.posX - ghost.posX;
        const dz = target.posZ - ghost.posZ;
        const dist = Math.hypot(dx, dz);

        if (dist > ghostDef.stalkDistance) {
          const speed = 0.04 * (deltaMs / 16);
          updated.posX += (dx / dist) * speed;
          updated.posZ += (dz / dist) * speed;
        }

        // Build anger
        updated.anger = Math.min(100, updated.anger + 0.08 * (deltaMs / 100));

        // Trigger Chase if close or high anger
        if (dist < 5 || updated.anger >= 85 || updated.stateTimerMs > 18000) {
          updated.behavior = 'CHASING';
          updated.isHunting = true;
          updated.isVisible = true;
          updated.stateTimerMs = 0;
          triggeredChase = true;
        }
      }
      break;
    }

    case 'CHASING': {
      updated.isHunting = true;
      updated.isVisible = true;

      if (target) {
        const dx = target.posX - ghost.posX;
        const dz = target.posZ - ghost.posZ;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.4) {
          const chaseSpeed = ghostDef.huntSpeed * 0.12 * (deltaMs / 16);
          updated.posX += (dx / dist) * chaseSpeed;
          updated.posZ += (dz / dist) * chaseSpeed;
        }

        // End chase after duration
        if (updated.stateTimerMs > ghostDef.chaseDurationSec * 1000) {
          updated.behavior = 'COOLDOWN';
          updated.isHunting = false;
          updated.isVisible = false;
          updated.stateTimerMs = 0;
          updated.anger = 0;
        }
      }
      break;
    }

    case 'COOLDOWN': {
      updated.isHunting = false;
      updated.isVisible = false;
      if (updated.stateTimerMs > 8000) {
        updated.behavior = 'IDLE_PATROL';
        updated.stateTimerMs = 0;
      }
      break;
    }
  }

  return { updatedGhost: updated, triggeredChase };
}

// ─── Interaction & Objective Checks ──────────────────────────────────────────

export function tryCollectFuse(
  player: HauntingPlayerState,
  map: HauntingMapData
): { success: boolean; updatedRoomId?: string } {
  if (player.hasFuseInHand || !player.isAlive || player.isDowned) return { success: false };

  const currentRoom = map.rooms[player.currentRoomId];
  if (currentRoom && currentRoom.hasFuse && !currentRoom.fuseCollected) {
    return { success: true, updatedRoomId: currentRoom.id };
  }

  return { success: false };
}

export function tryInstallFuse(
  player: HauntingPlayerState,
  map: HauntingMapData,
  currentInstalled: number
): { success: boolean; newInstalledCount: number; isExitUnlocked: boolean } {
  if (!player.hasFuseInHand || !player.isAlive || player.isDowned) {
    return { success: false, newInstalledCount: currentInstalled, isExitUnlocked: false };
  }

  const currentRoom = map.rooms[player.currentRoomId];
  if (currentRoom && currentRoom.id === map.fuseBoxRoomId) {
    const newCount = currentInstalled + 1;
    const isUnlocked = newCount >= map.totalFusesRequired;
    return { success: true, newInstalledCount: newCount, isExitUnlocked: isUnlocked };
  }

  return { success: false, newInstalledCount: currentInstalled, isExitUnlocked: false };
}

export function checkGhostCatchPlayer(
  ghost: GhostAIState,
  player: HauntingPlayerState,
  catchRange: number = 1.3
): boolean {
  if (!ghost.isHunting || !player.isAlive || player.isDowned) return false;
  const dist = Math.hypot(player.posX - ghost.posX, player.posZ - ghost.posZ);
  return dist < catchRange;
}

export function checkPlayerEscape(
  player: HauntingPlayerState,
  map: HauntingMapData,
  isExitUnlocked: boolean
): boolean {
  if (!isExitUnlocked || !player.isAlive || player.isDowned) return false;
  return player.currentRoomId === map.exitRoomId;
}
