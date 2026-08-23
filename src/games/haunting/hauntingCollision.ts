/**
 * THE HAUNTING 2.2 — Physics Collision & Interaction Engine
 *
 * Provides real 2D/3D swept circle-AABB collision resolution with smooth wall sliding,
 * dynamic door collider toggling, and camera raycast interaction detection.
 *
 * Synchronized with Single Source of Truth DoorData.
 */

import type { HauntingMapData } from './hauntingEngine';
import { DoorData, DOOR_WIDTH, ROOM_SCALE } from './hauntingDoorSystem';

export const PLAYER_COLLIDER_RADIUS = 0.35; // meters
const WALL_THICKNESS = 0.25;

export interface BoxCollider {
  id: string;
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
  type: 'wall' | 'door' | 'fuse_box' | 'obstacle';
  doorId?: string;
  isOpen?: boolean;
}

export interface InteractionTarget {
  type: 'DOOR' | 'FUSE' | 'FUSE_BOX' | 'REVIVE';
  targetId: string;
  promptText: string;
  distance: number;
}

// ─── Build World Colliders from Map Geometry & Single Source Doors ───────────

export function buildMapColliders(
  map: HauntingMapData,
  doors: Record<string, DoorData>
): BoxCollider[] {
  const colliders: BoxCollider[] = [];

  for (const roomId of map.roomOrder) {
    const room = map.rooms[roomId];
    const wx = room.x * ROOM_SCALE;
    const wz = room.z * ROOM_SCALE;

    // 4 Sides: North (Z min), South (Z max), West (X min), East (X max)
    const sides = [
      {
        axis: 'z',
        sideName: 'north',
        edgePos: wz,
        check: (id: string) => map.rooms[id]?.z === room.z - 1 && map.rooms[id]?.x === room.x,
      },
      {
        axis: 'z',
        sideName: 'south',
        edgePos: wz + ROOM_SCALE,
        check: (id: string) => map.rooms[id]?.z === room.z + 1 && map.rooms[id]?.x === room.x,
      },
      {
        axis: 'x',
        sideName: 'west',
        edgePos: wx,
        check: (id: string) => map.rooms[id]?.x === room.x - 1 && map.rooms[id]?.z === room.z,
      },
      {
        axis: 'x',
        sideName: 'east',
        edgePos: wx + ROOM_SCALE,
        check: (id: string) => map.rooms[id]?.x === room.x + 1 && map.rooms[id]?.z === room.z,
      },
    ];

    sides.forEach((side) => {
      const connectedRoomId = room.connectedTo.find(side.check);

      if (!connectedRoomId) {
        // Solid wall
        if (side.axis === 'z') {
          colliders.push({
            id: `${room.id}_wall_${side.sideName}`,
            minX: wx,
            minZ: side.edgePos - WALL_THICKNESS / 2,
            maxX: wx + ROOM_SCALE,
            maxZ: side.edgePos + WALL_THICKNESS / 2,
            type: 'wall',
          });
        } else {
          colliders.push({
            id: `${room.id}_wall_${side.sideName}`,
            minX: side.edgePos - WALL_THICKNESS / 2,
            minZ: wz,
            maxX: side.edgePos + WALL_THICKNESS / 2,
            maxZ: wz + ROOM_SCALE,
            type: 'wall',
          });
        }
      } else {
        // Wall with doorway: 2 flanking wall segments
        const leftLen = (ROOM_SCALE - DOOR_WIDTH) / 2;

        if (side.axis === 'z') {
          colliders.push({
            id: `${room.id}_wall_${side.sideName}_left`,
            minX: wx,
            minZ: side.edgePos - WALL_THICKNESS / 2,
            maxX: wx + leftLen,
            maxZ: side.edgePos + WALL_THICKNESS / 2,
            type: 'wall',
          });
          colliders.push({
            id: `${room.id}_wall_${side.sideName}_right`,
            minX: wx + ROOM_SCALE - leftLen,
            minZ: side.edgePos - WALL_THICKNESS / 2,
            maxX: wx + ROOM_SCALE,
            maxZ: side.edgePos + WALL_THICKNESS / 2,
            type: 'wall',
          });
        } else {
          colliders.push({
            id: `${room.id}_wall_${side.sideName}_left`,
            minX: side.edgePos - WALL_THICKNESS / 2,
            minZ: wz,
            maxX: side.edgePos + WALL_THICKNESS / 2,
            maxZ: wz + leftLen,
            type: 'wall',
          });
          colliders.push({
            id: `${room.id}_wall_${side.sideName}_right`,
            minX: side.edgePos - WALL_THICKNESS / 2,
            minZ: wz + ROOM_SCALE - leftLen,
            maxX: side.edgePos + WALL_THICKNESS / 2,
            maxZ: wz + ROOM_SCALE,
            type: 'wall',
          });
        }
      }
    });

    // Fuse Box Collider (Placed on solid left wall segment)
    if (room.type === 'fuse_box') {
      colliders.push({
        id: `${room.id}_fuse_box_col`,
        minX: wx + 0.8,
        minZ: wz + 0.05,
        maxX: wx + 1.6,
        maxZ: wz + 0.35,
        type: 'fuse_box',
      });
    }
  }

  // Generate Door Colliders directly from DoorData
  for (const door of Object.values(doors)) {
    if (door.state === 'CLOSED' || door.state === 'LOCKED') {
      if (door.orientation === 'NORTH_SOUTH') {
        colliders.push({
          id: `door_col_${door.id}`,
          minX: door.doorwayCenter.x - DOOR_WIDTH / 2,
          minZ: door.doorwayCenter.z - WALL_THICKNESS / 2,
          maxX: door.doorwayCenter.x + DOOR_WIDTH / 2,
          maxZ: door.doorwayCenter.z + WALL_THICKNESS / 2,
          type: 'door',
          doorId: door.id,
          isOpen: false,
        });
      } else {
        colliders.push({
          id: `door_col_${door.id}`,
          minX: door.doorwayCenter.x - WALL_THICKNESS / 2,
          minZ: door.doorwayCenter.z - DOOR_WIDTH / 2,
          maxX: door.doorwayCenter.x + WALL_THICKNESS / 2,
          maxZ: door.doorwayCenter.z + DOOR_WIDTH / 2,
          type: 'door',
          doorId: door.id,
          isOpen: false,
        });
      }
    }
  }

  // World Outer Boundaries
  const maxX = map.gridWidth * ROOM_SCALE;
  const maxZ = map.gridDepth * ROOM_SCALE;

  colliders.push({ id: 'bound_north', minX: 0, minZ: -0.5, maxX, maxZ: 0, type: 'wall' });
  colliders.push({ id: 'bound_south', minX: 0, minZ: maxZ, maxX, maxZ: maxZ + 0.5, type: 'wall' });
  colliders.push({ id: 'bound_west', minX: -0.5, minZ: 0, maxX: 0, maxZ, type: 'wall' });
  colliders.push({ id: 'bound_east', minX: maxX, minZ: 0, maxX: maxX + 0.5, maxZ, type: 'wall' });

  return colliders;
}

