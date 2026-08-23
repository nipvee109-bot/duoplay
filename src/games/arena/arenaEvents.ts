/**
 * DUOPLAY BATTLE ARENA — DYNAMIC ARENA EVENTS ENGINE
 * Phase 71: Combat Expansion v1.2
 * 
 * Manages 3 Dynamic Event Archetypes:
 * 1. ⚠️ Danger Zone (Area hazard with warning beacon & pulsing DoT)
 * 2. ⚡ Energy Storm (Electrified arena boosting all energy regen +160%)
 * 3. 💎 Power Drop (Contested mega-item drop in the arena center)
 */

import { ARENA_BALANCE } from './arenaBalance';
import type {
  ArenaDynamicEvent,
  ArenaEventType,
  ArenaMap,
  ArenaPlayer,
  DamagePopup,
} from './arenaTypes';

let eventCounter = 0;

export function createArenaEvent(
  type: ArenaEventType,
  map: ArenaMap,
  now: number
): ArenaDynamicEvent {
  eventCounter++;
  const id = `event_${type}_${eventCounter}_${now}`;
  const center = map.eventCenter || { x: map.width / 2, y: map.height / 2 };

  if (type === 'danger_zone') {
    // Pick center or semi-random obstacle-free position
    const offsetX = (Math.random() - 0.5) * (map.width * 0.4);
    const offsetY = (Math.random() - 0.5) * (map.height * 0.4);
    const x = Math.max(120, Math.min(map.width - 120, center.x + offsetX));
    const y = Math.max(120, Math.min(map.height - 120, center.y + offsetY));

    return {
      id,
      type: 'danger_zone',
      state: 'warning',
      x,
      y,
      radius: ARENA_BALANCE.EVENTS.DANGER_ZONE_RADIUS,
      warningUntil: now + ARENA_BALANCE.EVENTS.DANGER_ZONE_WARNING_MS,
      activeUntil:
        now +
        ARENA_BALANCE.EVENTS.DANGER_ZONE_WARNING_MS +
        ARENA_BALANCE.EVENTS.DANGER_ZONE_ACTIVE_MS,
      cooldownUntil:
        now +
        ARENA_BALANCE.EVENTS.DANGER_ZONE_WARNING_MS +
        ARENA_BALANCE.EVENTS.DANGER_ZONE_ACTIVE_MS +
        3000,
      title: '⚠️ DANGER ZONE INCOMING',
      description: 'Evacuate the marked sector before the thermal vortex activates!',
      data: {
        damagePerSec: ARENA_BALANCE.EVENTS.DANGER_ZONE_DAMAGE_PER_SEC,
      },
    };
  }

  if (type === 'energy_storm') {
    return {
      id,
      type: 'energy_storm',
      state: 'warning',
      x: center.x,
      y: center.y,
      radius: Math.max(map.width, map.height),
      warningUntil: now + ARENA_BALANCE.EVENTS.ENERGY_STORM_WARNING_MS,
      activeUntil:
        now +
        ARENA_BALANCE.EVENTS.ENERGY_STORM_WARNING_MS +
        ARENA_BALANCE.EVENTS.ENERGY_STORM_ACTIVE_MS,
      cooldownUntil:
        now +
        ARENA_BALANCE.EVENTS.ENERGY_STORM_WARNING_MS +
        ARENA_BALANCE.EVENTS.ENERGY_STORM_ACTIVE_MS +
        2000,
      title: '⚡ ENERGY STORM',
      description: 'Supercharged atmospheric pulse! Energy recovery accelerated +160%!',
      data: {
        energyRegenPerSec: ARENA_BALANCE.EVENTS.ENERGY_STORM_REGEN_PER_SEC,
      },
    };
  }

  // Power Drop
  return {
    id,
    type: 'power_drop',
    state: 'warning',
    x: center.x,
    y: center.y,
    radius: ARENA_BALANCE.EVENTS.POWER_DROP_RADIUS,
    warningUntil: now + ARENA_BALANCE.EVENTS.POWER_DROP_WARNING_MS,
    activeUntil:
      now +
      ARENA_BALANCE.EVENTS.POWER_DROP_WARNING_MS +
      ARENA_BALANCE.EVENTS.POWER_DROP_ACTIVE_MS,
    cooldownUntil:
      now +
      ARENA_BALANCE.EVENTS.POWER_DROP_WARNING_MS +
      ARENA_BALANCE.EVENTS.POWER_DROP_ACTIVE_MS +
      2000,
    title: '💎 MEGA POWER DROP',
    description: 'High-tier power crystal inbound to center arena! Contest the drop!',
    data: {
      powerBuffDuration: 8000,
      pickedUp: false,
    },
  };
}

