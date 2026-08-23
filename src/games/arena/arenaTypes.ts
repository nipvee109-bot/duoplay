/**
 * DUOPLAY BATTLE ARENA — TYPES & DATA STRUCTURES
 * Phase 71: Combat Expansion v1.2 (Abilities, Combos, Arena Events, Comeback & Final Battle)
 */

export type ArenaPhase = 'lobby' | 'ability_select' | 'countdown' | 'battle' | 'final_battle' | 'result';

export type AbilityArchetype = 'dash_master' | 'blast_master' | 'guardian';

export type PowerUpType = 'speed' | 'shield' | 'heal' | 'power' | 'energy' | 'mega_power';

export type ArenaEventType = 'danger_zone' | 'energy_storm' | 'power_drop';
export type ArenaEventState = 'idle' | 'warning' | 'active' | 'cooldown';

export interface ArenaVector {
  x: number;
  y: number;
}

export interface ArenaObstacle {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'wall' | 'pillar' | 'barrier';
}

export interface ArenaHazard {
  id: string;
  x: number;
  y: number;
  radius: number;
  damagePerSec: number;
  type: 'lava' | 'electric' | 'poison';
}

export interface ArenaDangerZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  warningUntil: number;
  activeUntil: number;
  damagePerSec: number;
}

export interface ArenaDynamicEvent {
  id: string;
  type: ArenaEventType;
  state: ArenaEventState;
  warningUntil: number;
  activeUntil: number;
  cooldownUntil: number;
  x: number;
  y: number;
  radius: number;
  title: string;
  description: string;
  data?: {
    damagePerSec?: number;
    energyRegenPerSec?: number;
    powerBuffDuration?: number;
    pickedUp?: boolean;
  };
}

export interface ArenaItem {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  radius: number;
  durationMs: number;
  spawnedAt: number;
  respawnTimeMs: number;
  isActive: boolean;
}

export interface ArenaMap {
  id: string;
  name: string;
  description: string;
  theme: 'cyber' | 'industrial' | 'hazard';
  width: number;
  height: number;
  obstacles: ArenaObstacle[];
  hazards: ArenaHazard[];
  itemSpawns: ArenaItem[];
  spawnPositions: ArenaVector[];
  eventCenter?: ArenaVector;
}

export interface ArenaProjectile {
  id: string;
  ownerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  createdAt: number;
  expiresAt: number;
}

export interface DamagePopup {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  createdAt: number;
  durationMs: number;
}

export interface SlashEffect {
  id: string;
  x: number;
  y: number;
  angle: number;
  color: string;
  createdAt: number;
}

export interface ArenaPlayer {
  playerId: string;
  name: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number; // in radians

  // Archetype
  ability: AbilityArchetype;

  health: number;
  maxHealth: number;

  energy: number;
  maxEnergy: number;

  score: number;
  kills: number;
  deaths: number;
  itemsCollected: number;

  // Combo & Streaks
  combo: number;
  bestCombo: number;
  lastHitAt: number;
  streak: number;
  maxStreak: number;
  bounty: number; // Extra points awarded to opponent who defeats this player

  alive: boolean;
  respawnAt?: number;
  invulnerableUntil?: number;

  // Active power-up buffs
  speedBuffUntil?: number;
  powerBuffUntil?: number;
  shieldActive: boolean;
  shieldUntil?: number;

  // Action timestamps & cooldowns
  lastAttackAt: number;
  lastDashAt: number;
  lastBlastAt: number;
  lastShieldAt: number;
}

export interface ArenaPlayerInput {
  moveX: number; // -1 to 1
  moveY: number; // -1 to 1
  aimAngle: number; // in radians
  attack: boolean;
  dash: boolean;
  blast: boolean;
  shield: boolean;
}

export interface ArenaEvent {
  id: string;
  type:
    | 'attack'
    | 'hit'
    | 'blast'
    | 'shield'
    | 'dash'
    | 'item_pickup'
    | 'ko'
    | 'respawn'
    | 'combo'
    | 'streak'
    | 'danger_zone_warn'
    | 'danger_zone_active'
    | 'energy_storm'
    | 'power_drop';
  actorId: string;
  targetId?: string;
  data?: Record<string, any>;
  timestamp: number;
}

export interface ArenaSnapshot {
  timestamp: number;
  phase: ArenaPhase;
  players: Record<string, ArenaPlayer>;
  projectiles: ArenaProjectile[];
  items: ArenaItem[];
  dangerZone?: ArenaDangerZone | null;
  dynamicEvent?: ArenaDynamicEvent | null;
  events: ArenaEvent[];
}