// ─── Character Controller Movement & Collision Resolution ───────────────────

export function resolvePlayerMovement(
  currentX: number,
  currentZ: number,
  moveDx: number,
  moveDz: number,
  colliders: BoxCollider[],
  radius: number = PLAYER_COLLIDER_RADIUS
): { resolvedX: number; resolvedZ: number; isColliding: boolean } {
  let posX = currentX;
  let posZ = currentZ;
  let collided = false;

  const totalDist = Math.hypot(moveDx, moveDz);
  const maxStepSize = 0.08; // Maximum sub-step in meters
  const numSteps = Math.max(1, Math.ceil(totalDist / maxStepSize));
  const stepDx = moveDx / numSteps;
  const stepDz = moveDz / numSteps;

  for (let step = 0; step < numSteps; step++) {
    // 1. Resolve X-Axis Sub-step
    const nextX = posX + stepDx;
    let canMoveX = true;

    for (const box of colliders) {
      if (box.isOpen) continue;
      if (
        nextX + radius > box.minX &&
        nextX - radius < box.maxX &&
        posZ + radius > box.minZ &&
        posZ - radius < box.maxZ
      ) {
        canMoveX = false;
        collided = true;
        if (stepDx > 0) {
          posX = box.minX - radius - 0.001;
        } else if (stepDx < 0) {
          posX = box.maxX + radius + 0.001;
        }
        break;
      }
    }
    if (canMoveX) {
      posX = nextX;
    }

    // 2. Resolve Z-Axis Sub-step (Smooth Wall Sliding)
    const nextZ = posZ + stepDz;
    let canMoveZ = true;

    for (const box of colliders) {
      if (box.isOpen) continue;
      if (
        posX + radius > box.minX &&
        posX - radius < box.maxX &&
        nextZ + radius > box.minZ &&
        nextZ - radius < box.maxZ
      ) {
        canMoveZ = false;
        collided = true;
        if (stepDz > 0) {
          posZ = box.minZ - radius - 0.001;
        } else if (stepDz < 0) {
          posZ = box.maxZ + radius + 0.001;
        }
        break;
      }
    }
    if (canMoveZ) {
      posZ = nextZ;
    }
  }

  return { resolvedX: posX, resolvedZ: posZ, isColliding: collided };
}