export function updateDynamicEvents(
  currentEvent: ArenaDynamicEvent | null,
  map: ArenaMap,
  now: number,
  lastEndedAt: number,
  isFinalBattle = false
): {
  event: ArenaDynamicEvent | null;
  lastEndedAt: number;
  feedNotice?: string;
  stateChanged?: boolean;
} {
  // If no event active, check if cooldown elapsed
  const interval = isFinalBattle
    ? ARENA_BALANCE.EVENTS.FINAL_BATTLE_EVENT_INTERVAL_MS
    : ARENA_BALANCE.EVENTS.EVENT_INTERVAL_MS;

  if (!currentEvent) {
    if (now - lastEndedAt >= interval) {
      // Pick next event type sequentially / balanced
      const eventTypes: ArenaEventType[] = ['danger_zone', 'energy_storm', 'power_drop'];
      const nextType = eventTypes[eventCounter % eventTypes.length];
      const newEvent = createArenaEvent(nextType, map, now);
      return {
        event: newEvent,
        lastEndedAt,
        feedNotice: `🚨 ${newEvent.title}!`,
        stateChanged: true,
      };
    }
    return { event: null, lastEndedAt };
  }

  // Handle existing event lifecycle transitions
  if (currentEvent.state === 'warning' && now >= currentEvent.warningUntil) {
    currentEvent.state = 'active';
    let feedNotice = '';
    if (currentEvent.type === 'danger_zone') feedNotice = '🔥 DANGER ZONE IS NOW ACTIVE!';
    else if (currentEvent.type === 'energy_storm') feedNotice = '⚡ ENERGY STORM DISCHARGED!';
    else if (currentEvent.type === 'power_drop') feedNotice = '💎 MEGA POWER CRYSTAL HAS LANDED!';

    return {
      event: currentEvent,
      lastEndedAt,
      feedNotice,
      stateChanged: true,
    };
  }

  if (currentEvent.state === 'active') {
    // Check if picked up (for power drop) or expired
    if (currentEvent.type === 'power_drop' && currentEvent.data?.pickedUp) {
      currentEvent.state = 'cooldown';
      return {
        event: null,
        lastEndedAt: now,
        feedNotice: '💎 Mega Power Crystal claimed!',
        stateChanged: true,
      };
    }

    if (now >= currentEvent.activeUntil) {
      currentEvent.state = 'cooldown';
      return {
        event: null,
        lastEndedAt: now,
        feedNotice: `🏁 ${currentEvent.title} has dissipated.`,
        stateChanged: true,
      };
    }
  }

  return { event: currentEvent, lastEndedAt };
}

export function applyDynamicEventEffects(
  event: ArenaDynamicEvent | null,
  players: Record<string, ArenaPlayer>,
  dt: number,
  popups: DamagePopup[],
  now: number
): { pickedUpBy?: string } {
  if (!event || event.state !== 'active') return {};

  if (event.type === 'danger_zone') {
    const damagePerSec = event.data?.damagePerSec || 20;
    const damageThisFrame = damagePerSec * dt;

    Object.values(players).forEach((p) => {
      if (!p.alive) return;
      if (p.invulnerableUntil && now < p.invulnerableUntil) return;

      const dx = p.x - event.x;
      const dy = p.y - event.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= event.radius + ARENA_BALANCE.PLAYER_RADIUS) {
        if (p.shieldActive) {
          // Shield absorbs hazard
          return;
        }

        p.health = Math.max(0, p.health - damageThisFrame);
        if (Math.random() < 0.15) {
          popups.push({
            id: `popup_dz_${p.playerId}_${now}_${Math.random()}`,
            text: `-5`,
            x: p.x + (Math.random() - 0.5) * 20,
            y: p.y - 25,
            color: '#f87171',
            createdAt: now,
            durationMs: 700,
          });
        }
      }
    });
  } else if (event.type === 'energy_storm') {
    const stormEnergyRate = event.data?.energyRegenPerSec || 42;
    Object.values(players).forEach((p) => {
      if (!p.alive) return;
      p.energy = Math.min(p.maxEnergy, p.energy + stormEnergyRate * dt);
    });
  } else if (event.type === 'power_drop' && !event.data?.pickedUp) {
    // Check pickup by nearby player
    for (const p of Object.values(players)) {
      if (!p.alive) continue;
      const dx = p.x - event.x;
      const dy = p.y - event.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= event.radius + ARENA_BALANCE.PLAYER_RADIUS) {
        // Collect mega drop
        event.data = { ...event.data, pickedUp: true };
        p.health = Math.min(p.maxHealth, p.health + 50);
        p.energy = p.maxEnergy;
        p.powerBuffUntil = now + (event.data?.powerBuffDuration || 8000);
        p.score += 50;
        p.itemsCollected = (p.itemsCollected || 0) + 1;

        popups.push({
          id: `popup_mega_${p.playerId}_${now}`,
          text: `💎 MEGA POWER!`,
          x: p.x,
          y: p.y - 30,
          color: '#38bdf8',
          createdAt: now,
          durationMs: 1200,
        });

        return { pickedUpBy: p.playerId };
      }
    }
  }

  return {};
}
