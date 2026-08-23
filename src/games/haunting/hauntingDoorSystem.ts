/**
 * THE HAUNTING 2.2 — Single Source of Truth Door System
 *
 * Unifies 3D Door Mesh, Physical AABB Collider, and Raycast Interaction Target
 * under an exact spatial model with hinge physics.
 */

import type { HauntingMapData } from './hauntingEngine';

export const ROOM_SCALE = 6;
export const DOOR_WIDTH = 1.85;
export const DOOR_HEIGHT = 2.5;
export const DOOR_THICKNESS = 0.12;
export const DOOR_OPEN_ANGLE = Math.PI * 0.48; // ~86 degrees
export const DOOR_ANIM_SPEED = 2.8; // rad/sec

export type DoorState = 'CLOSED' | 'OPENING' | 'OPEN' | 'CLOSING' | 'LOCKED' | 'HAUNTED';
export type DoorOrientation = 'NORTH_SOUTH' | 'WEST_EAST';

export interface DoorData {
  id: string;
  roomIdA: string;
  roomIdB: string;
  doorwayCenter: { x: number; y: number; z: number };
  hingePivot: { x: number; y: number; z: number };
  orientation: DoorOrientation;
  state: DoorState;
  currentAngle: number;
  targetAngle: number;
  isLocked: boolean;
  isExitDoor: boolean;
  lastToggledAt: number;
}

// ─── Generate Map Doors with Exact Coordinates ───────────────────────────────

export function initializeMapDoors(map: HauntingMapData): Record<string, DoorData> {
  const doors: Record<string, DoorData> = {};
  const processedConnections: Set<string> = new Set();

  for (const roomId of map.roomOrder) {
    const room = map.rooms[roomId];

    for (const connectedId of room.connectedTo) {
      const connKey = [roomId, connectedId].sort().join('__');
      if (processedConnections.has(connKey)) continue;
      processedConnections.add(connKey);

      const connRoom = map.rooms[connectedId];
      if (!connRoom) continue;

      const doorId = `door_${connKey}`;
      const isExit = room.type === 'exit' || connRoom.type === 'exit';

      let orientation: DoorOrientation = 'NORTH_SOUTH';
      let centerX = 0;
      let centerZ = 0;
      let hingeX = 0;
      let hingeZ = 0;

      if (connRoom.x !== room.x) {
        // West/East Connection (Wall along X boundary)
        orientation = 'WEST_EAST';
        const wallX = Math.max(room.x, connRoom.x) * ROOM_SCALE;
        const baseZ = room.z * ROOM_SCALE;

        centerX = wallX;
        centerZ = baseZ + ROOM_SCALE / 2; // Center of room side
        hingeX = wallX;
        hingeZ = baseZ + (ROOM_SCALE - DOOR_WIDTH) / 2; // Left side hinge
      } else {
        // North/South Connection (Wall along Z boundary)
        orientation = 'NORTH_SOUTH';
        const wallZ = Math.max(room.z, connRoom.z) * ROOM_SCALE;
        const baseX = room.x * ROOM_SCALE;

        centerX = baseX + ROOM_SCALE / 2;
        centerZ = wallZ;
        hingeX = baseX + (ROOM_SCALE - DOOR_WIDTH) / 2; // Left side hinge
        hingeZ = wallZ;
      }

      doors[doorId] = {
        id: doorId,
        roomIdA: roomId,
        roomIdB: connectedId,
        doorwayCenter: { x: centerX, y: DOOR_HEIGHT / 2, z: centerZ },
        hingePivot: { x: hingeX, y: 0, z: hingeZ },
        orientation,
        state: isExit ? 'LOCKED' : 'CLOSED',
        currentAngle: 0,
        targetAngle: 0,
        isLocked: isExit,
        isExitDoor: isExit,
        lastToggledAt: 0,
      };
    }
  }

  return doors;
}

// ─── Interactive Door Toggle Action ──────────────────────────────────────────

export function toggleDoorState(
  doorId: string,
  doors: Record<string, DoorData>,
  isExitUnlocked: boolean = false
): {
  success: boolean;
  updatedDoor?: DoorData;
  action?: 'OPENED' | 'CLOSED' | 'LOCKED';
} {
  const door = doors[doorId];
  if (!door) return { success: false };

  if (door.isExitDoor) {
    if (!isExitUnlocked) {
      return { success: false, action: 'LOCKED' };
    }
    door.isLocked = false;
  }

  if (door.isLocked) {
    return { success: false, action: 'LOCKED' };
  }

  const now = Date.now();
  if (now - door.lastToggledAt < 180) return { success: false };

  if (door.state === 'CLOSED' || door.state === 'CLOSING' || door.state === 'LOCKED') {
    door.state = 'OPENING';
    door.targetAngle = DOOR_OPEN_ANGLE;
    door.lastToggledAt = now;
    return { success: true, updatedDoor: { ...door }, action: 'OPENED' };
  } else if (door.state === 'OPEN' || door.state === 'OPENING') {
    door.state = 'CLOSING';
    door.targetAngle = 0;
    door.lastToggledAt = now;
    return { success: true, updatedDoor: { ...door }, action: 'CLOSED' };
  }

  return { success: false };
}

// ─── Smooth Hinge Rotation Animation Loop ───────────────────────────────────

export function updateDoorAnimations(
  doors: Record<string, DoorData>,
  deltaMs: number
): { doorsChanged: boolean } {
  let changed = false;
  const deltaSec = deltaMs / 1000;

  for (const door of Object.values(doors)) {
    if (door.state === 'OPENING' || door.state === 'CLOSING' || door.currentAngle !== door.targetAngle) {
      const step = DOOR_ANIM_SPEED * deltaSec;

      if (door.targetAngle > door.currentAngle) {
        door.currentAngle = Math.min(door.targetAngle, door.currentAngle + step);
        if (door.currentAngle >= door.targetAngle) {
          door.state = 'OPEN';
        }
      } else {
        door.currentAngle = Math.max(door.targetAngle, door.currentAngle - step);
        if (door.currentAngle <= door.targetAngle) {
          door.state = 'CLOSED';
        }
      }
      changed = true;
    }
  }

  return { doorsChanged: changed };
}