// ─── Raycast Interaction Detector (Crosshair Aiming) ────────────────────────

export function detectAimInteraction(
  playerPos: { x: number; y: number; z: number },
  playerRotY: number,
  playerRotX: number,
  doors: Record<string, DoorData>,
  map: HauntingMapData,
  downedPlayers: { playerId: string; name: string; posX: number; posZ: number }[],
  maxDistance: number = 2.5
): InteractionTarget | null {
  const cosPitch = Math.cos(playerRotX);
  const dirX = -Math.sin(playerRotY) * cosPitch;
  const dirZ = -Math.cos(playerRotY) * cosPitch;

  let closestTarget: InteractionTarget | null = null;
  let closestDist = maxDistance;

  // 1. Check Downed Teammates
  for (const downed of downedPlayers) {
    const toX = downed.posX - playerPos.x;
    const toZ = downed.posZ - playerPos.z;
    const dist = Math.hypot(toX, toZ);

    if (dist < maxDistance) {
      const dot = (toX * dirX + toZ * dirZ) / (dist || 1);
      if (dot > 0.65 && dist < closestDist) {
        closestDist = dist;
        closestTarget = {
          type: 'REVIVE',
          targetId: downed.playerId,
          promptText: `[E] ช่วยเหลือ ${downed.name}`,
          distance: dist,
        };
      }
    }
  }
  if (closestTarget) return closestTarget;

  // 2. Check 3D Doors (Directly at doorwayCenter)
  for (const door of Object.values(doors)) {
    const toX = door.doorwayCenter.x - playerPos.x;
    const toZ = door.doorwayCenter.z - playerPos.z;
    const dist = Math.hypot(toX, toZ);

    if (dist < maxDistance) {
      const dot = (toX * dirX + toZ * dirZ) / (dist || 1);
      if (dot > 0.52 && dist < closestDist) {
        closestDist = dist;
        let promptText = '[E] เปิดประตู 🚪';
        if (door.state === 'OPEN') {
          promptText = '[E] ปิดประตู 🚪';
        } else if (door.isLocked) {
          promptText = '🔒 ล็อกอยู่';
        }

        closestTarget = {
          type: 'DOOR',
          targetId: door.id,
          promptText,
          distance: dist,
        };
      }
    }
  }

  // 3. Check Fuse Pickups
  for (const rId of map.roomOrder) {
    const room = map.rooms[rId];
    if (room.hasFuse && !room.fuseCollected) {
      const fx = room.x * ROOM_SCALE + ROOM_SCALE / 2;
      const fz = room.z * ROOM_SCALE + ROOM_SCALE / 2;
      const toX = fx - playerPos.x;
      const toZ = fz - playerPos.z;
      const dist = Math.hypot(toX, toZ);

      if (dist < maxDistance) {
        const dot = (toX * dirX + toZ * dirZ) / (dist || 1);
        if (dot > 0.6 && dist < closestDist) {
          closestDist = dist;
          closestTarget = {
            type: 'FUSE',
            targetId: room.id,
            promptText: '[E] เก็บฟิวส์ไฟฟ้า ⚡',
            distance: dist,
          };
        }
      }
    }
  }

  // 4. Check Fuse Box in Fuse Room
  const fuseRoom = map.rooms[map.fuseBoxRoomId];
  if (fuseRoom) {
    const bx = fuseRoom.x * ROOM_SCALE + 1.2;
    const bz = fuseRoom.z * ROOM_SCALE + 0.2;
    const toX = bx - playerPos.x;
    const toZ = bz - playerPos.z;
    const dist = Math.hypot(toX, toZ);

    if (dist < maxDistance) {
      const dot = (toX * dirX + toZ * dirZ) / (dist || 1);
      if (dot > 0.55 && dist < closestDist) {
        closestDist = dist;
        closestTarget = {
          type: 'FUSE_BOX',
          targetId: fuseRoom.id,
          promptText: '[E] ติดตั้งฟิวส์ไฟฟ้า ⚡',
          distance: dist,
        };
      }
    }
  }

  return closestTarget;
}
