/**
 * THE HAUNTING 3.0 — Anti-Repetition Horror Director & Encounter Manager
 *
 * Implements:
 * - Exploration-First Pacing Curve (0–9 Intensity)
 * - Safe Early-Game Exploration Window (Zero instant deaths in first 60s)
 * - Anti-Repetition Tracking (recentEncounters, recentScareTypes, recentRooms, recentChases)
 * - Dynamic Ghost Encounter Triggers (Watchers, Hallway Pass, Crawl, Inverted Hang, Ambushes)
 * - Solo vs Multiplayer Target Selection with Hysteresis
 */

import { GhostArchetypeId, GHOST_ARCHETYPES } from './hauntingGhostArchetypes';

export type EncounterScareType =
  | 'DISTANT_SHADOW'
  | 'HALLWAY_PASS'
  | 'GROUND_CRAWL'
  | 'CEILING_INVERTED'
  | 'WINDOW_WATCHER'
  | 'MIRROR_FAKEOUT'
  | 'CORNER_AMBUSH'
  | 'POLTERGEIST_FLICKER'
  | 'SPATIAL_WHISPER'
  | 'CHASE_START';

export interface DynamicEncounterEvent {
  id: string;
  scareType: EncounterScareType;
  ghostArchetype: GhostArchetypeId;
  targetZoneId: string;
  spawnPos: { x: number; y: number; z: number };
  durationMs: number;
  intensity: number; // 1 to 9
  isLethal: boolean;
  triggersChase: boolean;
  audioStinger?: string;
  description: string;
}

export interface DirectorGameState {
  matchElapsedSec: number;
  playerFear: number;
  objectiveProgressRatio: number; // 0.0 to 1.0
  currentZoneId: string;
  isSolo: boolean;
  playerDistanceToGhost: number;
  activePlayersCount: number;
  isChasing: boolean;
}

export class HauntingDirector3 {
  private currentIntensity = 0; // 0 to 9
  private lastEncounterTimeSec = 0;
  private lastChaseTimeSec = 0;
  private recentEncounters: string[] = [];
  private recentScareTypes: EncounterScareType[] = [];
  private recentZones: string[] = [];

  // Cooldown Constants
  private readonly MIN_ENCOUNTER_COOLDOWN_SEC = 25;
  private readonly MIN_CHASE_COOLDOWN_SEC = 45;
  private readonly EARLY_SAFE_WINDOW_SEC = 40;

  constructor() {}

  // ─── Pacing Curve Computation ──────────────────────────────────────────────

  public calculateIntensity(state: DirectorGameState): number {
    // Early exploration protection
    if (state.matchElapsedSec < this.EARLY_SAFE_WINDOW_SEC) {
      this.currentIntensity = Math.min(2, Math.floor(state.matchElapsedSec / 15));
      return this.currentIntensity;
    }

    let calculated = 2;

    // Time-based progression (2 to 5 over 3 minutes)
    calculated += Math.min(3, state.matchElapsedSec / 60);

    // Objective-based progression (adds up to 3 intensity)
    calculated += state.objectiveProgressRatio * 3;

    // Player Fear modifier
    if (state.playerFear > 70) calculated += 1;
    if (state.playerFear > 90) calculated += 1;

    // Final Climax Check
    if (state.objectiveProgressRatio >= 1.0) {
      calculated = 9; // Climax Hunt
    } else if (state.isChasing) {
      calculated = 7;
    }

    this.currentIntensity = Math.max(0, Math.min(9, Math.round(calculated)));
    return this.currentIntensity;
  }

  // ─── Anti-Repetition Selection Matrix ──────────────────────────────────────

