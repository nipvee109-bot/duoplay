/**
 * DUOPLAY BATTLE ARENA — BALANCE CONFIGURATION
 * Phase 71: Combat Expansion v1.2
 */

import type { AbilityArchetype } from './arenaTypes';

export interface ArchetypeConfig {
  id: AbilityArchetype;
  name: string;
  icon: string;
  description: string;
  maxHealth: number;
  maxEnergy: number;
  moveSpeed: number;
  dashCooldownMs: number;
  dashEnergyCost: number;
  blastDamage: number;
  blastSpeed: number;
  blastRadius: number;
  blastEnergyCost: number;
  shieldDurationMs: number;
  shieldCooldownMs: number;
}

export const ARENA_ARCHETYPES: Record<AbilityArchetype, ArchetypeConfig> = {
  dash_master: {
    id: 'dash_master',
    name: 'Dash Master ⚡',
    icon: '⚡',
    description: 'Rapid dash recovery & agile movement with reduced shield duration.',
    maxHealth: 100,
    maxEnergy: 100,
    moveSpeed: 4.6,
    dashCooldownMs: 750, // vs 1200ms
    dashEnergyCost: 15, // vs 20
    blastDamage: 32,
    blastSpeed: 10.5,
    blastRadius: 8,
    blastEnergyCost: 35,
    shieldDurationMs: 2000, // vs 3000ms
    shieldCooldownMs: 4000,
  },
  blast_master: {
    id: 'blast_master',
    name: 'Blast Master 🔥',
    icon: '🔥',
    description: 'Devastating heavy energy blasts with larger impact radius & higher cost.',
    maxHealth: 100,
    maxEnergy: 110,
    moveSpeed: 4.5,
    dashCooldownMs: 1200,
    dashEnergyCost: 20,
    blastDamage: 42, // vs 32
    blastSpeed: 11.5,
    blastRadius: 10, // vs 8
    blastEnergyCost: 45, // vs 35
    shieldDurationMs: 3000,
    shieldCooldownMs: 4000,
  },
  guardian: {
    id: 'guardian',
    name: 'Guardian 🛡️',
    icon: '🛡️',
    description: 'Bonus durability, enhanced energy shield & quick barrier recharge.',
    maxHealth: 125, // vs 100
    maxEnergy: 100,
    moveSpeed: 4.2, // vs 4.6
    dashCooldownMs: 1300,
    dashEnergyCost: 20,
    blastDamage: 30,
    blastSpeed: 10.0,
    blastRadius: 8,
    blastEnergyCost: 35,
    shieldDurationMs: 3500, // vs 3000ms
    shieldCooldownMs: 3000, // vs 4000ms
  },
};

export const ARENA_BALANCE = {
  // Player Base Stats
  PLAYER_RADIUS: 22,
  DEFAULT_MAX_HEALTH: 100,
  DEFAULT_MAX_ENERGY: 100,
  ENERGY_REGEN_PER_SEC: 16,
  RESPAWN_DELAY_MS: 2500,
  SPAWN_INVULNERABILITY_MS: 2000,

  // Movement & Base Physics
  MOVE_SPEED: 4.6,
  SPEED_BUFF_MULTIPLIER: 1.4,
  ACCELERATION: 0.85,
  FRICTION: 0.82,
  MAX_VELOCITY: 6.5,

  // Dash Base Specs
  DASH_SPEED: 14.5,
  DASH_DURATION_MS: 220,
  DASH_COOLDOWN_MS: 1200,
  DASH_ENERGY_COST: 20,
  DASH_INVULNERABILITY_MS: 220,

  // Basic Attack (Melee Slice / Arc)
  BASIC_ATTACK_DAMAGE: 16,
  BASIC_ATTACK_RANGE: 50,
  BASIC_ATTACK_ARC: Math.PI / 2.0, // ~90 degrees
  BASIC_ATTACK_COOLDOWN_MS: 380,
  BASIC_ATTACK_ENERGY_COST: 0,
  MELEE_KNOCKBACK: 5.5,

  // Blast Ability (Ranged Projectile)
  BLAST_DAMAGE: 32,
  BLAST_SPEED: 10.5,
  BLAST_RADIUS: 8,
  BLAST_RANGE_MS: 1500,
  BLAST_COOLDOWN_MS: 1400,
  BLAST_ENERGY_COST: 35,
  BLAST_KNOCKBACK: 9.0,

  // Shield Ability
  SHIELD_DURATION_MS: 3000,
  SHIELD_COOLDOWN_MS: 4000,
  SHIELD_ENERGY_COST: 30,

  // Scoring, Combos & Kill Streaks
  SCORE_KO: 100,
  SCORE_ASSIST: 50,
  SCORE_ITEM_PICKUP: 25,
  SCORE_HAZARD_DAMAGE: 5,
  COMBO_TIMEOUT_MS: 2500,
  COMBO_BONUS_PER_HIT: 15,
  COMBO_ENERGY_RECOVERY: 6, // +6 energy per combo hit
  MAX_COMBO_MULTIPLIER: 2.5,
  STREAK_BONUS_KO: 25,
  BOUNTY_STREAK_THRESHOLD: 3,
  BOUNTY_REWARD: 75,

  // Dynamic Map Events
  DANGER_ZONE_INTERVAL_MS: 35000,
  DANGER_ZONE_WARNING_MS: 3000,
  DANGER_ZONE_ACTIVE_MS: 12000,
  DANGER_ZONE_RADIUS: 115,
  DANGER_ZONE_DAMAGE_PER_SEC: 20,

  EVENTS: {
    EVENT_INTERVAL_MS: 35000, // Trigger new event every 35s
    FINAL_BATTLE_EVENT_INTERVAL_MS: 14000, // Faster event triggers in final battle
    DANGER_ZONE_WARNING_MS: 3000,
    DANGER_ZONE_ACTIVE_MS: 12000,
    DANGER_ZONE_RADIUS: 115,
    DANGER_ZONE_DAMAGE_PER_SEC: 20,
    ENERGY_STORM_WARNING_MS: 2500,
    ENERGY_STORM_ACTIVE_MS: 10000,
    ENERGY_STORM_REGEN_PER_SEC: 42, // +160% energy regen
    POWER_DROP_WARNING_MS: 3000,
    POWER_DROP_ACTIVE_MS: 15000,
    POWER_DROP_RADIUS: 22,
  },

  // Comeback Mechanisms
  COMEBACK: {
    TRAILING_RATIO_THRESHOLD: 0.5, // Trailing players with <= 50% score of leader
    TRAILING_ENERGY_BOOST_MULTIPLIER: 1.25, // +25% passive energy regen
    LEADER_BOUNTY_REWARD: 75,
    TRAILING_LEADER_TAKEDOWN_BONUS: 75, // Total +150 when trailing player KOs leader
  },

  // Items & Pickups
  ITEM_RADIUS: 18,
  ITEM_RESPAWN_DELAY_MS: 12000,
  SPEED_BUFF_DURATION_MS: 6000,
  POWER_BUFF_DURATION_MS: 6000,
  POWER_DAMAGE_MULTIPLIER: 1.5,
  HEAL_AMOUNT: 35,
  ENERGY_REFILL_AMOUNT: 50,

  // Match Duration & Climax
  MATCH_DURATION_SECONDS: 180, // 3 Minutes
  FINAL_BATTLE_THRESHOLD_SECONDS: 30, // Last 30s
  COUNTDOWN_SECONDS: 3,
};
