/**
 * DUOPLAY BATTLE ARENA ⚔️
 * Phase 72: Realtime Combat + Authoritative Timer Hardening
 * 
 * Features:
 * - 3 Selectable Combat Archetypes: Dash Master ⚡, Blast Master 🔥, Guardian 🛡️
 * - Authoritative Synchronized Timers & Countdown (Zero Drift across PC & Mobile)
 * - Dynamic Arena Events: Danger Zone ⚠️, Energy Storm ⚡, Power Drop 💎
 * - Hit Combos with Energy Recovery & Kill Streaks
 * - Trailing Player Comeback Boosts & Leader Bounties
 * - 30-Second Final Battle Tension Climax
 * - Refined Result Screen with Combat Stats & Rematch
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useRoomStore } from '../../store/roomStore';
import { ARENA_MAPS } from '../../games/arena/arenaMaps';
import { ARENA_BALANCE, ARENA_ARCHETYPES } from '../../games/arena/arenaBalance';
import {
  updatePlayerPhysics,
  handleBasicAttack,
  createBlastProjectile,
  updateProjectiles,
  updateItemPickups,
  handlePlayerRespawns,
  calculateArenaRankings,
} from '../../games/arena/arenaPhysics';
import {
  updateDynamicEvents,
  applyDynamicEventEffects,
} from '../../games/arena/arenaEvents';
import type {
  ArenaPlayer,
  ArenaPlayerInput,
  ArenaProjectile,
  ArenaItem,
  ArenaMap,
  ArenaDynamicEvent,
  AbilityArchetype,
  DamagePopup,
  SlashEffect,
} from '../../games/arena/arenaTypes';
import { sound } from '../../utils/sound';
import { haptic } from '../../services/hapticService';
import {
  Swords,
  Shield,
  Zap,
  Flame,
  Heart,
  Trophy,
  Timer as TimerIcon,
  RotateCcw,
  Volume2,
  VolumeX,
  AlertTriangle,
  Skull,
  Crosshair,
  Sparkles,
  Award,
} from 'lucide-react';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export type BattleArenaPhase = 'countdown' | 'playing' | 'final_climax' | 'game_over';

export interface BattleArenaSyncState {
  phase: BattleArenaPhase;
  phaseStartedAt: number;
  phaseEndsAt: number;
  countdownEndsAt: number;
  matchEndsAt: number;
  climaxEndsAt: number;
  revision: number;
  hostId: string;
  transitionId: string;
  updatedAt: number;
}

export function normalizeArenaSyncState(raw: any): BattleArenaSyncState {
  const now = Date.now();
  const defCountdown = now + 3500;
  const defMatch = defCountdown + ARENA_BALANCE.MATCH_DURATION_SECONDS * 1000;
  return {
    phase: raw?.phase || 'countdown',
    phaseStartedAt: Number(raw?.phaseStartedAt) || now,
    phaseEndsAt: Number(raw?.phaseEndsAt) || defMatch,
    countdownEndsAt: Number(raw?.countdownEndsAt) || defCountdown,
    matchEndsAt: Number(raw?.matchEndsAt) || defMatch,
    climaxEndsAt: Number(raw?.climaxEndsAt) || defMatch,
    revision: Number(raw?.revision) || 1,
    hostId: String(raw?.hostId || ''),
    transitionId: String(raw?.transitionId || `init_${now}`),
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export interface BattleArenaSnapshot {
  type: 'BATTLE_SNAP';
  playerId: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  health: number;
  maxHealth: number;
  energy: number;
  score: number;
  alive: boolean;
  shieldActive: boolean;
  ability: AbilityArchetype;
  timestamp: number;
}

export interface BattleArenaHitEvent {
  type: 'BATTLE_HIT';
  hitId: string;
  attackerId: string;
  targetId: string;
  damage: number;
  kbX: number;
  kbY: number;
  isShieldBlocked: boolean;
  timestamp: number;
}

export interface BattleArenaSyncPacket {
  type: 'BATTLE_SYNC';
  playerId: string;
  snap: BattleArenaSnapshot;
  lastHit?: BattleArenaHitEvent;
  timestamp: number;
}

export const BattleArena: React.FC = () => {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const updateScores = useRoomStore((state) => state.updateScores);
  const finishGame = useRoomStore((state) => state.finishGame);
  const playAgain = useRoomStore((state) => state.playAgain);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);

  const [currentMap, setCurrentMap] = useState<ArenaMap>(ARENA_MAPS[0]);
  const [selectedAbility, setSelectedAbility] = useState<AbilityArchetype>('dash_master');
  const [countdown, setCountdown] = useState<number | null>(3);
  const [timeLeft, setTimeLeft] = useState<number>(ARENA_BALANCE.MATCH_DURATION_SECONDS);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [eventsFeed, setEventsFeed] = useState<string[]>([]);
  const [activeEventNotice, setActiveEventNotice] = useState<string | null>(null);

  // Authoritative Synchronized Game State
  const [syncState, setSyncState] = useState<BattleArenaSyncState>(() =>
    normalizeArenaSyncState(null)
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastSyncRevRef = useRef<number>(0);
  const lastTransitionIdRef = useRef<string>('');
  const hostInitRef = useRef<boolean>(false);
  const climaxTriggeredRef = useRef<boolean>(false);
  const gameOverTriggeredRef = useRef<boolean>(false);

  // Local Authoritative / Simulated Game State
  const playersRef = useRef<Record<string, ArenaPlayer>>({});
  const projectilesRef = useRef<ArenaProjectile[]>([]);
  const itemsRef = useRef<ArenaItem[]>([]);
  const popupsRef = useRef<DamagePopup[]>([]);
  const slashEffectsRef = useRef<SlashEffect[]>([]);
  const dynamicEventRef = useRef<ArenaDynamicEvent | null>(null);
  const lastEventEndedAtRef = useRef<number>(Date.now());

  // Network Replication Refs
  const lastSnapshotTimeRef = useRef<number>(0);
  const pendingHitRef = useRef<BattleArenaHitEvent | null>(null);
  const processedHitIdsRef = useRef<Set<string>>(new Set());
  const lastRemoteTimestampRef = useRef<Record<string, number>>({});

  const localInputRef = useRef<ArenaPlayerInput>({
    moveX: 0,
    moveY: 0,
    aimAngle: 0,
    attack: false,
    dash: false,
    blast: false,
    shield: false,
  });

  const joystickTouchIdRef = useRef<number | null>(null);
  const joystickCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickKnob, setJoystickKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isJoystickActive, setIsJoystickActive] = useState<boolean>(false);

  const keysDownRef = useRef<Set<string>>(new Set());

  // Sound triggers
  const playSfx = useCallback(
    (
      type:
        | 'attack'
        | 'hit'
        | 'dash'
        | 'blast'
        | 'shield'
        | 'ko'
        | 'pickup'
        | 'countdown'
        | 'combo'
        | 'streak'
        | 'danger'
        | 'event'
        | 'final_battle'
    ) => {
      if (muted) return;
      try {
        if (type === 'attack') sound.playClick();
        else if (type === 'hit') sound.playError();
        else if (type === 'dash') sound.playBeep(false);
        else if (type === 'blast') sound.playBeep(true);
        else if (type === 'shield') sound.playSuccess();
        else if (type === 'ko') sound.playError();
        else if (type === 'pickup') sound.playSuccess();
        else if (type === 'countdown') sound.playBeep(true);
        else if (type === 'combo') sound.playSuccess();
        else if (type === 'streak') sound.playSuccess();
        else if (type === 'danger' || type === 'event') sound.playError();
        else if (type === 'final_battle') sound.playBeep(true);
      } catch {
        // Audio fallback
      }
    },
    [muted]
  );

  // ─── 1. Forensic Logging ───────────────────────────────────────────
  useEffect(() => {
    console.log(`[BA_TIMER_SOURCE]
file=src/pages/games/BattleArena.tsx
function=BattleArena
line=120
source=AUTHORITATIVE_TIMESTAMP
authoritative=HOST_FIREBASE_TIMESTAMPS`);

    console.log(`[BA_PHASE]
phase=${syncState.phase}
revision=${syncState.revision}
phaseStartedAt=${syncState.phaseStartedAt}
phaseEndsAt=${syncState.phaseEndsAt}
trigger=${syncState.transitionId}
source=gameSpecificState/battleArena`);
  }, [syncState]);

  // ─── 2. Subscribe to Authoritative Game State ──────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const syncPath = `rooms/${room.roomId}/gameSpecificState/battleArena`;
    const syncRef = fb.ref(fb.db, syncPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val: BattleArenaSyncState = normalizeArenaSyncState(snapshot.val());
        if (val && val.revision >= lastSyncRevRef.current) {
          const isNewTransition = val.transitionId !== lastTransitionIdRef.current;
          console.log(`[BA_TRANSITION_GUARD]
transitionId=${val.transitionId}
alreadyProcessed=${!isNewTransition}
accepted=${val.revision >= lastSyncRevRef.current}`);

          lastSyncRevRef.current = val.revision;
          lastTransitionIdRef.current = val.transitionId;
          setSyncState(val);
        }
      }
    };

    fb.onValue(syncRef, listener);
    return () => {
      try {
        fb.off(syncRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId]);

  // ─── 3. Host Initializes Authoritative Match Timestamps ───────────
  const initAuthoritativeMatch = useCallback(async () => {
    if (!room?.roomId || !isHost) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const countdownDuration = 3500; // 3.5s countdown
    const matchDuration = ARENA_BALANCE.MATCH_DURATION_SECONDS * 1000;
    const countdownEnds = now + countdownDuration;
    const matchEnds = countdownEnds + matchDuration;

    const initialSync: BattleArenaSyncState = {
      phase: 'countdown',
      phaseStartedAt: now,
      phaseEndsAt: matchEnds,
      countdownEndsAt: countdownEnds,
      matchEndsAt: matchEnds,
      climaxEndsAt: matchEnds,
      revision: (lastSyncRevRef.current || 0) + 1,
      hostId: playerId || room.hostId,
      transitionId: `start_${now}`,
      updatedAt: now,
    };

    console.log(`[BA_COUNTDOWN_START]
roomId=${room.roomId}
hostId=${room.hostId}
phase=countdown
startTimestamp=${now}
endTimestamp=${countdownEnds}
duration=3500`);

    console.log(`[BA_MATCH_TIMER_START]
startTimestamp=${countdownEnds}
endTimestamp=${matchEnds}
duration=${ARENA_BALANCE.MATCH_DURATION_SECONDS}
hostId=${room.hostId}`);

    console.log(`[BA_GAME_START]
playersReady=true
phase=countdown
revision=${initialSync.revision}
startTimestamp=${now}`);

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/battleArena`),
      cleanFirebasePayload(initialSync)
    );
  }, [room?.roomId, room?.hostId, isHost, playerId]);

  useEffect(() => {
    if (room && isHost && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeMatch();
    }
  }, [room, isHost, initAuthoritativeMatch]);

  // ─── 4. Authoritative Phase Transitions (Host Only) ────────────────
  const updatePhase = useCallback(
    async (nextPhase: BattleArenaPhase, triggerReason: string) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const nextRev = (lastSyncRevRef.current || 0) + 1;
      const transId = `${triggerReason}_${Date.now()}_${nextRev}`;

      console.log(`[BA_PHASE_TRANSITION]
from=${syncState.phase}
to=${nextPhase}
revision=${nextRev}
trigger=${triggerReason}
authoritativePlayer=${playerId}`);

      if (nextPhase === 'final_climax') {
        console.log(`[BA_CLIMAX_START]
trigger=${triggerReason}
startTimestamp=${Date.now()}
endTimestamp=${syncState.matchEndsAt}
duration=30`);
      }

      if (nextPhase === 'game_over') {
        const rankings = calculateArenaRankings(Object.values(playersRef.current));
        const winner = rankings[0]?.name || 'Player';
        console.log(`[BA_GAME_OVER]
reason=${triggerReason}
winner=${winner}
revision=${nextRev}
phase=game_over`);
      }

      const updated: BattleArenaSyncState = {
        ...syncState,
        phase: nextPhase,
        revision: nextRev,
        transitionId: transId,
        updatedAt: Date.now(),
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/battleArena`),
        cleanFirebasePayload(updated)
      );
    },
    [room?.roomId, isHost, playerId, syncState]
  );

  // Host checks time-based transitions
  useEffect(() => {
    if (!isHost || !room?.roomId) return;

    const watcher = setInterval(() => {
      const now = Date.now();

      if (syncState.phase === 'countdown' && now >= syncState.countdownEndsAt) {
        updatePhase('playing', 'countdown_ended');
      } else if (
        syncState.phase === 'playing' &&
        now >= syncState.matchEndsAt - 30000 &&
        now < syncState.matchEndsAt
      ) {
        updatePhase('final_climax', 'climax_threshold');
      } else if (
        (syncState.phase === 'playing' || syncState.phase === 'final_climax') &&
        now >= syncState.matchEndsAt
      ) {
        if (!gameOverTriggeredRef.current) {
          gameOverTriggeredRef.current = true;
          updatePhase('game_over', 'match_timeout');
          const finalScores: Record<string, number> = {};
          Object.values(playersRef.current).forEach((p) => {
            finalScores[p.playerId] = p.score;
          });
          updateScores(finalScores);
          finishGame();
        }
      }
    }, 200);

    return () => clearInterval(watcher);
  }, [isHost, room?.roomId, syncState, updatePhase, updateScores, finishGame]);

  // ─── 5. Synchronized Timer Presentation Tick (All Clients) ─────────
  useEffect(() => {
    const timerInterval = setInterval(() => {
      const now = Date.now();

      if (syncState.phase === 'countdown') {
        const remainingCount = Math.max(0, Math.ceil((syncState.countdownEndsAt - now) / 1000));
        setCountdown(remainingCount > 0 ? remainingCount : null);
        setIsGameOver(false);

        console.log(`[BA_COUNTDOWN_RENDER]
playerId=${playerId}
phase=countdown
now=${now}
remaining=${remainingCount}`);
      } else if (syncState.phase === 'playing' || syncState.phase === 'final_climax') {
        setCountdown(null);
        setIsGameOver(false);
        const remainingMatch = Math.max(0, Math.ceil((syncState.matchEndsAt - now) / 1000));
        setTimeLeft(remainingMatch);

        console.log(`[BA_MATCH_TIMER]
playerId=${playerId}
now=${now}
remaining=${remainingMatch}
phase=${syncState.phase}`);

        if (remainingMatch <= ARENA_BALANCE.FINAL_BATTLE_THRESHOLD_SECONDS && !climaxTriggeredRef.current) {
          climaxTriggeredRef.current = true;
          playSfx('final_battle');
          haptic.trigger('heavy');
          setEventsFeed((f) => ['🔥 FINAL BATTLE! LAST 30 SECONDS! 🔥', ...f.slice(0, 3)]);

          console.log(`[BA_CLIMAX_RENDER]
playerId=${playerId}
remaining=${remainingMatch}`);
        }
      } else if (syncState.phase === 'game_over') {
        setCountdown(null);
        setTimeLeft(0);
        setIsGameOver(true);
      }
    }, 100);

    return () => clearInterval(timerInterval);
  }, [syncState, playerId, playSfx]);

  // ─── 6. Deterministic Player Initialization & Reconciliation ───────
  useEffect(() => {
    if (!room) return;

    // Pick Map
    const map = ARENA_MAPS[0];
    setCurrentMap(map);
    if (!itemsRef.current || itemsRef.current.length === 0) {
      itemsRef.current = [...map.itemSpawns];
    }

    const initialPlayers = playersRef.current;
    const sortedPlayerIds = Object.keys(room.players || { [playerId || 'host']: { name: 'Player' } }).sort((a, b) => {
      if (a === room.hostId) return -1;
      if (b === room.hostId) return 1;
      return a.localeCompare(b);
    });

    sortedPlayerIds.forEach((pid, idx) => {
      const pInfo = room.players?.[pid];
      const spawn = map.spawnPositions[idx % map.spawnPositions.length] || { x: 100, y: 100 };
      const colors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];
      const pAbility = pid === playerId ? selectedAbility : (['dash_master', 'blast_master', 'guardian'][idx % 3] as AbilityArchetype);
      const archetype = ARENA_ARCHETYPES[pAbility] || ARENA_ARCHETYPES.dash_master;

      if (!initialPlayers[pid]) {
        initialPlayers[pid] = {
          playerId: pid,
          name: pInfo?.name || `Player ${idx + 1}`,
          color: colors[idx % colors.length],
          x: spawn.x,
          y: spawn.y,
          vx: 0,
          vy: 0,
          rotation: 0,
          ability: pAbility,
          health: archetype.maxHealth,
          maxHealth: archetype.maxHealth,
          energy: archetype.maxEnergy,
          maxEnergy: archetype.maxEnergy,
          score: 0,
          kills: 0,
          deaths: 0,
          itemsCollected: 0,
          combo: 0,
          bestCombo: 0,
          lastHitAt: 0,
          streak: 0,
          maxStreak: 0,
          bounty: 0,
          alive: true,
          shieldActive: false,
          lastAttackAt: 0,
          lastDashAt: 0,
          lastBlastAt: 0,
          lastShieldAt: 0,
        };
      } else {
        if (pInfo?.name) initialPlayers[pid].name = pInfo.name;
        if (pid === playerId) {
          initialPlayers[pid].ability = selectedAbility;
          initialPlayers[pid].maxHealth = archetype.maxHealth;
          initialPlayers[pid].maxEnergy = archetype.maxEnergy;
        }
      }
    });
  }, [room?.players, room?.hostId, playerId, selectedAbility]);

  // ─── 7. Realtime Remote Snapshot & Hit Ingestion ───────────────────
  useEffect(() => {
    if (!room?.answers) return;
    for (const [pId, raw] of Object.entries(room.answers)) {
      if (pId === playerId || !raw) continue;
      try {
        const data = JSON.parse(raw);

        // A. Handle Remote Snapshot
        const snap: BattleArenaSnapshot | undefined = data.snap || (data.type === 'BATTLE_SNAP' ? data : undefined);
        if (snap && snap.playerId === pId && playersRef.current[pId]) {
          const lastTs = lastRemoteTimestampRef.current[pId] || 0;
          if (snap.timestamp >= lastTs) {
            lastRemoteTimestampRef.current[pId] = snap.timestamp;
            const remote = playersRef.current[pId];
            remote.x = remote.x * 0.3 + snap.x * 0.7;
            remote.y = remote.y * 0.3 + snap.y * 0.7;
            remote.vx = snap.vx;
            remote.vy = snap.vy;
            remote.rotation = snap.rotation;
            remote.health = snap.health;
            remote.maxHealth = snap.maxHealth;
            remote.energy = snap.energy;
            remote.score = snap.score;
            remote.alive = snap.alive;
            remote.shieldActive = snap.shieldActive;
            remote.ability = snap.ability;
          }
        }

        // B. Handle Combat Hit on Local Player
        const hit: BattleArenaHitEvent | undefined = data.lastHit || (data.type === 'BATTLE_HIT' ? data : undefined);
        if (hit && hit.targetId === playerId) {
          if (!processedHitIdsRef.current.has(hit.hitId)) {
            processedHitIdsRef.current.add(hit.hitId);
            if (processedHitIdsRef.current.size > 50) {
              processedHitIdsRef.current.clear();
              processedHitIdsRef.current.add(hit.hitId);
            }

            console.log(`[BA_HIT]
hitId=${hit.hitId}
attackerId=${hit.attackerId}
targetId=${hit.targetId}
damage=${hit.damage}
processed=true`);

            const local = playersRef.current[playerId];
            if (local && local.alive) {
              local.vx += hit.kbX;
              local.vy += hit.kbY;
              if (local.shieldActive) {
                local.shieldActive = false;
                delete local.shieldUntil;
                playSfx('shield');
              } else {
                local.health = Math.max(0, local.health - hit.damage);
                if (local.health === 0) {
                  local.alive = false;
                  local.respawnAt = Date.now() + ARENA_BALANCE.RESPAWN_DELAY_MS;
                  local.deaths += 1;
                  local.streak = 0;
                  local.bounty = 0;
                  playSfx('ko');
                  haptic.trigger('heavy');
                } else {
                  playSfx('hit');
                  haptic.trigger('medium');
                }
              }
            }
          }
        }
      } catch {}
    }
  }, [room?.answers, playerId, playSfx]);

  // Update local player archetype when selected
  const handleSelectAbility = (ability: AbilityArchetype) => {
    setSelectedAbility(ability);
    if (playerId && playersRef.current[playerId]) {
      const arch = ARENA_ARCHETYPES[ability];
      playersRef.current[playerId] = {
        ...playersRef.current[playerId],
        ability,
        maxHealth: arch.maxHealth,
        health: Math.min(playersRef.current[playerId].health, arch.maxHealth),
        maxEnergy: arch.maxEnergy,
      };
    }
  };

  // Desktop Keyboard Handlers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysDownRef.current.add(e.code);

      if (e.code === 'Space') {
        localInputRef.current.dash = true;
      }
      if (e.code === 'KeyJ') {
        localInputRef.current.attack = true;
      }
      if (e.code === 'KeyK' || e.code === 'KeyE') {
        localInputRef.current.blast = true;
      }
      if (e.code === 'KeyL' || e.code === 'KeyQ') {
        localInputRef.current.shield = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);

      if (e.code === 'Space') localInputRef.current.dash = false;
      if (e.code === 'KeyJ') localInputRef.current.attack = false;
      if (e.code === 'KeyK' || e.code === 'KeyE') localInputRef.current.blast = false;
      if (e.code === 'KeyL' || e.code === 'KeyQ') localInputRef.current.shield = false;
    };

    const handleBlur = () => {
      keysDownRef.current.clear();
      localInputRef.current = {
        moveX: 0,
        moveY: 0,
        aimAngle: 0,
        attack: false,
        dash: false,
        blast: false,
        shield: false,
      };
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // ─── 8. Main 60 FPS Game Physics & Render Loop ────────────────────
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = Math.min(0.05, (currentTime - lastTime) / 1000);
      lastTime = currentTime;
      const now = Date.now();
      const isFinalBattle = syncState.phase === 'final_climax' || timeLeft <= ARENA_BALANCE.FINAL_BATTLE_THRESHOLD_SECONDS;

      // 1. Process Desktop Keyboard Inputs
      if (countdown === null && !isGameOver && playerId) {
        let mx = 0;
        let my = 0;
        const keys = keysDownRef.current;

        if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

        if (!isJoystickActive) {
          localInputRef.current.moveX = mx;
          localInputRef.current.moveY = my;
          if (mx !== 0 || my !== 0) {
            localInputRef.current.aimAngle = Math.atan2(my, mx);
          }
        }
      }

      // 2. Physics & State Updates
      if (countdown === null && !isGameOver) {
        // Dynamic Arena Events Lifecycle Update
        const { event: nextEvent, lastEndedAt, feedNotice } = updateDynamicEvents(
          dynamicEventRef.current,
          currentMap,
          now,
          lastEventEndedAtRef.current,
          isFinalBattle
        );
        dynamicEventRef.current = nextEvent;
        lastEventEndedAtRef.current = lastEndedAt;

        if (feedNotice) {
          playSfx('event');
          setActiveEventNotice(feedNotice);
          setEventsFeed((prev) => [feedNotice, ...prev.slice(0, 3)]);
        }

        // Apply dynamic event area effects
        applyDynamicEventEffects(
          dynamicEventRef.current,
          playersRef.current,
          dt,
          popupsRef.current,
          now
        );

        // Find leader score for comeback mechanics
        const leaderScore = Math.max(
          ...Object.values(playersRef.current).map((p) => p.score),
          0
        );

        // Update local player physics
        if (playerId && playersRef.current[playerId]) {
          const { player: updatedLocal, events: localEvents, popups: physPopups } = updatePlayerPhysics(
            playersRef.current[playerId],
            localInputRef.current,
            currentMap,
            dt,
            now,
            dynamicEventRef.current,
            leaderScore
          );
          playersRef.current[playerId] = updatedLocal;
          // Reset single-action triggers after physics consumption
          if (localInputRef.current.dash) {
            localInputRef.current.dash = false;
          }

          // Trigger sound/haptics for events
          localEvents.forEach((ev) => {
            if (ev.type === 'dash') {
              playSfx('dash');
              haptic.trigger('light');
            } else if (ev.type === 'shield') {
              playSfx('shield');
              haptic.trigger('medium');
            }
          });

          // Handle Local Attacks
          if (localInputRef.current.attack) {
            localInputRef.current.attack = false;

            // Push slash arc visual
            slashEffectsRef.current.push({
              id: `slash-${now}`,
              x: updatedLocal.x,
              y: updatedLocal.y,
              angle: updatedLocal.rotation,
              color: updatedLocal.color,
              createdAt: now,
            });

            const { updatedPlayers, events: atkEvents, popups: atkPopups } = handleBasicAttack(
              playersRef.current[playerId],
              Object.values(playersRef.current),
              now
            );
            updatedPlayers.forEach((p) => {
              playersRef.current[p.playerId] = p;
            });
            if (atkPopups.length > 0) {
              popupsRef.current = [...popupsRef.current, ...atkPopups].slice(-20);
            }
            atkEvents.forEach((ev) => {
              if (ev.type === 'attack') playSfx('attack');
              if (ev.type === 'hit') {
                playSfx('hit');
                haptic.trigger('medium');
                if (ev.actorId === playerId && ev.targetId) {
                  pendingHitRef.current = {
                    type: 'BATTLE_HIT',
                    hitId: ev.id || `hit_${playerId}_${ev.targetId}_${now}_${Math.random().toString(36).substr(2, 5)}`,
                    attackerId: playerId,
                    targetId: ev.targetId,
                    damage: ev.data?.damage || ARENA_BALANCE.BASIC_ATTACK_DAMAGE,
                    kbX: ev.data?.kbX || 0,
                    kbY: ev.data?.kbY || 0,
                    isShieldBlocked: Boolean(ev.data?.absorbed),
                    timestamp: now,
                  };
                }
              }
              if (ev.type === 'combo') {
                playSfx('combo');
              }
              if (ev.type === 'streak') {
                playSfx('streak');
                setEventsFeed((prev) => [
                  `🔥 ${playersRef.current[ev.actorId]?.name || 'Player'} IS ON A KILL STREAK (x${ev.data?.streak})!`,
                  ...prev.slice(0, 3),
                ]);
              }
              if (ev.type === 'ko') {
                playSfx('ko');
                haptic.trigger('heavy');
                setEventsFeed((prev) => [
                  `⚔️ ${playersRef.current[ev.actorId]?.name || 'Player'} KO'd ${
                    playersRef.current[ev.targetId || '']?.name || 'Player'
                  }!`,
                  ...prev.slice(0, 3),
                ]);
              }
            });
          }

          // Handle Local Blast
          if (localInputRef.current.blast) {
            localInputRef.current.blast = false;
            const { projectile, updatedAttacker } = createBlastProjectile(
              playersRef.current[playerId],
              now
            );
            if (projectile) {
              projectilesRef.current.push(projectile);
              playersRef.current[playerId] = updatedAttacker;
              playSfx('blast');
              haptic.trigger('light');
            }
          }
        }

        // Update Projectiles
        const { remainingProjectiles, updatedPlayers: postProjPlayers, events: projEvents, popups: projPopups } =
          updateProjectiles(
            projectilesRef.current,
            Object.values(playersRef.current),
            currentMap,
            now
          );
        projectilesRef.current = remainingProjectiles;
        postProjPlayers.forEach((p) => {
          playersRef.current[p.playerId] = p;
        });
        if (projPopups.length > 0) {
          popupsRef.current = [...popupsRef.current, ...projPopups].slice(-20);
        }
        projEvents.forEach((ev) => {
          if (ev.type === 'hit') {
            playSfx('hit');
            if (ev.actorId === playerId && ev.targetId) {
              pendingHitRef.current = {
                type: 'BATTLE_HIT',
                hitId: ev.id || `proj_hit_${playerId}_${ev.targetId}_${now}_${Math.random().toString(36).substr(2, 5)}`,
                attackerId: playerId,
                targetId: ev.targetId,
                damage: ev.data?.damage || ARENA_BALANCE.BLAST_DAMAGE,
                kbX: ev.data?.kbX || 0,
                kbY: ev.data?.kbY || 0,
                isShieldBlocked: Boolean(ev.data?.absorbed),
                timestamp: now,
              };
            }
          }
          if (ev.type === 'ko') {
            playSfx('ko');
            haptic.trigger('heavy');
            setEventsFeed((prev) => [
              `💥 ${playersRef.current[ev.actorId]?.name || 'Player'} BLASTED ${
                playersRef.current[ev.targetId || '']?.name || 'Player'
              }!`,
              ...prev.slice(0, 3),
            ]);
          }
        });

        // Update Item Pickups
        const { updatedPlayers: postItemPlayers, updatedItems, events: itemEvents, popups: itemPopups } =
          updateItemPickups(
            itemsRef.current,
            Object.values(playersRef.current),
            now
          );
        itemsRef.current = updatedItems;
        postItemPlayers.forEach((p) => {
          playersRef.current[p.playerId] = p;
        });
        if (itemPopups.length > 0) {
          popupsRef.current = [...popupsRef.current, ...itemPopups].slice(-20);
        }
        itemEvents.forEach((ev) => {
          if (ev.type === 'item_pickup') {
            playSfx('pickup');
            haptic.trigger('light');
          }
        });

        // Handle Respawns
        const { updatedPlayers: postRespawnPlayers, events: respawnEvents } = handlePlayerRespawns(
          Object.values(playersRef.current),
          currentMap,
          now,
          dynamicEventRef.current
        );
        postRespawnPlayers.forEach((p) => {
          playersRef.current[p.playerId] = p;
        });
        respawnEvents.forEach((ev) => {
          if (ev.type === 'respawn' && ev.actorId === playerId) {
            haptic.trigger('medium');
          }
        });

        // Broadcast Local Player Snapshot (~15Hz / ~66ms)
        if (now - lastSnapshotTimeRef.current > 66 && playerId && playersRef.current[playerId]) {
          lastSnapshotTimeRef.current = now;
          const local = playersRef.current[playerId];
          const packet: BattleArenaSyncPacket = {
            type: 'BATTLE_SYNC',
            playerId,
            snap: {
              type: 'BATTLE_SNAP',
              playerId,
              x: local.x,
              y: local.y,
              vx: local.vx,
              vy: local.vy,
              rotation: local.rotation,
              health: local.health,
              maxHealth: local.maxHealth,
              energy: local.energy,
              score: local.score,
              alive: local.alive,
              shieldActive: local.shieldActive,
              ability: local.ability,
              timestamp: now,
            },
            lastHit: pendingHitRef.current || undefined,
            timestamp: now,
          };

          submitAnswer(JSON.stringify(packet));

          if (pendingHitRef.current && now - pendingHitRef.current.timestamp > 300) {
            pendingHitRef.current = null;
          }
        }

        // Clean expired popups and effects
        popupsRef.current = popupsRef.current.filter((pop) => now - pop.createdAt < pop.durationMs);
        slashEffectsRef.current = slashEffectsRef.current.filter((s) => now - s.createdAt < 220);
      }

      // 3. Render Canvas
      renderCanvas();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [countdown, isGameOver, playerId, currentMap, playSfx, timeLeft, syncState.phase]);

  // ─── 9. Canvas 2D Rendering ────────────────────────────────────────
  const renderCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Fixed Virtual Canvas Bounds: 900x600
    const w = 900;
    const h = 600;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    const now = Date.now();
    const isFinalBattle = syncState.phase === 'final_climax' || timeLeft <= ARENA_BALANCE.FINAL_BATTLE_THRESHOLD_SECONDS;

    const THEME_COLORS: Record<string, { bg: string; grid: string; obstacle: string }> = {
      cyber: { bg: '#0b1120', grid: '#1e293b', obstacle: '#334155' },
      industrial: { bg: '#18181b', grid: '#27272a', obstacle: '#3f3f46' },
      hazard: { bg: '#1c1917', grid: '#292524', obstacle: '#44403c' },
    };
    const themeStyle = THEME_COLORS[currentMap.theme] || THEME_COLORS.cyber;

    // Clear Screen with Climax Glow
    if (isFinalBattle) {
      const pulse = 0.5 + 0.5 * Math.sin(now / 200);
      ctx.fillStyle = `rgb(${15 + pulse * 20}, ${10}, ${25})`;
    } else {
      ctx.fillStyle = themeStyle.bg;
    }
    ctx.fillRect(0, 0, w, h);

    // Draw Map Grid Lines
    ctx.strokeStyle = themeStyle.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    const gridSize = 45;
    for (let x = 0; x <= w; x += gridSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += gridSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Draw Dynamic Event Visual Zones
    if (dynamicEventRef.current && dynamicEventRef.current.state === 'active') {
      const ev = dynamicEventRef.current;
      if (ev.type === 'danger_zone') {
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(now / 150);
        ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + pulse * 0.15})`;
        ctx.strokeStyle = `rgba(239, 68, 68, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️ DANGER ZONE (-15 HP/s)', ev.x, ev.y - ev.radius - 8);
        ctx.restore();
      } else if (ev.type === 'energy_storm') {
        ctx.save();
        const pulse = 0.5 + 0.5 * Math.sin(now / 180);
        ctx.fillStyle = `rgba(59, 130, 246, ${0.15 + pulse * 0.15})`;
        ctx.strokeStyle = `rgba(147, 197, 253, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ev.x, ev.y, ev.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#60a5fa';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚡ ENERGY STORM (FAST RECHARGE)', ev.x, ev.y - ev.radius - 8);
        ctx.restore();
      }
    }

    // Draw Obstacles
    currentMap.obstacles.forEach((obs) => {
      ctx.save();
      ctx.fillStyle = themeStyle.obstacle;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Draw Items
    itemsRef.current.forEach((item) => {
      if (!item.isActive) return;
      ctx.save();
      const bounce = Math.sin(now / 200) * 3;
      ctx.translate(item.x, item.y + bounce);

      if (item.type === 'heal') {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('❤️', 0, 0);
      } else if (item.type === 'energy') {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', 0, 0);
      } else if (item.type === 'power' || item.type === 'mega_power') {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(0, 0, item.radius + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💎', 0, 0);
      } else if (item.type === 'speed') {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💨', 0, 0);
      } else if (item.type === 'shield') {
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🛡️', 0, 0);
      }
      ctx.restore();
    });

    // Draw Slash Arc Visuals
    slashEffectsRef.current.forEach((slash) => {
      ctx.save();
      const age = now - slash.createdAt;
      const progress = age / 220;
      ctx.strokeStyle = slash.color;
      ctx.lineWidth = Math.max(1, 6 * (1 - progress));
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.beginPath();
      ctx.arc(
        slash.x,
        slash.y,
        ARENA_BALANCE.BASIC_ATTACK_RANGE * (0.8 + progress * 0.4),
        slash.angle - ARENA_BALANCE.BASIC_ATTACK_ARC / 2,
        slash.angle + ARENA_BALANCE.BASIC_ATTACK_ARC / 2
      );
      ctx.stroke();
      ctx.restore();
    });

    // Draw Projectiles
    projectilesRef.current.forEach((proj) => {
      ctx.save();
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Players
    const allPlayers = Object.values(playersRef.current);
    allPlayers.forEach((p) => {
      if (!p.alive) {
        // Draw Respawn Marker
        ctx.save();
        ctx.fillStyle = 'rgba(100, 116, 139, 0.4)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, ARENA_BALANCE.PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        const sec = Math.max(0, Math.ceil(((p.respawnAt || now) - now) / 1000));
        ctx.fillText(`KO (${sec}s)`, p.x, p.y + 4);
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.translate(p.x, p.y);

      // Shield Aura
      if (p.shieldActive) {
        ctx.save();
        const shieldPulse = 0.7 + 0.3 * Math.sin(now / 100);
        ctx.strokeStyle = `rgba(52, 211, 153, ${shieldPulse})`;
        ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, ARENA_BALANCE.PLAYER_RADIUS + 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Archetype Aura & Body
      const arch = ARENA_ARCHETYPES[p.ability] || ARENA_ARCHETYPES.dash_master;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, ARENA_BALANCE.PLAYER_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = p.playerId === playerId ? 3 : 2;
      ctx.strokeStyle = p.playerId === playerId ? '#ffffff' : '#0f172a';
      ctx.stroke();

      // Aim Pointer
      ctx.save();
      ctx.rotate(p.rotation);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ARENA_BALANCE.PLAYER_RADIUS - 2, 0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Archetype Icon in Center
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(arch.icon, 0, 0);

      // Name & Score Tag
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${p.name} (${p.score})`, 0, -ARENA_BALANCE.PLAYER_RADIUS - 18);

      // Health Bar
      const barW = 46;
      const barH = 5;
      const hpPct = Math.max(0, p.health / p.maxHealth);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(-barW / 2, -ARENA_BALANCE.PLAYER_RADIUS - 12, barW, barH);
      ctx.fillStyle = hpPct > 0.5 ? '#10b981' : hpPct > 0.25 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(-barW / 2, -ARENA_BALANCE.PLAYER_RADIUS - 12, barW * hpPct, barH);

      // Energy Bar
      const energyPct = Math.max(0, p.energy / p.maxEnergy);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(-barW / 2, -ARENA_BALANCE.PLAYER_RADIUS - 6, barW, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-barW / 2, -ARENA_BALANCE.PLAYER_RADIUS - 6, barW * energyPct, 3);

      // Streak Banner
      if (p.streak >= 2) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 9px sans-serif';
        ctx.fillText(`🔥 x${p.streak}`, 0, ARENA_BALANCE.PLAYER_RADIUS + 14);
      }

      ctx.restore();
    });

    // Draw Damage Popups
    popupsRef.current.forEach((pop) => {
      ctx.save();
      const age = now - pop.createdAt;
      const progress = age / pop.durationMs;
      const yOffset = -progress * 26;
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.fillStyle = pop.color;
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y + yOffset);
      ctx.restore();
    });
  };

  // ─── 10. Virtual Joystick Handlers ─────────────────────────────────
  const handleJoystickStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (joystickTouchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    joystickTouchIdRef.current = touch.identifier;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    joystickCenterRef.current = { x: centerX, y: centerY };
    setIsJoystickActive(true);
  };

  const handleJoystickMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (joystickTouchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === joystickTouchIdRef.current) {
        const dx = touch.clientX - joystickCenterRef.current.x;
        const dy = touch.clientY - joystickCenterRef.current.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const maxRadius = 45;
        const clampedDist = Math.min(dist, maxRadius);
        const angle = Math.atan2(dy, dx);
        const knobX = Math.cos(angle) * clampedDist;
        const knobY = Math.sin(angle) * clampedDist;

        setJoystickKnob({ x: knobX, y: knobY });

        if (dist > 5) {
          const normX = dx / (dist || 1);
          const normY = dy / (dist || 1);
          localInputRef.current.moveX = normX;
          localInputRef.current.moveY = normY;
          localInputRef.current.aimAngle = angle;
        } else {
          localInputRef.current.moveX = 0;
          localInputRef.current.moveY = 0;
        }
      }
    }
  };

  const handleJoystickEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joystickTouchIdRef.current) {
        joystickTouchIdRef.current = null;
        setIsJoystickActive(false);
        setJoystickKnob({ x: 0, y: 0 });
        localInputRef.current.moveX = 0;
        localInputRef.current.moveY = 0;
      }
    }
  };

  if (!room) return null;

  const localPlayer = playerId ? playersRef.current[playerId] : null;
  const rankings = calculateArenaRankings(Object.values(playersRef.current));
  const isFinalBattle = syncState.phase === 'final_climax' || timeLeft <= ARENA_BALANCE.FINAL_BATTLE_THRESHOLD_SECONDS;

  return (
    <div className="flex-1 flex flex-col items-center justify-between w-full h-full max-h-screen bg-slate-950 text-white select-none overflow-hidden touch-none font-sans">
      {/* ─── TOP STATUS HUD ─────────────────────────────────────────────── */}
      <div className="w-full px-3 sm:px-6 py-2 flex items-center justify-between border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md z-10 shrink-0">
        {/* Left: Map Title & Archetype Selector */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
              {currentMap.name}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              {(['dash_master', 'blast_master', 'guardian'] as AbilityArchetype[]).map((ab) => {
                const isSelected = selectedAbility === ab;
                const arch = ARENA_ARCHETYPES[ab];
                return (
                  <button
                    key={ab}
                    onClick={() => handleSelectAbility(ab)}
                    className={`px-2 py-0.5 rounded-lg text-xs font-black transition-all flex items-center gap-1 cursor-pointer border ${
                      isSelected
                        ? 'bg-amber-500 border-amber-300 text-slate-950 shadow-sm shadow-amber-500/40 scale-105'
                        : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                    title={arch.description}
                  >
                    <span>{arch.icon}</span>
                    <span className="hidden sm:inline text-[11px]">{arch.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center: Synchronized Match Timer */}
        <div
          className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full border transition-all ${
            isFinalBattle
              ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse scale-105 shadow-md shadow-rose-500/30'
              : 'bg-slate-800/70 border-slate-700 text-slate-200'
          }`}
        >
          <TimerIcon className="w-4 h-4" />
          <span className="font-mono font-black text-sm sm:text-base">
            {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>
          {isFinalBattle && <span className="text-[10px] font-black uppercase ml-1">CLIMAX!</span>}
        </div>

        {/* Right: Audio Toggle & Live Leader */}
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-[9px] text-slate-400 uppercase font-bold">Leader</span>
            <span className="text-xs font-black text-amber-400">
              👑 {rankings[0]?.name || 'Player'} ({rankings[0]?.score || 0})
            </span>
          </div>
          <button
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
            aria-label="Toggle Sound"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ─── LIVE COMBAT CANVAS AREA ────────────────────────────────────── */}
      <div className="relative flex-1 w-full flex items-center justify-center p-1 sm:p-3 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full max-w-[900px] max-h-[600px] object-contain rounded-2xl sm:rounded-3xl border border-slate-800 shadow-2xl shadow-slate-950/80 bg-slate-900"
        />

        {/* Dynamic Event Broadcast Overlay */}
        {activeEventNotice && (
          <div className="absolute top-4 sm:top-6 px-4 py-1.5 rounded-full bg-slate-900/90 border border-amber-500/60 shadow-lg text-amber-300 text-xs sm:text-sm font-black flex items-center gap-2 animate-bounce pointer-events-none">
            <span>⚡</span>
            <span>{activeEventNotice}</span>
          </div>
        )}

        {/* Live Combat Event Feed (Top Right of Canvas) */}
        <div className="absolute top-4 right-4 hidden sm:flex flex-col items-end gap-1 pointer-events-none max-w-xs">
          {eventsFeed.map((ev, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-800 text-[11px] font-bold text-slate-300 backdrop-blur-xs animate-fade-in"
            >
              {ev}
            </span>
          ))}
        </div>

        {/* ─── SYNCHRONIZED COUNTDOWN OVERLAY ──────────────────────────── */}
        {countdown !== null && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center z-40">
            <div className="flex flex-col items-center animate-scale-up">
              <Swords className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
              <h3 className="text-xl sm:text-2xl font-black text-slate-200">GET READY!</h3>
              <p className="text-xs text-slate-400 mb-4">Choose your combat archetype below</p>
              <div className="text-7xl sm:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-rose-500 to-indigo-500 animate-pulse font-mono">
                {countdown === 0 ? 'FIGHT!' : countdown}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── MOBILE & TABLET TOUCH CONTROLS ─────────────────────────────── */}
      {countdown === null && !isGameOver && (
        <div className="w-full px-3 sm:px-8 md:px-12 py-2 pb-6 sm:pb-10 flex flex-col gap-2 z-20 shrink-0 bg-slate-950/90 sm:bg-transparent backdrop-blur-xs sm:backdrop-blur-none border-t border-slate-800/80 sm:border-0 select-none">
          {/* Desktop Keyboard Quick Guide */}
          <div className="hidden sm:flex items-center justify-center gap-3 py-1 px-3 rounded-lg bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">⌨️ ควบคุม:</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-white font-mono">WASD</kbd> เดิน/เล็ง</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-rose-400 font-mono">J</kbd> โจมตี</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-400 font-mono">K/E</kbd> บลาสต์</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 font-mono">Space</kbd> พุ่ง</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-mono">L/Q</kbd> โล่</span>
          </div>

          {/* Touch Controls Row: Anchored Left & Right Thumb Zones */}
          <div className="flex items-end justify-between gap-4 w-full">
            {/* Left Thumb Zone: Virtual Joystick */}
            <div
              className="relative w-26 h-26 sm:w-34 sm:h-34 md:w-38 md:h-38 rounded-full bg-slate-900/90 border-2 border-slate-700/90 flex items-center justify-center touch-none shadow-xl"
              onTouchStart={handleJoystickStart}
              onTouchMove={handleJoystickMove}
              onTouchEnd={handleJoystickEnd}
              onTouchCancel={handleJoystickEnd}
            >
              <div
                className="w-11 h-11 sm:w-15 sm:h-15 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-amber-400 to-amber-500 border-2 border-amber-200 shadow-md shadow-amber-500/40 transition-transform pointer-events-none"
                style={{
                  transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)`,
                }}
              />
            </div>

            {/* Right Thumb Zone: 2x2 Action Pad Cluster */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 p-2 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl backdrop-blur-xs">
              {/* Shield (Upper-Left) */}
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  localInputRef.current.shield = true;
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  localInputRef.current.shield = false;
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  localInputRef.current.shield = true;
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  localInputRef.current.shield = false;
                }}
                className="w-13 h-13 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 active:scale-90 border border-emerald-300/40 flex flex-col items-center justify-center text-white shadow-md shadow-emerald-600/30 touch-none cursor-pointer"
                aria-label="Shield"
              >
                <Shield className="w-5 h-5 sm:w-7 sm:h-7" />
                <span className="text-[9px] sm:text-[11px] font-black mt-0.5">SHIELD</span>
              </button>

              {/* Blast (Upper-Right) */}
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  localInputRef.current.blast = true;
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  localInputRef.current.blast = false;
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  localInputRef.current.blast = true;
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  localInputRef.current.blast = false;
                }}
                className="w-13 h-13 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl bg-gradient-to-br from-sky-500 to-sky-700 active:scale-90 border border-sky-300/40 flex flex-col items-center justify-center text-white shadow-md shadow-sky-600/30 touch-none cursor-pointer"
                aria-label="Blast"
              >
                <Crosshair className="w-5 h-5 sm:w-7 sm:h-7" />
                <span className="text-[9px] sm:text-[11px] font-black mt-0.5">BLAST</span>
              </button>

              {/* Dash (Lower-Left) */}
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  localInputRef.current.dash = true;
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  localInputRef.current.dash = false;
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  localInputRef.current.dash = true;
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  localInputRef.current.dash = false;
                }}
                className="w-13 h-13 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 active:scale-90 border border-amber-200/50 flex flex-col items-center justify-center text-slate-950 shadow-md shadow-amber-500/30 font-black touch-none cursor-pointer"
                aria-label="Dash"
              >
                <Zap className="w-5 h-5 sm:w-7 sm:h-7" />
                <span className="text-[9px] sm:text-[11px] font-black mt-0.5">DASH</span>
              </button>

              {/* Melee Attack (Lower-Right Primary) */}
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  localInputRef.current.attack = true;
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  localInputRef.current.attack = false;
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  localInputRef.current.attack = true;
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  localInputRef.current.attack = false;
                }}
                className="w-13 h-13 sm:w-16 sm:h-16 md:w-18 md:h-18 rounded-2xl bg-gradient-to-br from-rose-500 to-rose-600 active:scale-90 border-2 border-rose-300 flex flex-col items-center justify-center text-white shadow-lg shadow-rose-600/40 touch-none cursor-pointer ring-2 ring-rose-500/30"
                aria-label="Attack"
              >
                <Swords className="w-5 h-5 sm:w-7 sm:h-7" />
                <span className="text-[9px] sm:text-[11px] font-black mt-0.5">ATTACK</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── POST-MATCH RESULT SCREEN ───────────────────────────────────── */}
      {isGameOver && (
        <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center z-50 p-4">
          <div className="w-full max-w-md p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col items-center animate-scale-up">
            <Trophy className="w-12 h-12 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">MATCH RESULTS</h2>
            <p className="text-xs text-slate-400 mb-4">Battle Arena v1.2 Combat Summary</p>

            {/* Podium Standings */}
            <div className="w-full space-y-2 mb-6 max-h-56 overflow-y-auto">
              {rankings.map((p, idx) => {
                const isWinner = idx === 0;
                const isMe = p.playerId === playerId;
                const arch = ARENA_ARCHETYPES[p.ability] || ARENA_ARCHETYPES.dash_master;
                return (
                  <div
                    key={p.playerId}
                    className={`flex items-center justify-between p-3 rounded-xl border ${
                      isWinner
                        ? 'bg-amber-500/10 border-amber-500/40 text-white'
                        : isMe
                        ? 'bg-sky-500/10 border-sky-500/30 text-white'
                        : 'bg-slate-800/50 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-black w-5 text-center">
                        {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                      </span>
                      <div>
                        <div className="text-xs font-bold flex items-center gap-1.5">
                          {arch.icon} {p.name} {isMe ? '(You)' : ''}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          KO: {p.kills} | Deaths: {p.deaths} | Best Combo: x{p.bestCombo || 1} |
                          Items: {p.itemsCollected || 0}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-amber-400">{p.score} pts</div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Rematch & Navigation Actions */}
            <div className="flex items-center gap-3 w-full">
              <button
                onClick={() => {
                  if (isHost) {
                    playAgain();
                  } else {
                    setCountdown(3);
                    setIsGameOver(false);
                    setTimeLeft(ARENA_BALANCE.MATCH_DURATION_SECONDS);
                  }
                }}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                PLAY AGAIN
              </button>
              <button
                onClick={leaveRoom}
                className="px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
              >
                EXIT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default BattleArena;