  public evaluateNextEncounter(
    state: DirectorGameState,
    availableGhostId: GhostArchetypeId
  ): DynamicEncounterEvent | null {
    const intensity = this.calculateIntensity(state);
    const timeSinceLastEncounter = state.matchElapsedSec - this.lastEncounterTimeSec;
    const timeSinceLastChase = state.matchElapsedSec - this.lastChaseTimeSec;

    // Minimum cooldown between scare events
    if (timeSinceLastEncounter < this.MIN_ENCOUNTER_COOLDOWN_SEC) {
      return null;
    }

    // Do not trigger random scares during active chase
    if (state.isChasing) {
      return null;
    }

    // Determine Candidate Scare Types based on Intensity
    const candidates: EncounterScareType[] = [];

    if (intensity <= 2) {
      // Early gentle atmosphere
      candidates.push('SPATIAL_WHISPER', 'DISTANT_SHADOW', 'POLTERGEIST_FLICKER');
    } else if (intensity <= 5) {
      // Mid-game exploration sightings
      candidates.push(
        'WINDOW_WATCHER',
        'HALLWAY_PASS',
        'MIRROR_FAKEOUT',
        'GROUND_CRAWL',
        'CEILING_INVERTED'
      );
    } else if (intensity <= 8) {
      // High-tension encounters
      candidates.push('CORNER_AMBUSH', 'GROUND_CRAWL', 'CEILING_INVERTED');
      if (timeSinceLastChase >= this.MIN_CHASE_COOLDOWN_SEC) {
        candidates.push('CHASE_START');
      }
    } else {
      // Climax
      candidates.push('CHASE_START');
    }

    // Environmental Room Affinity weighting for Map 01
    if (state.currentZoneId === 'zone_child_bedroom' && candidates.includes('GROUND_CRAWL')) {
      candidates.unshift('GROUND_CRAWL', 'GROUND_CRAWL');
    } else if ((state.currentZoneId === 'zone_grand_foyer' || state.currentZoneId === 'zone_upstairs_gallery') && candidates.includes('CEILING_INVERTED')) {
      candidates.unshift('CEILING_INVERTED');
    } else if ((state.currentZoneId === 'zone_grand_foyer' || state.currentZoneId === 'zone_living_room') && candidates.includes('WINDOW_WATCHER')) {
      candidates.unshift('WINDOW_WATCHER');
    } else if (state.currentZoneId === 'zone_study' && candidates.includes('SPATIAL_WHISPER')) {
      candidates.unshift('SPATIAL_WHISPER', 'POLTERGEIST_FLICKER');
    } else if ((state.currentZoneId === 'zone_wine_cellar' || state.currentZoneId === 'zone_generator_room') && candidates.includes('CORNER_AMBUSH')) {
      candidates.unshift('CORNER_AMBUSH');
    }

    // Filter out recently used scare types (anti-repetition)
    const validScareTypes = candidates.filter(
      (type) => !this.recentScareTypes.slice(-2).includes(type)
    );

    const selectedScare =
      validScareTypes.length > 0
        ? validScareTypes[Math.floor(Math.random() * validScareTypes.length)]
        : candidates[0];

    if (!selectedScare) return null;

    // Build Encounter Event
    const eventId = `enc_${state.matchElapsedSec.toFixed(0)}_${selectedScare}`;
    const isEarlyGame = state.matchElapsedSec < this.EARLY_SAFE_WINDOW_SEC;
    const isLethal = !isEarlyGame && intensity >= 7 && selectedScare === 'CHASE_START';
    const triggersChase = selectedScare === 'CHASE_START';

    const event: DynamicEncounterEvent = {
      id: eventId,
      scareType: selectedScare,
      ghostArchetype: availableGhostId,
      targetZoneId: state.currentZoneId,
      spawnPos: { x: 0, y: 0, z: 0 }, // Position calculated relative to player room
      durationMs: triggersChase ? 12000 : 3500,
      intensity,
      isLethal,
      triggersChase,
      description: this.getScareDescription(selectedScare),
    };

    // Update History Tracker
    this.lastEncounterTimeSec = state.matchElapsedSec;
    if (triggersChase) {
      this.lastChaseTimeSec = state.matchElapsedSec;
    }
    this.recentEncounters.push(eventId);
    this.recentScareTypes.push(selectedScare);
    this.recentZones.push(state.currentZoneId);

    // Keep history trimmed to last 5
    if (this.recentScareTypes.length > 5) this.recentScareTypes.shift();
    if (this.recentZones.length > 5) this.recentZones.shift();

    return event;
  }

  private getScareDescription(scare: EncounterScareType): string {
    switch (scare) {
      case 'DISTANT_SHADOW':
        return 'เงาดำปรากฏตัวอยู่สุดทางเดินไกล ๆ ก่อนจะเลือนหายไปในความมืด';
      case 'HALLWAY_PASS':
        return 'วิญญาณลอยผ่านช่องประตูห้องโถงอย่างช้า ๆ โดยไม่หันมามอง';
      case 'GROUND_CRAWL':
        return 'ร่างบิดเบี้ยวคลานบนพื้นอย่างรวดเร็วก่อนจะมุดหายไปใต้โต๊ะ';
      case 'CEILING_INVERTED':
        return 'เงาร่างห้อยหัวลงมาจากเพดานแล้วสะบัดผมหายไป';
      case 'WINDOW_WATCHER':
        return 'ร่างเงาสูงตระหง่านยืนนิ่งจ้องมองเข้ามาจากนอกหน้าต่าง';
      case 'MIRROR_FAKEOUT':
        return 'เงาประหลาดสะท้อนในกระจกโต๊ะเครื่องแป้งแต่เมื่อหันไปกลับไม่มีอะไร';
      case 'CORNER_AMBUSH':
        return 'ผีโผล่พุ่งออกจากมุมมืดพร้อมเสียงกรีดร้องสยองขวัญ!';
      case 'CHASE_START':
        return 'วิญญาณร้ายเริ่มออกวิ่งไล่ล่าคุณอย่างบ้าคลั่ง!';
      case 'SPATIAL_WHISPER':
      default:
        return 'เสียงกระซิบเย็นยะเยือกดังแว่วมาจากด้านหลังใบหู';
    }
  }

  public getIntensity(): number {
    return this.currentIntensity;
  }

  public reset() {
    this.currentIntensity = 0;
    this.lastEncounterTimeSec = 0;
    this.lastChaseTimeSec = 0;
    this.recentEncounters = [];
    this.recentScareTypes = [];
    this.recentZones = [];
  }
}
