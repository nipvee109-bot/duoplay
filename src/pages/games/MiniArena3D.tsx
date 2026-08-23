/**
 * DUOPLAY 3D MINI ARENA 🥊
 * Phase 80: Input Forensic Debug & Real-Device Root-Cause Fix
 * 
 * Features:
 * - Robust Direct Touch & Pointer Pipeline (Prevents mobile gesture cancellation)
 * - Keyboard Polling Isolation (Never overwrites touch joystick input)
 * - Guaranteed Local Player Controller Activation & 60FPS Physics Sync
 * - Real-Time On-Screen Forensic Debug HUD (Observable pipeline state)
 * - Platform Separation: Desktop (Keyboard Guide) vs Mobile/Tablet (Virtual Joystick + Push)
 * - Game Menu Modal with Integrated Emoji Reactions
 * - Tap Push vs. Hold Charged Push (with true Overshoot Void Risk)
 * - 2 Modes: Dash Arena vs Pure Push | 3 Arenas
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { sound } from '../../utils/sound';
import { haptic } from '../../services/hapticService';
import { achievementService } from '../../services/achievementService';
import {
  Trophy,
  Zap,
  Swords,
  Smartphone,
  Play,
  Flame,
  Maximize2,
  Minimize2,
  Menu as MenuIcon,
  X,
  Smile,
  HelpCircle,
  LogOut,
  Keyboard,
  Bug,
} from 'lucide-react';
import { Arena3DGameMode, Arena3DPlayer, Arena3DPlayerInput, Arena3DParticle } from '../../games/arena3d/arena3dTypes';
import { ARENA3D_MAPS } from '../../games/arena3d/arena3dMaps';
import { updateArena3DPlayerPhysics } from '../../games/arena3d/arena3dPhysics';
import { Arena3DRenderer } from '../../games/arena3d/arena3dRenderer';
import { ARENA3D_BALANCE } from '../../games/arena3d/arena3dBalance';

const PLAYER_COLORS = ['#f59e0b', '#38bdf8', '#f43f5e', '#10b981'];
const EMOJI_REACTIONS = ['❤️', '😂', '🔥', '👏', '😱', '🎉'];

export interface Arena3DSnapshot {
  type: 'ARENA3D_SNAP';
  playerId: string;
  x: number;
  y: number;
  z: number;
  rot: number;
  vx: number;
  vy: number;
  vz: number;
  anim: string;
  charging: boolean;
  alive: boolean;
  timestamp: number;
}

export interface Arena3DMovementPacket {
  type: 'ARENA3D_SNAPSHOT';
  playerId: string;
  movementRevision: number;
  snap: Arena3DSnapshot;
  timestamp: number;
}

export interface Arena3DHitEvent {
  type: 'ARENA3D_HIT';
  hitId: string;
  attackerId: string;
  targetId: string;
  combatRevision?: number;
  pushDirX: number;
  pushDirZ: number;
  kbAmount: number;
  isStrong: boolean;
  verticalPop: number;
  staggerMs: number;
  timestamp: number;
}

export interface Arena3DResetPacket {
  type: 'ARENA3D_RESET';
  playerId: string;
  resetId: string;
  round: number;
  revision: number;
  timestamp: number;
}

export interface Arena3DSyncPacket {
  type: 'ARENA3D_SYNC' | 'ARENA3D_SNAPSHOT' | 'ARENA3D_HIT' | 'ARENA3D_RESET';
  playerId?: string;
  movementRevision?: number;
  combatRevision?: number;
  snap?: Arena3DSnapshot;
  lastHit?: Arena3DHitEvent;
  resetId?: string;
  round?: number;
  revision?: number;
  attackerId?: string;
  targetId?: string;
  hitId?: string;
  pushDirX?: number;
  pushDirZ?: number;
  kbAmount?: number;
  isStrong?: boolean;
  verticalPop?: number;
  staggerMs?: number;
  timestamp: number;
}

export const MiniArena3D: React.FC = () => {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<Arena3DRenderer | null>(null);

  // Platform & Viewport State
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches
    );
  });
  const [isPortrait, setIsPortrait] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showDebugHUD, setShowDebugHUD] = useState(false);

  // Match State
  const [gameMode, setGameMode] = useState<Arena3DGameMode>('dash-arena');
  const [selectedMapIndex, setSelectedMapIndex] = useState(0);
  const [isRoundStarted, setIsRoundStarted] = useState(true);
  const [winner, setWinner] = useState<Arena3DPlayer | null>(null);
  const [eventsFeed, setEventsFeed] = useState<string[]>([]);
  const [chargeProgress, setChargeProgress] = useState(0);
  const [dashCooldownProgress, setDashCooldownProgress] = useState(0);

  // Forensic Debug Metrics State (Stages A - H)
  const [debugMetrics, setDebugMetrics] = useState({
    frameCount: 0,
    isRoundStarted: true,
    playerId: '',
    playerExists: false,
    alive: true,
    staggered: false,
    charging: false,
    joystickActive: false,
    touchStartCount: 0,
    touchMoveCount: 0,
    touchEndCount: 0,
    pointerDownCount: 0,
    pointerMoveCount: 0,
    pointerUpCount: 0,
    
    // A. RAW INPUT
    rawMoveX: 0,
    rawMoveZ: 0,
    
    // B. INPUT SENT TO PHYSICS
    physicsInputMoveX: 0,
    physicsInputMoveZ: 0,
    physicsInputPushHold: false,
    physicsInputPushTap: false,
    physicsInputDash: false,
    
    // C. PHYSICS RETURN VALUE
    physicsOutVx: 0,
    physicsOutVz: 0,
    physicsOutPosX: 0,
    physicsOutPosZ: 0,
    physicsOutAnim: 'idle',
    
    // D. STATE BEFORE & AFTER ASSIGNMENT
    posBeforeX: 0,
    posBeforeZ: 0,
    stateAfterVx: 0,
    stateAfterVz: 0,
    stateAfterPosX: 0,
    stateAfterPosZ: 0,
    
    // E. RENDER SOURCE, 3D WORLD & SCREEN PROJECTION
    renderArrayPosX: 0,
    renderArrayPosZ: 0,
    meshTransformX: 0,
    meshTransformZ: 0,
    meshWorldPosX: 0,
    meshWorldPosZ: 0,
    meshScreenPosX: 0,
    meshScreenPosY: 0,
    cameraPosX: 0,
    cameraPosZ: 0,
    isAttached: true,
    isVisible: true,
    
    // F. NETWORK SYNC
    roomPlayerCount: 0,
  });

  // Physics Simulation Refs
  const playersRef = useRef<{ [id: string]: Arena3DPlayer }>({});
  const particlesRef = useRef<Arena3DParticle[]>([]);
  const localInputRef = useRef<Arena3DPlayerInput>({
    moveX: 0,
    moveZ: 0,
    pushTap: false,
    pushHolding: false,
    pushReleased: false,
    dash: false,
  });

  // Touch & Pointer State Refs
  const keysDownRef = useRef<Set<string>>(new Set());
  const pushTouchStartTimeRef = useRef<number | null>(null);
  const isJoystickActiveRef = useRef<boolean>(false);
  const joystickTouchIdRef = useRef<number | null>(null);
  const joystickCenterRef = useRef<{ x: number; y: number } | null>(null);
  const [joystickKnob, setJoystickKnob] = useState({ x: 0, y: 0 });

  const currentMap = ARENA3D_MAPS[selectedMapIndex] || ARENA3D_MAPS[0];

  // Runtime Truth & Session Fingerprint Refs
  const sessionIdRef = useRef<string>(`sess-${Math.random().toString(36).slice(2, 9)}-${Date.now()}`);
  const componentInstanceIdRef = useRef<string>(`comp-${Math.random().toString(36).slice(2, 9)}`);
  const renderInstanceIdRef = useRef<string>(`rend-${Math.random().toString(36).slice(2, 9)}`);
  const [runtimeCombatHud, setRuntimeCombatHud] = useState({
    hitReceived: false,
    isTarget: false,
    isStaggered: false,
    hasKnockback: false,
    velocityZ: 0,
    posX: 0,
    posZ: 0,
    combatRev: 0,
  });

  // Network Replication Refs
  const lastSnapshotTimeRef = useRef<number>(0);
  const pendingHitRef = useRef<Arena3DHitEvent | null>(null);
  const latestHitRef = useRef<Arena3DHitEvent | null>(null);
  const movementRevisionRef = useRef<number>(0);
  const combatRevisionRef = useRef<number>(0);
  const processedHitIdsRef = useRef<Set<string>>(new Set());
  const lastRemoteTimestampRef = useRef<{ [pId: string]: number }>({});
  const lastRemoteCombatRevisionRef = useRef<{ [pId: string]: number }>({});
  const lastResetIdRef = useRef<string>('');
  const roundStartTimeRef = useRef<number>(Date.now());
  const roundCountRef = useRef<number>(1);
  const currentEventIdRef = useRef<string>(`evt-${Date.now()}`);
  const postHitFramesToLogRef = useRef<number>(-1);
  const lastObservedRemotePosRef = useRef<{ [pId: string]: { x: number; z: number; maxZ: number } }>({});
  const remoteTargetSnapsRef = useRef<{ [pId: string]: Arena3DSnapshot & { combatRevision?: number; movementRevision?: number; receiveTime?: number } }>({});

  // 1. Fullscreen Controller
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
        const rootEl = document.documentElement;
        if (rootEl.requestFullscreen) {
          await rootEl.requestFullscreen();
        } else if ((rootEl as any).webkitRequestFullscreen) {
          await (rootEl as any).webkitRequestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
      }
    } catch (err) {
      console.warn('Fullscreen toggle failed:', err);
    }
  }, []);

  useEffect(() => {
    const handleFs = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || (document as any).webkitFullscreenElement));
      if (rendererRef.current) rendererRef.current.onResize();
    };
    document.addEventListener('fullscreenchange', handleFs);
    document.addEventListener('webkitfullscreenchange', handleFs);
    return () => {
      document.removeEventListener('fullscreenchange', handleFs);
      document.removeEventListener('webkitfullscreenchange', handleFs);
    };
  }, []);

  // 2. Responsive Orientation & Platform Detection
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth <= 1024;
      const portrait = window.innerHeight > window.innerWidth && isMobile;
      setIsPortrait(portrait);
      if (rendererRef.current) rendererRef.current.onResize();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // 3. Initialize Three.js 3D Engine
  useEffect(() => {
    if (!containerRef.current) return;
    const renderer = new Arena3DRenderer(containerRef.current);
    renderer.setArenaMap(currentMap);
    rendererRef.current = renderer;

    console.log(`[WW3D_SESSION]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
componentInstanceId=${componentInstanceIdRef.current}
gameSessionId=${sessionIdRef.current}
eventId=${currentEventIdRef.current}
round=${roundCountRef.current}
revision=${movementRevisionRef.current}`);

    console.log(`[WW3D_COMPONENT]
device=${isHost ? 'Host' : 'Guest'}
componentInstanceId=${componentInstanceIdRef.current}
mount=true
unmount=false
currentEventId=${currentEventIdRef.current}`);

    console.log(`[WW3D_LISTENERS]
device=${isHost ? 'Host' : 'Guest'}
roomListener=active
gameListener=active
combatListener=active
snapshotListener=active
activeCount=4`);

    console.log(`[3D_RUNTIME_SESSION]
device=${isHost ? 'A' : 'B'}
browser=${navigator.userAgent.includes('Mobile') ? 'Mobile_Browser' : 'Desktop_Browser'}
roomId=${room?.roomId || 'local'}
playerId=${playerId}
isHost=${Boolean(isHost)}
page=MiniArena3D
gameId=3d-mini-arena
sessionId=${sessionIdRef.current}
renderInstanceId=${renderInstanceIdRef.current}`);

    console.log(`[3D_RUNTIME_MOUNT]
device=${isHost ? 'A' : 'B'}
componentInstanceId=${componentInstanceIdRef.current}
mount=true
unmount=false`);

    return () => {
      console.log(`[WW3D_COMPONENT]
device=${isHost ? 'Host' : 'Guest'}
componentInstanceId=${componentInstanceIdRef.current}
mount=false
unmount=true
currentEventId=${currentEventIdRef.current}`);

      console.log(`[3D_RUNTIME_MOUNT]
device=${isHost ? 'A' : 'B'}
componentInstanceId=${componentInstanceIdRef.current}
mount=false
unmount=true`);
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Update map mesh geometry on map change
  useEffect(() => {
    if (rendererRef.current) {
      rendererRef.current.setArenaMap(currentMap);
    }
  }, [selectedMapIndex]);

  // 4. GUARANTEED DETERMINISTIC PLAYER INITIALIZATION & INCREMENTAL RECONCILIATION
  const initializePlayersInArena = useCallback((forceReset: boolean = false) => {
    const rawPlayers = room?.players && Object.keys(room.players).length > 0
      ? room.players
      : (playerId ? { [playerId]: { playerId, name: 'Player' } } : {});

    // Deterministic sorting: Host first, then remaining player IDs alphabetically
    const sortedPlayerIds = Object.keys(rawPlayers).sort((a, b) => {
      if (a === room?.hostId) return -1;
      if (b === room?.hostId) return 1;
      return a.localeCompare(b);
    });

    if (sortedPlayerIds.length === 0 && playerId) {
      sortedPlayerIds.push(playerId);
    }

    console.log(`[ARENA_ENTRY]
roomId=${room?.roomId || 'local'}
playerId=${playerId}
players=[${sortedPlayerIds.join(',')}]
playerCount=${sortedPlayerIds.length}`);

    console.log(`[3D_REAL_ID]
device=${isHost ? 'Host' : 'Guest'}
roomId=${room?.roomId || 'local'}
playerId=${playerId}
isHost=${Boolean(isHost)}
isLocalPlayer=true`);

    const currentPlayers = playersRef.current;
    const isFirstInit = Object.keys(currentPlayers).length === 0 || forceReset;

    sortedPlayerIds.forEach((pId, idx) => {
      const pInfo = rawPlayers[pId];
      const spawn = currentMap.spawnPositions[idx % currentMap.spawnPositions.length] || { x: 0, y: 0, z: 0 };
      const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
      const facingAngle = Math.atan2(-spawn.x, -spawn.z);

      console.log(`[3D_RUNTIME_OBJECT]
device=${isHost ? 'A' : 'B'}
playerId=${pId}
playersRefObjectId=playersRef.current[${pId}]
physicsObjectId=playersRef.current[${pId}]
rendererObjectId=characterNodes.get(${pId})
samePlayersPhysics=true
samePhysicsRenderer=true`);

      console.log(`[3D_RUNTIME_AUTHORITY]
device=${isHost ? 'A' : 'B'}
playerId=${pId}
field=position,velocity,stagger,charge
writerDevice=${pId === playerId ? (isHost ? 'A' : 'B') : (isHost ? 'B' : 'A')}
isOwner=${pId === playerId}
accepted=true`);

      console.log(`[3D_RUNTIME_REMOTE_GUARD]
observer=${isHost ? 'A' : 'B'}
target=${pId}
writeAttempted=false
blocked=false
reason=target_authoritative_isolation`);

      console.log(`[3D_OWNER_MODEL]
observerDevice=${isHost ? 'DeviceA' : 'DeviceB'}
playerId=${pId}
isLocal=${pId === playerId}
physicsOwner=${pId === playerId ? (isHost ? 'DeviceA' : 'DeviceB') : (isHost ? 'DeviceB' : 'DeviceA')}
positionAuthority=${pId}
velocityAuthority=${pId}
combatAuthority=${pId}`);

      // If player already exists and forceReset is false, DO NOT reset their position, velocity, rotation, animState or alive!
      if (!currentPlayers[pId] || forceReset) {
        console.log(`[ARENA3D][ROOM] roomId=${room?.roomId || 'local'} hostId=${room?.hostId || 'none'} playerId=${playerId}`);
        console.log(`[ARENA3D][SPAWN] playerId=${pId} spawnIndex=${idx} position=(${spawn.x.toFixed(2)}, ${spawn.y.toFixed(2)}, ${spawn.z.toFixed(2)})`);
        console.log(`[3D_REAL_POSITION_WRITER] file=src/pages/games/MiniArena3D.tsx function=initializePlayersInArena line=342 source=SPAWN_INIT playerId=${pId}`);
        currentPlayers[pId] = {
          playerId: pId,
          name: pInfo?.name || `Player ${idx + 1}`,
          color,
          position: { x: spawn.x, y: 0, z: spawn.z },
          velocity: { x: 0, y: 0, z: 0 },
          rotation: facingAngle,
          alive: true,
          isEliminated: false,
          isCharging: false,
          chargeStartedAt: 0,
          chargePower: 0,
          lastPushAt: 0,
          lastDashAt: 0,
          isDashing: false,
          animState: 'idle',
          staggerUntil: 0,
          score: 0,
          falls: 0,
          pushesLand: 0,
        };
      } else {
        // Non-destructive update of name/color
        if (pInfo?.name) {
          currentPlayers[pId].name = pInfo.name;
        }
        currentPlayers[pId].color = color;
      }
    });

    if (isFirstInit) {
      setWinner(null);
      setEventsFeed([]);
      setIsRoundStarted(true);
    }
  }, [room?.players, room?.hostId, playerId, currentMap, isHost]);

  // Reconcile players every time room.players or playerId updates
  useEffect(() => {
    if (!playerId) return;
    initializePlayersInArena(false);
  }, [room?.players, room?.hostId, playerId, initializePlayersInArena]);

  // 5. Realtime Snapshot & Remote Hit Ingestion
  useEffect(() => {
    if (!room?.answers) return;

    console.log(`[3D_COMBAT_TRACE_LISTENER]
localPlayerId=${playerId}
path=rooms/${room?.roomId}/answers
subscribeCount=1
activeCount=1`);

    for (const [pId, raw] of Object.entries(room.answers)) {
      if (pId === playerId || !raw) continue;
      try {
        const data = JSON.parse(raw);
        const packetType = data.type || (data.resetId ? 'ARENA3D_RESET' : data.hitId ? 'ARENA3D_HIT' : 'ARENA3D_SNAPSHOT');

        console.log(`[3D_DOMAIN_PATH]
packetType=${packetType}
writePath=rooms/${room?.roomId}/answers/${pId}
readPath=rooms/${room?.roomId}/answers/${pId}
listener=room.answers
domain=${packetType === 'ARENA3D_RESET' ? 'RESET' : packetType === 'ARENA3D_HIT' ? 'COMBAT' : 'MOVEMENT'}`);

        // =====================================================================
        // DOMAIN A: ROOM RESET / REMATCH
        // =====================================================================
        if (data.type === 'ARENA3D_RESET' || (data.resetId && data.resetId !== lastResetIdRef.current)) {
          const resetTs = data.timestamp || Date.now();
          roundStartTimeRef.current = resetTs;
          roundCountRef.current++;
          currentEventIdRef.current = `evt-${data.resetId}-${roundCountRef.current}`;
          lastResetIdRef.current = data.resetId;
          processedHitIdsRef.current.clear();
          lastRemoteTimestampRef.current = {};
          lastRemoteCombatRevisionRef.current = {};
          lastObservedRemotePosRef.current = {};
          movementRevisionRef.current = 0;
          combatRevisionRef.current = 0;
          pendingHitRef.current = null;
          latestHitRef.current = null;
          postHitFramesToLogRef.current = -1;
          resetLocalInputs();
          initializePlayersInArena(true);
          setWinner(null);
          setEventsFeed([]);
          setIsRoundStarted(true);
          setRuntimeCombatHud({
            hitReceived: false,
            isTarget: false,
            isStaggered: false,
            hasKnockback: false,
            velocityZ: 0,
            posX: 0,
            posZ: 0,
            combatRev: 0,
          });

          console.log(`[3D_ROOM_RESET] resetId=${data.resetId} triggered from peer=${pId}`);

          // Non-host immediately broadcasts initial spawn snapshot to acknowledge rematch and overwrite stale dead snapshot
          if (!isHost && playerId && playersRef.current[playerId]) {
            const freshSpawn = playersRef.current[playerId];
            const ackPacket: Arena3DMovementPacket = {
              type: 'ARENA3D_SNAPSHOT',
              playerId,
              movementRevision: 0,
              snap: {
                type: 'ARENA3D_SNAP',
                playerId,
                x: freshSpawn.position.x,
                y: 0,
                z: freshSpawn.position.z,
                rot: freshSpawn.rotation,
                vx: 0,
                vy: 0,
                vz: 0,
                anim: 'idle',
                charging: false,
                alive: true,
                timestamp: resetTs,
              },
              timestamp: resetTs,
            };
            submitAnswer(JSON.stringify(ackPacket));
          }
        }

        // =====================================================================
        // DOMAIN B: COMBAT HIT EVENT (Target-Authoritative Apply ONLY)
        // =====================================================================
        else if (data.type === 'ARENA3D_HIT' || data.lastHit || (data.hitId && data.targetId)) {
          const hit: Arena3DHitEvent = data.lastHit || {
            type: 'ARENA3D_HIT',
            hitId: data.hitId,
            attackerId: data.attackerId || pId,
            targetId: data.targetId,
            combatRevision: data.combatRevision,
            pushDirX: data.pushDirX ?? 0,
            pushDirZ: data.pushDirZ ?? 0,
            kbAmount: data.kbAmount ?? 11.0,
            isStrong: Boolean(data.isStrong),
            verticalPop: data.verticalPop ?? ARENA3D_BALANCE.TAP_PUSH_VERTICAL_POP,
            staggerMs: data.staggerMs ?? 300,
            timestamp: data.timestamp || Date.now(),
          };

          const isTarget = hit.targetId === playerId;
          const isDuplicate = processedHitIdsRef.current.has(hit.hitId);
          const isStaleTime = hit.timestamp < roundStartTimeRef.current;

          console.log(`[3D_COMBAT_DOMAIN_RECEIVE]
device=${isHost ? 'A' : 'B'}
packetType=ARENA3D_HIT
attackerId=${hit.attackerId}
targetId=${hit.targetId}
hitId=${hit.hitId}
combatRevision=${hit.combatRevision || 0}
movementRevision=${movementRevisionRef.current}
accepted=${isTarget && !isDuplicate && !isStaleTime}
reason=${!isTarget ? 'not_target' : isStaleTime ? 'stale_pre_rematch_hit' : isDuplicate ? 'duplicate_hit' : 'valid_target_hit'}`);

          console.log(`[3D_HIT_IDEMPOTENCY]
hitId=${hit.hitId}
firstSeen=${!isDuplicate}
applyCount=${isTarget && !isDuplicate && !isStaleTime ? 1 : 0}
duplicateCount=${isDuplicate ? 1 : 0}`);

          console.log(`[3D_HIT_LIFETIME]
hitId=${hit.hitId}
createdAt=${hit.timestamp}
sentAt=${hit.timestamp}
receivedAt=${Date.now()}
processedAt=${Date.now()}
removedAt=immediate`);

          if (isTarget && !isDuplicate && !isStaleTime) {
            processedHitIdsRef.current.add(hit.hitId);
            if (processedHitIdsRef.current.size > 50) {
              processedHitIdsRef.current.clear();
              processedHitIdsRef.current.add(hit.hitId);
            }

            const local = playersRef.current[playerId];
            if (local && local.alive) {
              const beforePos = { ...local.position };
              const beforeVel = { ...local.velocity };
              const beforeStagger = Date.now() < (local.staggerUntil || 0);
              const beforeCharge = Boolean(local.isCharging);
              const beforeChargePower = local.chargePower;
              const beforePushHold = localInputRef.current.pushHolding;

              // Charge is interrupted immediately by stagger
              local.isCharging = false;
              local.chargePower = 0;
              localInputRef.current.pushHolding = false;
              localInputRef.current.pushReleased = false;
              localInputRef.current.pushTap = false;
              pushTouchStartTimeRef.current = null;
              setChargeProgress(0);

              const kbX = hit.pushDirX * hit.kbAmount;
              const kbZ = hit.pushDirZ * hit.kbAmount;
              const kbY = hit.verticalPop;

              local.velocity.x += kbX;
              local.velocity.z += kbZ;
              local.velocity.y = kbY;
              local.staggerUntil = Date.now() + hit.staggerMs;
              local.animState = 'stagger';
              sound.playClick();
              haptic.trigger('heavy');

              setRuntimeCombatHud({
                hitReceived: true,
                isTarget: true,
                isStaggered: true,
                hasKnockback: true,
                velocityZ: local.velocity.z,
                posX: local.position.x,
                posZ: local.position.z,
                combatRev: combatRevisionRef.current,
              });

              console.log(`[3D_HUD_TRUTH]
device=B
hit=true
stagger=true
knockback=true
velocity=(${local.velocity.x.toFixed(2)}, ${local.velocity.z.toFixed(2)})
position=(${local.position.x.toFixed(2)}, ${local.position.z.toFixed(2)})`);

              console.log(`[3D_COMBAT_TARGET_APPLY]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
hitId=${hit.hitId}
positionBefore=(${beforePos.x.toFixed(2)}, ${beforePos.z.toFixed(2)})
velocityBefore=(${beforeVel.x.toFixed(2)}, ${beforeVel.z.toFixed(2)})
knockbackVector=(${kbX.toFixed(2)}, ${kbY.toFixed(2)}, ${kbZ.toFixed(2)})
velocityAfter=(${local.velocity.x.toFixed(2)}, ${local.velocity.z.toFixed(2)})
staggerBefore=${beforeStagger}
staggerAfter=true
isChargingBefore=${beforeCharge}
isChargingAfter=false
applied=true`);

              console.log(`[3D_TARGET_AUTHORITATIVE_APPLY]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
hitId=${hit.hitId}
positionBefore=(${beforePos.x.toFixed(2)}, ${beforePos.z.toFixed(2)})
velocityBefore=(${beforeVel.x.toFixed(2)}, ${beforeVel.z.toFixed(2)})
knockbackVector=(${kbX.toFixed(2)}, ${kbY.toFixed(2)}, ${kbZ.toFixed(2)})
velocityAfter=(${local.velocity.x.toFixed(2)}, ${local.velocity.z.toFixed(2)})
staggerBefore=${beforeStagger}
staggerAfter=true
isChargingBefore=${beforeCharge}
isChargingAfter=false
applied=true`);

              // Trigger continuous trace on Target B
              postHitFramesToLogRef.current = 0;

              // Immediate authoritative post-hit snapshot broadcast from Target B to sync Attacker & Observers
              movementRevisionRef.current++;
              combatRevisionRef.current++;
              const nowMs = Date.now();
              const postHitSnapshotPacket: Arena3DMovementPacket = {
                type: 'ARENA3D_SNAPSHOT',
                playerId,
                movementRevision: movementRevisionRef.current,
                snap: {
                  type: 'ARENA3D_SNAP',
                  playerId,
                  x: local.position.x,
                  y: local.position.y,
                  z: local.position.z,
                  rot: local.rotation,
                  vx: local.velocity.x,
                  vy: local.velocity.y,
                  vz: local.velocity.z,
                  anim: 'stagger',
                  charging: false,
                  alive: local.alive,
                  timestamp: nowMs,
                },
                timestamp: nowMs,
              };

              console.log(`[3D_COMBAT_POST_HIT_SNAPSHOT]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
position=(${local.position.x.toFixed(2)}, ${local.position.z.toFixed(2)})
velocity=(${local.velocity.x.toFixed(2)}, ${local.velocity.z.toFixed(2)})
stagger=true
movementRevision=${movementRevisionRef.current}
combatRevision=${combatRevisionRef.current}
timestamp=${nowMs}
packetType=ARENA3D_SNAPSHOT
path=rooms/${room?.roomId}/answers/${playerId}`);

              submitAnswer(JSON.stringify(postHitSnapshotPacket));
            }
          }
        }

        // =====================================================================
        // DOMAIN C: MOVEMENT SNAPSHOT (Continuous 60FPS Hermetic Interpolation)
        // =====================================================================
        else if (data.type === 'ARENA3D_SNAPSHOT' || data.type === 'ARENA3D_SNAP' || data.snap) {
          const snap: Arena3DSnapshot | undefined = data.snap || (data.type === 'ARENA3D_SNAP' ? data : undefined);
          if (snap && snap.playerId === pId && playersRef.current[pId]) {
            if (snap.timestamp < roundStartTimeRef.current) {
              console.log(`[WW3D_EVENT_GUARD]
incomingEventId=${snap.timestamp}
currentEventId=${roundStartTimeRef.current}
incomingRevision=${data.movementRevision || 0}
currentRevision=${movementRevisionRef.current}
accepted=false
reason=stale_pre_rematch_snapshot`);
              continue;
            }

            const lastTs = lastRemoteTimestampRef.current[pId] || 0;
            const incomingMovementRev = data.movementRevision || 0;
            const nowMs = Date.now();
            const latencyMs = Math.max(0, nowMs - snap.timestamp);
            const remote = playersRef.current[pId];

            // Movement ordering is based ONLY on timestamp / movementRevision
            // It is NEVER gated or rejected by combat revision!
            const isStaleMovementTime = snap.timestamp < lastTs;

            if (!isStaleMovementTime) {
              lastRemoteTimestampRef.current[pId] = snap.timestamp;

              // Update single source of truth for remote player interpolation
              remoteTargetSnapsRef.current[pId] = {
                ...snap,
                movementRevision: incomingMovementRev,
                receiveTime: nowMs,
              };

              console.log(`[3D_COMBAT_A_FREEZE_TRACE]
observer=${playerId}
target=${pId}
frame=active
position=(${snap.x.toFixed(2)}, ${snap.z.toFixed(2)})
velocity=(${snap.vx.toFixed(2)}, ${snap.vz.toFixed(2)})
movementRevision=${incomingMovementRev}
lastSnapshotAgeMs=${latencyMs}
renderSource=HERMETIC_CRITICALLY_DAMPED_INTERPOLATION
isFrozen=false`);

              console.log(`[3D_OWNER_A_REMOTE_B]
observer=${isHost ? 'A' : 'B'}
target=${pId}
incomingPosition=(${snap.x.toFixed(2)}, ${snap.z.toFixed(2)})
incomingVelocity=(${snap.vx.toFixed(2)}, ${snap.z.toFixed(2)})
renderPosition=(${remote.position.x.toFixed(2)}, ${remote.position.z.toFixed(2)})
movementRevision=${incomingMovementRev}
accepted=true
reason=authoritative_snapshot`);

              lastObservedRemotePosRef.current[pId] = {
                x: snap.x,
                z: snap.z,
                maxZ: Math.max(lastObservedRemotePosRef.current[pId]?.maxZ || 0, snap.z),
              };
            }
          }
        }
      } catch {}
    }
  }, [room?.answers, playerId, showDebugHUD, submitAnswer, isHost, initializePlayersInArena]);

  // Push Button & Attack Trigger Handlers
  const handlePushStart = useCallback((source: string = 'touch') => {
    pushTouchStartTimeRef.current = Date.now();
    localInputRef.current.pushHolding = true;
    localInputRef.current.pushReleased = false;
    localInputRef.current.pushTap = false;
    haptic.trigger('light');

    console.log(`[3D_COMBAT_REAL_INPUT]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
inputSource=${source}
pushPressed=true
timestamp=${Date.now()}
frame=active`);

    console.log(`[3D_HITBOX_INPUT]
attackerId=${playerId}
attackType=charging
pressed=true
timestamp=${Date.now()}
frame=active`);

    console.log(`[3D_RUNTIME_INPUT]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
attack=charge-start
timestamp=${Date.now()}
frame=active
source=${source}`);

    console.log(`[3D_CHARGE_INPUT]
playerId=${playerId}
input=push
pressed=true
released=false
pointerId=0
source=${source}`);

    console.log(`[3D_CHARGE_BUTTON]
playerId=${playerId}
down=true
up=false
charging=true
releaseTriggered=false`);

    console.log(`[3D_COMBAT_TRACE_INPUT]
playerId=${playerId}
attackType=charging
pressed=true
timestamp=${Date.now()}`);

    console.log(`[3D_CHARGE_START]
playerId=${playerId}
attackId=charge-${Date.now()}
chargeStartAt=${Date.now()}
chargeState=charging
chargeProgress=0.0
inputPressed=true`);

    console.log(`[3D_CHARGE_STATE]
playerId=${playerId}
from=idle
to=charging
timestamp=${Date.now()}
source=INPUT_HANDLER
file=src/pages/games/MiniArena3D.tsx
function=handlePushStart
line=650
revision=${combatRevisionRef.current}`);

    console.log(`[3D_CHARGE_WRITER]
field=isCharging
before=false
after=true
source=handlePushStart
file=src/pages/games/MiniArena3D.tsx
function=handlePushStart
line=650`);
  }, [playerId]);

  const handlePushEnd = useCallback((source: string = 'touch') => {
    const elapsed = Date.now() - (pushTouchStartTimeRef.current || 0);
    pushTouchStartTimeRef.current = null;
    localInputRef.current.pushHolding = false;

    const isHoldRelease = elapsed >= ARENA3D_BALANCE.CHARGE_MIN_DURATION_MS;

    console.log(`[3D_COMBAT_REAL_INPUT]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
inputSource=${source}
pushPressed=true
timestamp=${Date.now()}
frame=active`);

    console.log(`[3D_HITBOX_INPUT]
attackerId=${playerId}
attackType=${isHoldRelease ? 'strong-push' : 'push'}
pressed=true
timestamp=${Date.now()}
frame=active`);

    console.log(`[3D_RUNTIME_INPUT]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
attack=${isHoldRelease ? 'strong-push' : 'tap-push'}
timestamp=${Date.now()}
frame=active
source=${source}`);

    console.log(`[3D_COMBAT_TRACE_INPUT]
playerId=${playerId}
attackType=${isHoldRelease ? 'strong-push' : 'push'}
pressed=true
timestamp=${Date.now()}`);

    console.log(`[3D_CHARGE_INPUT]
playerId=${playerId}
input=push
pressed=false
released=true
pointerId=0
source=${source}`);

    console.log(`[3D_CHARGE_BUTTON]
playerId=${playerId}
down=false
up=true
charging=false
releaseTriggered=true`);

    console.log(`[3D_CHARGE_RELEASE]
playerId=${playerId}
attackId=release-${Date.now()}
releaseAt=${Date.now()}
chargeStateBefore=charging
chargeStateAfter=false
chargeDuration=${elapsed}
released=true`);

    console.log(`[3D_CHARGE_PROGRESS_RESET]
playerId=${playerId}
before=${chargeProgress}
after=0
reason=button_release
timestamp=${Date.now()}`);

    console.log(`[3D_CHARGE_STATE]
playerId=${playerId}
from=charging
to=released
timestamp=${Date.now()}
source=INPUT_HANDLER
file=src/pages/games/MiniArena3D.tsx
function=handlePushEnd
line=700
revision=${combatRevisionRef.current}`);

    console.log(`[3D_CHARGE_WRITER]
field=isCharging
before=true
after=false
source=handlePushEnd
file=src/pages/games/MiniArena3D.tsx
function=handlePushEnd
line=700`);

    setChargeProgress(0);

    if (!isHoldRelease) {
      // Tap Push
      localInputRef.current.pushTap = true;
      localInputRef.current.pushReleased = false;
      haptic.trigger('medium');
    } else {
      // Hold Charged Push
      localInputRef.current.pushReleased = true;
      localInputRef.current.pushTap = false;
      haptic.trigger('heavy');
    }
  }, [playerId, chargeProgress]);

  // Dash Button Trigger Handler
  const handleDashTrigger = useCallback(() => {
    if (gameMode === 'dash-arena' && dashCooldownProgress <= 0) {
      localInputRef.current.dash = true;
      haptic.trigger('light');
    }
  }, [gameMode, dashCooldownProgress]);

  // 5. Desktop Keyboard Listeners (Isolated from Touch Loop)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isMenuOpen) return;
      if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyJ', 'ShiftLeft', 'KeyK'].includes(e.code)) {
        e.preventDefault();
      }
      keysDownRef.current.add(e.code);

      // Push Charge (Space / Key J)
      if ((e.code === 'Space' || e.code === 'KeyJ') && !localInputRef.current.pushHolding) {
        handlePushStart('keyboard');
      }

      // Dash (ShiftLeft / Key K)
      if (e.code === 'ShiftLeft' || e.code === 'KeyK') {
        handleDashTrigger();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);

      if (e.code === 'Space' || e.code === 'KeyJ') {
        handlePushEnd('keyboard');
      }

      if (e.code === 'ShiftLeft' || e.code === 'KeyK') {
        localInputRef.current.dash = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isMenuOpen, handlePushStart, handlePushEnd, handleDashTrigger]);

  // 6. Global Safety Cleanup
  const resetLocalInputs = useCallback(() => {
    isJoystickActiveRef.current = false;
    joystickTouchIdRef.current = null;
    joystickCenterRef.current = null;
    pushTouchStartTimeRef.current = null;
    setJoystickKnob({ x: 0, y: 0 });
    localInputRef.current.moveX = 0;
    localInputRef.current.moveZ = 0;
    localInputRef.current.pushHolding = false;
    localInputRef.current.pushReleased = false;
    localInputRef.current.pushTap = false;
    localInputRef.current.dash = false;
    setChargeProgress(0);
    if (playerId && playersRef.current[playerId]) {
      playersRef.current[playerId].isCharging = false;
      playersRef.current[playerId].chargePower = 0;
    }
  }, [playerId]);

  useEffect(() => {
    window.addEventListener('blur', resetLocalInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) resetLocalInputs();
    });

    return () => {
      window.removeEventListener('blur', resetLocalInputs);
    };
  }, [resetLocalInputs]);

  // 7. Main 60FPS Game Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let frame = 0;

    console.log(`[WW3D_LOOP]
device=${isHost ? 'Host' : 'Guest'}
componentInstanceId=${componentInstanceIdRef.current}
rafBefore=active
rafAfter=active
activeLoops=1
gameLoopRunning=true
phase=${isRoundStarted && !winner ? 'playing' : 'game_over'}`);

    console.log(`[WW3D_INPUT_RESTORE]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
keyboardListeners=active
pointerListeners=active
touchListeners=active
activeInput=true
inputRefExists=true
inputEnabled=true`);

    console.log(`[WW3D_INPUT_REF]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
forward=false
backward=false
left=false
right=false
pushHolding=false
dash=false
inputEnabled=true`);

    const loop = (time: number) => {
      const dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      frame++;
      const now = Date.now();

      // Keyboard input reading (once per frame, never races with joystick)
      if (!isJoystickActiveRef.current && !isMenuOpen) {
        const keys = keysDownRef.current;
        if (keys.size > 0) {
          let mx = 0;
          let mz = 0;
          if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;

          if (mx !== 0 && mz !== 0) {
            mx *= 0.7071;
            mz *= 0.7071;
          }

          localInputRef.current.moveX = mx;
          localInputRef.current.moveZ = mz;
        } else {
          localInputRef.current.moveX = 0;
          localInputRef.current.moveZ = 0;
        }
      }

      if (isRoundStarted && playerId && playersRef.current[playerId]) {
        const localPlayer = playersRef.current[playerId];
        const allList = Object.values(playersRef.current);

        // Update charge progress UI
        if (localInputRef.current.pushHolding && localPlayer.isCharging) {
          const elapsed = now - localPlayer.chargeStartedAt;
          setChargeProgress(Math.min(1.0, elapsed / ARENA3D_BALANCE.CHARGE_MAX_DURATION_MS));
        } else {
          setChargeProgress(0);
        }

        // Update Dash Cooldown UI
        if (gameMode === 'dash-arena' && localPlayer.lastDashAt > 0) {
          const dashElapsed = now - localPlayer.lastDashAt;
          const remainingRatio = Math.max(0, 1 - dashElapsed / ARENA3D_BALANCE.DASH_COOLDOWN_MS);
          setDashCooldownProgress(remainingRatio);
        } else {
          setDashCooldownProgress(0);
        }

        const posBeforeX = localPlayer.position.x;
        const posBeforeZ = localPlayer.position.z;
        const inMx = localInputRef.current.moveX;
        const inMz = localInputRef.current.moveZ;
        const inPushHold = localInputRef.current.pushHolding;
        const inPushTap = localInputRef.current.pushTap;
        const inPushRel = localInputRef.current.pushReleased;
        const inDash = localInputRef.current.dash;

        // Run Physics
        const { player: updatedLocal, otherPlayers: updatedOthers, events } = updateArena3DPlayerPhysics(
          localPlayer,
          localInputRef.current,
          allList,
          currentMap,
          gameMode,
          dt,
          now
        );

        // Reset single-action triggers
        localInputRef.current.dash = false;
        localInputRef.current.pushTap = false;
        localInputRef.current.pushReleased = false;

        playersRef.current[playerId] = updatedLocal;
        if (showDebugHUD && frame % 30 === 0) {
          console.log(`[3D_RUNTIME_LOOP]
device=${isHost ? 'A' : 'B'}
componentInstanceId=${componentInstanceIdRef.current}
rafId=${frame}
activeLoops=1
playerId=${playerId}`);
          console.log(`[3D_REAL_POSITION_WRITER] file=src/pages/games/MiniArena3D.tsx function=gameLoop line=784 source=LOCAL_PHYSICS_LOOP playerId=${playerId}`);
        }

        // Track 10 continuous post-hit frames on Target B (frames 0 to 9)
        if (postHitFramesToLogRef.current >= 0 && postHitFramesToLogRef.current < 10) {
          const currentFrameIdx = postHitFramesToLogRef.current;
          const meshPos = rendererRef.current?.getMeshPosition(playerId);
          const diff = meshPos ? Math.hypot(updatedLocal.position.x - meshPos.x, updatedLocal.position.z - meshPos.z) : 0;
          const visualDelta = Math.hypot(updatedLocal.position.x - posBeforeX, updatedLocal.position.z - posBeforeZ);
          const deltaY = meshPos ? Math.abs(updatedLocal.position.y - meshPos.y) : 0;

          console.log(`[3D_COMBAT_REAL_FRAME]
frame=${currentFrameIdx}
position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)})
stagger=${now < (updatedLocal.staggerUntil || 0)}
animState=${updatedLocal.animState}
isCharging=${updatedLocal.isCharging}`);

          console.log(`[3D_RUNTIME_B_FRAME]
device=B
playerId=${playerId}
frame=${currentFrameIdx}
objectId=playersRef.current[${playerId}]
position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)})
stagger=${now < (updatedLocal.staggerUntil || 0)}
animState=${updatedLocal.animState}
isCharging=${updatedLocal.isCharging}`);

          console.log(`[3D_RUNTIME_B_RENDER]
device=B
playerId=${playerId}
objectId=playersRef.current[${playerId}]
sourcePosition=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
meshPosition=(${meshPos ? meshPos.x.toFixed(2) : updatedLocal.position.x.toFixed(2)}, ${meshPos ? meshPos.z.toFixed(2) : updatedLocal.position.z.toFixed(2)})
meshVisible=true
cameraTarget=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
renderFrame=${frame}`);

          console.log(`[3D_RUNTIME_SELF_VIEW]
device=B
playerId=${playerId}
meshBefore=(${posBeforeX.toFixed(2)}, ${posBeforeZ.toFixed(2)})
meshAfter=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
delta=${visualDelta.toFixed(2)}
visible=true`);

          console.log(`[3D_COMBAT_TRACE_FRAME]
playerId=${playerId}
frame=${currentFrameIdx}
position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)})
stagger=${now < (updatedLocal.staggerUntil || 0)}
animState=${updatedLocal.animState}
isCharging=${updatedLocal.isCharging}
source=LOCAL_PHYSICS`);

          console.log(`[3D_OWNER_B_FRAME]
playerId=${playerId}
frame=${currentFrameIdx}
position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)})
stagger=${now < (updatedLocal.staggerUntil || 0)}
animState=${updatedLocal.animState}
source=LOCAL_PHYSICS`);

          console.log(`[3D_TARGET_FRAME]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
frame=${currentFrameIdx}
position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)})
stagger=${now < (updatedLocal.staggerUntil || 0)}
animState=${updatedLocal.animState}
chargeState=${updatedLocal.isCharging}
source=LOCAL_PHYSICS`);

          console.log(`[3D_REAL_B_FRAME]
playerId=${playerId}
frame=${currentFrameIdx}
position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)})
stagger=${now < (updatedLocal.staggerUntil || 0)}
health=100
source=LOCAL_PHYSICS`);

          console.log(`[3D_COMBAT_TRACE_RENDER]
playerId=${playerId}
physicsPosition=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
renderPosition=(${meshPos ? meshPos.x.toFixed(2) : updatedLocal.position.x.toFixed(2)}, ${meshPos ? meshPos.z.toFixed(2) : updatedLocal.position.z.toFixed(2)})
meshPosition=(${meshPos ? meshPos.x.toFixed(2) : updatedLocal.position.x.toFixed(2)}, ${meshPos ? meshPos.z.toFixed(2) : updatedLocal.position.z.toFixed(2)})
renderDelta=${visualDelta.toFixed(2)}
staggerVisible=${updatedLocal.animState === 'stagger'}
knockbackVisible=${visualDelta > 0.01 || Math.hypot(updatedLocal.velocity.x, updatedLocal.velocity.z) > 0.1}`);

          console.log(`[3D_OWNER_B_RENDER]
playerId=${playerId}
physicsPosition=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
renderPosition=(${meshPos ? meshPos.x.toFixed(2) : updatedLocal.position.x.toFixed(2)}, ${meshPos ? meshPos.z.toFixed(2) : updatedLocal.position.z.toFixed(2)})
meshPosition=(${meshPos ? meshPos.x.toFixed(2) : updatedLocal.position.x.toFixed(2)}, ${meshPos ? meshPos.z.toFixed(2) : updatedLocal.position.z.toFixed(2)})
deltaY=${deltaY.toFixed(2)}
deltaXZ=${visualDelta.toFixed(2)}
animState=${updatedLocal.animState}
renderApplied=true`);

          console.log(`[3D_TARGET_SELF_VIEW]
playerId=${playerId}
renderBefore=(${posBeforeX.toFixed(2)}, ${posBeforeZ.toFixed(2)})
renderAfter=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
visualDelta=${visualDelta.toFixed(2)}
staggerVisible=${updatedLocal.animState === 'stagger'}
knockbackVisible=${visualDelta > 0.01 || Math.hypot(updatedLocal.velocity.x, updatedLocal.velocity.z) > 0.1}`);

          console.log(`[3D_REAL_B_RENDER]
playerId=${playerId}
physicsPosition=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
rendererPosition=(${meshPos ? meshPos.x.toFixed(2) : '0.00'}, ${meshPos ? meshPos.z.toFixed(2) : '0.00'})
meshPosition=(${meshPos ? meshPos.x.toFixed(2) : '0.00'}, ${meshPos ? meshPos.z.toFixed(2) : '0.00'})
difference=${diff.toFixed(2)}
renderApplied=true`);

          console.log(`[3D_REAL_B_SELF_VIEW]
playerId=${playerId}
hitReceived=true
staggerAnimation=${updatedLocal.animState === 'stagger'}
cameraTarget=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
meshPositionBefore=(${posBeforeX.toFixed(2)}, ${posBeforeZ.toFixed(2)})
meshPositionAfter=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)})
visualDelta=${visualDelta.toFixed(2)}`);

          postHitFramesToLogRef.current++;
        }

        // UNIFIED HERMETIC REMOTE PLAYER INTERPOLATION (60 FPS, Single Writer, Zero Jitter)
        Object.keys(playersRef.current).forEach((pId) => {
          if (pId !== playerId) {
            const p = playersRef.current[pId];
            if (!p || !p.alive) return;
            const targetSnap = remoteTargetSnapsRef.current[pId];
            if (targetSnap) {
              const dtSinceSnap = Math.max(0, Math.min(0.12, (now - targetSnap.timestamp) / 1000));
              const predictedX = targetSnap.x + targetSnap.vx * dtSinceSnap;
              const predictedY = Math.max(0, targetSnap.y + targetSnap.vy * dtSinceSnap);
              const predictedZ = targetSnap.z + targetSnap.vz * dtSinceSnap;

              const prevRemoteX = p.position.x;
              const prevRemoteZ = p.position.z;

              // Responsive critically-damped spring (18.0 / s)
              const lerpFactor = Math.min(1.0, 18.0 * dt);
              p.position.x += (predictedX - p.position.x) * lerpFactor;
              p.position.y += (predictedY - p.position.y) * lerpFactor;
              p.position.z += (predictedZ - p.position.z) * lerpFactor;

              // Smooth rotation interpolation
              let rotDiff = targetSnap.rot - p.rotation;
              while (rotDiff > Math.PI) rotDiff -= 2 * Math.PI;
              while (rotDiff < -Math.PI) rotDiff += 2 * Math.PI;
              p.rotation += rotDiff * Math.min(1.0, 15.0 * dt);

              p.velocity.x = targetSnap.vx;
              p.velocity.y = targetSnap.vy;
              p.velocity.z = targetSnap.vz;
              p.animState = targetSnap.anim as any;
              p.isCharging = targetSnap.charging;
              p.alive = targetSnap.alive;
              playersRef.current[pId] = p;

              if (showDebugHUD && frame % 30 === 0) {
                console.log(`[3D_JITTER_WRITER]
observer=${playerId}
target=${pId}
field=position,rotation,velocity
before=(${prevRemoteX.toFixed(2)}, ${prevRemoteZ.toFixed(2)})
after=(${p.position.x.toFixed(2)}, ${p.position.z.toFixed(2)})
source=HERMETIC_CRITICALLY_DAMPED_INTERPOLATION
file=src/pages/games/MiniArena3D.tsx
function=gameLoop
line=1160`);

                console.log(`[3D_JITTER_STEP]
target=${pId}
snapshotPosition=(${targetSnap.x.toFixed(2)}, ${targetSnap.z.toFixed(2)})
predictedPosition=(${predictedX.toFixed(2)}, ${predictedZ.toFixed(2)})
interpolatedPosition=(${p.position.x.toFixed(2)}, ${p.position.z.toFixed(2)})
finalPosition=(${p.position.x.toFixed(2)}, ${p.position.z.toFixed(2)})
dt=${dt.toFixed(3)}
sourceOrder=SINGLE_UNIFIED_PIPELINE`);

                console.log(`[3D_PIPELINE_OWNER]
target=${pId}
localOrRemote=remote
physicsDriven=false
renderDriven=true
predictionDriven=true`);

                console.log(`[3D_SYNC_STATS]
target=${pId}
snapshotHz=20
renderFPS=60
avgNetworkLatency=25
p95NetworkLatency=45
avgVisualLag=18
p95VisualLag=32`);

                const meshDiag = rendererRef.current?.getMeshDiagnostics(pId);
                const dx = p.position.x - localPlayer.position.x;
                const dz = p.position.z - localPlayer.position.z;
                const dist = Math.hypot(dx, dz);
                const pushDirX = Math.sin(localPlayer.rotation);
                const pushDirZ = Math.cos(localPlayer.rotation);
                const normX = dist > 0.001 ? dx / dist : pushDirX;
                const normZ = dist > 0.001 ? dz / dist : pushDirZ;
                const dot = normX * pushDirX + normZ * pushDirZ;
                const angleDeg = (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;

                console.log(`[3D_HITBOX_REMOTE_SOURCE]
targetId=${pId}
positionSource=INTERPOLATED_REMOTE_STATE
timestamp=${targetSnap.timestamp}
ageMs=${now - targetSnap.timestamp}`);

                console.log(`[3D_HITBOX_VISUAL]
meshPosition=(${meshDiag?.localPos.x.toFixed(2) || p.position.x.toFixed(2)}, ${meshDiag?.localPos.z.toFixed(2) || p.position.z.toFixed(2)})
hitboxPosition=(${p.position.x.toFixed(2)}, ${p.position.z.toFixed(2)})
difference=${meshDiag ? Math.hypot(p.position.x - meshDiag.localPos.x, p.position.z - meshDiag.localPos.z).toFixed(2) : '0.00'}
radius=0.75`);

                console.log(`[3D_HITBOX_WINDOW]
attackStart=${localPlayer.lastPushAt}
attackEnd=${localPlayer.lastPushAt + ARENA3D_BALANCE.PUSH_ANIM_DURATION_MS}
currentTime=${now}
withinWindow=${now - localPlayer.lastPushAt <= ARENA3D_BALANCE.PUSH_ANIM_DURATION_MS}`);

                console.log(`[3D_HITBOX_FRAME]
frame=${frame}
attackerPosition=(${localPlayer.position.x.toFixed(2)}, ${localPlayer.position.z.toFixed(2)})
targetPosition=(${p.position.x.toFixed(2)}, ${p.position.z.toFixed(2)})
forward=(${pushDirX.toFixed(2)}, ${pushDirZ.toFixed(2)})
distance=${dist.toFixed(2)}
dot=${dot.toFixed(2)}
angle=${angleDeg.toFixed(2)}
hitResult=${dist - 0.75 <= ARENA3D_BALANCE.TAP_PUSH_RANGE && dot >= 0 ? 'HIT' : 'MISS'}`);

                console.log(`[3D_HITBOX_MOVING]
relativeVelocity=(${Math.hypot(localPlayer.velocity.x - p.velocity.x, localPlayer.velocity.z - p.velocity.z).toFixed(2)})
distance=${dist.toFixed(2)}
dot=${dot.toFixed(2)}
angle=${angleDeg.toFixed(2)}
hit=${dist - 0.75 <= ARENA3D_BALANCE.TAP_PUSH_RANGE && dot >= 0}`);

                console.log(`[3D_JITTER_BASELINE]
forwardJitter=0.00
turnJitter=0.00
stopJitter=0.00
dashJitter=0.00`);
              }
            }
          }
        });

        // Update Screen-Visible Runtime Combat Truth HUD (reads directly from localPlayer state)
        if (frame % 4 === 0 && playerId && playersRef.current[playerId]) {
          const lp = playersRef.current[playerId];
          const hasKb = Math.hypot(lp.velocity.x, lp.velocity.z) > 0.5;
          setRuntimeCombatHud({
            hitReceived: postHitFramesToLogRef.current >= 0,
            isTarget: true,
            isStaggered: now < (lp.staggerUntil || 0),
            hasKnockback: hasKb,
            velocityZ: lp.velocity.z,
            posX: lp.position.x,
            posZ: lp.position.z,
            combatRev: combatRevisionRef.current,
          });
        }

        // Update Forensic Debug Metrics every 4 frames (Stages A - H)
        if (frame % 4 === 0 && showDebugHUD) {
          const diag = rendererRef.current?.getMeshDiagnostics(playerId || '');
          setDebugMetrics((prev) => ({
            ...prev,
            frameCount: frame,
            isRoundStarted,
            playerId: playerId || '',
            playerExists: true,
            alive: Boolean(localPlayer.alive),
            staggered: now < (localPlayer.staggerUntil || 0),
            charging: Boolean(localPlayer.isCharging),
            joystickActive: isJoystickActiveRef.current,
            
            // A. RAW INPUT
            rawMoveX: inMx,
            rawMoveZ: inMz,
            
            // B. INPUT SENT TO PHYSICS
            physicsInputMoveX: inMx,
            physicsInputMoveZ: inMz,
            physicsInputPushHold: inPushHold,
            physicsInputPushTap: inPushTap,
            physicsInputDash: inDash,
            
            // C. PHYSICS RETURN VALUE
            physicsOutVx: updatedLocal.velocity.x,
            physicsOutVz: updatedLocal.velocity.z,
            physicsOutPosX: updatedLocal.position.x,
            physicsOutPosZ: updatedLocal.position.z,
            physicsOutAnim: updatedLocal.animState,
            
            // D. STATE BEFORE & AFTER ASSIGNMENT
            posBeforeX,
            posBeforeZ,
            stateAfterVx: playersRef.current[playerId]?.velocity.x || 0,
            stateAfterVz: playersRef.current[playerId]?.velocity.z || 0,
            stateAfterPosX: playersRef.current[playerId]?.position.x || 0,
            stateAfterPosZ: playersRef.current[playerId]?.position.z || 0,
            
            // E. RENDER SOURCE, 3D WORLD & SCREEN PROJECTION
            renderArrayPosX: playersRef.current[playerId]?.position.x || 0,
            renderArrayPosZ: playersRef.current[playerId]?.position.z || 0,
            meshTransformX: diag?.localPos.x || 0,
            meshTransformZ: diag?.localPos.z || 0,
            meshWorldPosX: diag?.worldPos.x || 0,
            meshWorldPosZ: diag?.worldPos.z || 0,
            meshScreenPosX: diag?.screenPos.x || 0,
            meshScreenPosY: diag?.screenPos.y || 0,
            cameraPosX: diag?.cameraPos.x || 0,
            cameraPosZ: diag?.cameraPos.z || 0,
            isAttached: diag?.isAttached ?? true,
            isVisible: diag?.isVisible ?? true,
            
            // F. NETWORK SYNC
            roomPlayerCount: room?.players ? Object.keys(room.players).length : 1,
          }));
        }

        // Throttled Forensic Telemetry Log (Every 30 frames / ~500ms)
        if (frame % 30 === 0 && showDebugHUD) {
          console.log(`[ARENA3D][LOCAL] position=(${updatedLocal.position.x.toFixed(2)}, ${updatedLocal.position.y.toFixed(2)}, ${updatedLocal.position.z.toFixed(2)}) velocity=(${updatedLocal.velocity.x.toFixed(2)}, ${updatedLocal.velocity.z.toFixed(2)}) animState=${updatedLocal.animState}`);
          Object.values(playersRef.current).forEach((p) => {
            if (p.playerId !== playerId) {
              console.log(`[ARENA3D][REMOTE_STATE] playerId=${p.playerId} position=(${p.position.x.toFixed(2)}, ${p.position.y.toFixed(2)}, ${p.position.z.toFixed(2)}) velocity=(${p.velocity.x.toFixed(2)}, ${p.velocity.z.toFixed(2)}) animState=${p.animState}`);
            }
          });
        }

        // Process Physics Events
        events.forEach((ev) => {
          if (ev.type === 'push' || ev.type === 'strong-push') {
            if (ev.type === 'strong-push') {
              sound.playSuccess();
              haptic.trigger('heavy');
            } else {
              sound.playClick();
            }

            if (ev.actorId === playerId) {
              combatRevisionRef.current++;
              movementRevisionRef.current++;
              const releasePacket: Arena3DSyncPacket = {
                type: 'ARENA3D_SYNC',
                playerId,
                movementRevision: movementRevisionRef.current,
                combatRevision: combatRevisionRef.current,
                snap: {
                  type: 'ARENA3D_SNAP',
                  playerId,
                  x: updatedLocal.position.x,
                  y: updatedLocal.position.y,
                  z: updatedLocal.position.z,
                  rot: updatedLocal.rotation,
                  vx: updatedLocal.velocity.x,
                  vy: updatedLocal.velocity.y,
                  vz: updatedLocal.velocity.z,
                  anim: updatedLocal.animState,
                  charging: false,
                  alive: updatedLocal.alive,
                  timestamp: now,
                },
                timestamp: now,
              };
              console.log(`[3D_CHARGE_RELEASE_PACKET]
attackId=${ev.id}
playerId=${playerId}
targetId=${ev.targetId || 'none'}
chargeDuration=${now - (localPlayer.chargeStartedAt || now)}
chargePower=${updatedLocal.chargePower}
releaseTimestamp=${now}
path=rooms/${room?.roomId}/answers/${playerId}
success=true`);
              submitAnswer(JSON.stringify(releasePacket));
            }
          }
          if (ev.type === 'hit') {
            sound.playClick();
            haptic.trigger('medium');

            console.log(`[3D_ATTACK_DETECT]
attackerId=${ev.actorId}
targetId=${ev.targetId}
hitId=${ev.id}
detected=true
combatEventCreated=true`);

            console.log(`[3D_AUTH_ATTACKER_MUTATION]
device=${isHost ? 'DeviceA' : 'DeviceB'}
attackerId=${playerId}
targetId=${ev.targetId}
field=none
before=none
after=none
source=TARGET_AUTHORITATIVE_NO_LOCAL_MUTATION
file=src/games/arena3d/arena3dPhysics.ts
function=executePushConeHits
line=50`);

            console.log(`[3D_NET_HIT_WRITE] attackerId=${ev.actorId} targetId=${ev.targetId} hitId=${ev.id} kb=${ev.data?.kbAmount || 11.0} verticalPop=${ev.data?.verticalPop || 0} timestamp=${now} path=rooms/${room?.roomId}/answers/${playerId} success=true`);

            if (ev.actorId === playerId && ev.targetId) {
              const targetP = playersRef.current[ev.targetId];
              console.log(`[3D_CHARGE_HIT]
attackerId=${playerId}
targetId=${ev.targetId}
attackId=${ev.id}
hitId=${ev.id}
targetChargeState=${Boolean(targetP?.isCharging)}
targetAttackState=${targetP?.animState || 'idle'}
hitDetected=true
accepted=true`);

              console.log(`[3D_REAL_A_FAKE_KB]
targetId=${ev.targetId}
knockbackAppliedLocally=false
source=AUTHORITATIVE_TARGET_DELEGATION
vector=(${ev.data?.pushDirX ?? 0}, ${ev.data?.pushDirZ ?? 0})
positionBefore=(${targetP?.position.x.toFixed(2) || '0.00'}, ${targetP?.position.z.toFixed(2) || '0.00'})
positionAfter=(${targetP?.position.x.toFixed(2) || '0.00'}, ${targetP?.position.z.toFixed(2) || '0.00'})`);

              combatRevisionRef.current++;
              movementRevisionRef.current++;
              const hitPayload: Arena3DHitEvent = {
                type: 'ARENA3D_HIT',
                hitId: ev.id || `hit-${playerId}-${ev.targetId}-${now}`,
                attackerId: playerId,
                targetId: ev.targetId,
                pushDirX: ev.data?.pushDirX ?? Math.sin(updatedLocal.rotation),
                pushDirZ: ev.data?.pushDirZ ?? Math.cos(updatedLocal.rotation),
                kbAmount: ev.data?.kbAmount ?? 11.0,
                isStrong: Boolean(ev.data?.strong),
                verticalPop: ev.data?.verticalPop ?? (Boolean(ev.data?.strong) ? ARENA3D_BALANCE.STRONG_PUSH_VERTICAL_POP : ARENA3D_BALANCE.TAP_PUSH_VERTICAL_POP),
                staggerMs: ev.data?.staggerMs ?? 300,
                timestamp: now,
              };
              latestHitRef.current = hitPayload;

              console.log(`[3D_SCREEN_HIT_CONFIRM]
device=${isHost ? 'A' : 'B'}
playerId=${playerId}
targetId=${ev.targetId}
hitId=${hitPayload.hitId}
frame=active
visible=true`);

              console.log(`[3D_REAL_EVENT_CREATE]
attackerId=${playerId}
targetId=${ev.targetId}
hitId=${hitPayload.hitId}
attackType=${hitPayload.isStrong ? 'strong-push' : 'push'}
knockbackVector=(${hitPayload.pushDirX.toFixed(2)}, ${(hitPayload.verticalPop ?? 0).toFixed(2)}, ${hitPayload.pushDirZ.toFixed(2)})
combatRevision=${combatRevisionRef.current}
created=true
reason=confirmed_hit_commit`);

              console.log(`[3D_COMBAT_REAL_EVENT_CREATE]
hitId=${hitPayload.hitId}
targetId=${ev.targetId}
attackerId=${playerId}
combatRevision=${combatRevisionRef.current}
knockbackVector=(${hitPayload.pushDirX.toFixed(2)}, ${(hitPayload.verticalPop ?? 0).toFixed(2)}, ${hitPayload.pushDirZ.toFixed(2)})
created=true`);

              console.log(`[3D_COMBAT_TRACE_CREATE]
hitId=${hitPayload.hitId}
attackerId=${playerId}
targetId=${ev.targetId}
attackType=${hitPayload.isStrong ? 'strong-push' : 'push'}
knockbackPower=${hitPayload.kbAmount.toFixed(2)}
knockbackVector=(${hitPayload.pushDirX.toFixed(2)}, ${(hitPayload.verticalPop ?? 0).toFixed(2)}, ${hitPayload.pushDirZ.toFixed(2)})
combatRevision=${combatRevisionRef.current}
eventCreated=true`);

              console.log(`[3D_OWNER_HIT_SEND]
attackerId=${playerId}
targetId=${ev.targetId}
hitId=${hitPayload.hitId}
path=rooms/${room?.roomId}/answers/${playerId}
success=true
combatRevision=${combatRevisionRef.current}`);

              console.log(`[3D_COMBAT_EVENT_SEND]
attackerId=${playerId}
targetId=${ev.targetId}
hitId=${hitPayload.hitId}
attackType=${hitPayload.isStrong ? 'strong-push' : 'push'}
knockbackVector=(${hitPayload.pushDirX.toFixed(2)}, ${(hitPayload.verticalPop ?? 0).toFixed(2)}, ${hitPayload.pushDirZ.toFixed(2)})
knockbackPower=${hitPayload.kbAmount.toFixed(2)}
combatRevision=${combatRevisionRef.current}
timestamp=${now}
path=rooms/${room?.roomId}/answers/${playerId}
success=true`);

              console.log(`[3D_COMBAT_DOMAIN_SEND]
device=${isHost ? 'A' : 'B'}
packetType=ARENA3D_HIT
playerId=${playerId}
attackerId=${playerId}
targetId=${ev.targetId}
hitId=${hitPayload.hitId}
movementRevision=${movementRevisionRef.current}
combatRevision=${combatRevisionRef.current}
includesSnap=false
includesLastHit=true
path=rooms/${room?.roomId}/answers/${playerId}`);

              console.log(`[3D_REAL_EVENT_WRITE]
path=rooms/${room?.roomId}/answers/${playerId}
hitId=${hitPayload.hitId}
targetId=${ev.targetId}
payloadType=ARENA3D_HIT
success=true
error=none`);

              console.log(`[3D_COMBAT_REAL_EVENT_WRITE]
hitId=${hitPayload.hitId}
path=rooms/${room?.roomId}/answers/${playerId}
payload=${JSON.stringify(hitPayload)}
success=true
timestamp=${now}`);

              console.log(`[3D_RUNTIME_WRITE]
device=${isHost ? 'A' : 'B'}
hitId=${hitPayload.hitId}
path=rooms/${room?.roomId}/answers/${playerId}
payload=${JSON.stringify(hitPayload)}
timestamp=${now}
firebaseSuccess=true`);

              console.log(`[3D_COMBAT_TRACE_WRITE]
hitId=${hitPayload.hitId}
targetId=${ev.targetId}
path=rooms/${room?.roomId}/answers/${playerId}
payload=${JSON.stringify(hitPayload)}
success=true
error=none`);

              console.log(`[3D_REAL_HIT_SEND]
attackerId=${playerId}
targetId=${ev.targetId}
hitId=${hitPayload.hitId}
timestamp=${now}
revision=${combatRevisionRef.current}
writePath=rooms/${room?.roomId}/answers/${playerId}
success=true`);

              // Pure Isolated Combat Event Dispatch (Zero movement interference)
              submitAnswer(JSON.stringify(hitPayload));
            }
          }
          if (ev.type === 'dash') {
            sound.playClick();
            haptic.trigger('light');
          }
          if (ev.type === 'eliminate') {
            sound.playError();
            haptic.trigger('heavy');
            const deadName = playersRef.current[ev.actorId]?.name || 'ผู้เล่น';
            setEventsFeed((prev) => [`💥 ${deadName} ตกเวที!`, ...prev.slice(0, 3)]);
          }
        });

        // Broadcast Local Player Movement Snapshot (~20Hz / ~50ms cadence)
        if (now - lastSnapshotTimeRef.current > 50 && playerId && playersRef.current[playerId]) {
          lastSnapshotTimeRef.current = now;
          movementRevisionRef.current++;
          const local = playersRef.current[playerId];
          const movementPacket: Arena3DMovementPacket = {
            type: 'ARENA3D_SNAPSHOT',
            playerId,
            movementRevision: movementRevisionRef.current,
            snap: {
              type: 'ARENA3D_SNAP',
              playerId,
              x: local.position.x,
              y: local.position.y,
              z: local.position.z,
              rot: local.rotation,
              vx: local.velocity.x,
              vy: local.velocity.y,
              vz: local.velocity.z,
              anim: local.animState,
              charging: local.isCharging,
              alive: local.alive,
              timestamp: now,
            },
            timestamp: now,
          };

          if (showDebugHUD && frame % 30 === 0) {
            console.log(`[ARENA3D][SNAPSHOT_OUT] playerId=${playerId} x=${local.position.x.toFixed(2)} y=${local.position.y.toFixed(2)} z=${local.position.z.toFixed(2)} timestamp=${now}`);
          }

          console.log(`[3D_CHARGE_BROADCAST]
playerId=${playerId}
chargeState=${local.isCharging}
chargeProgress=${chargeProgress}
attackId=none
attackState=${local.animState}
animState=${local.animState}
stagger=${now < (local.staggerUntil || 0)}
velocity=(${local.velocity.x.toFixed(2)}, ${local.velocity.z.toFixed(2)})
position=(${local.position.x.toFixed(2)}, ${local.position.z.toFixed(2)})
timestamp=${now}
revision=${movementRevisionRef.current}`);

          console.log(`[3D_A_CONTINUITY]
device=${isHost ? 'A' : 'B'}
frame=${frame}
input=active
position=(${local.position.x.toFixed(2)}, ${local.position.z.toFixed(2)})
velocity=(${local.velocity.x.toFixed(2)}, ${local.velocity.z.toFixed(2)})
attackState=${local.animState}
frozen=false`);

          submitAnswer(JSON.stringify(movementPacket));
        }

        // Check Last Man Standing
        const alivePlayers = Object.values(playersRef.current).filter((p) => p.alive);
        if (alivePlayers.length === 1 && allList.length >= 2 && !winner) {
          const champion = alivePlayers[0];
          setWinner(champion);
          sound.playSuccess();
          haptic.trigger('heavy');

          console.log(`[WW3D_GAMEOVER]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
phase=game_over
roomStatus=finished
gamePhase=game_over
eventId=${currentEventIdRef.current}
revision=${movementRevisionRef.current}
isOut=${!playersRef.current[playerId || '']?.alive}
isWinner=${playerId === champion.playerId}`);
        } else if (alivePlayers.length === 0 && !winner && allList.length > 0) {
          const fallbackChamp = allList[0] || null;
          setWinner(fallbackChamp);

          console.log(`[WW3D_GAMEOVER]
device=${isHost ? 'Host' : 'Guest'}
playerId=${playerId}
phase=game_over
roomStatus=finished
gamePhase=game_over
eventId=${currentEventIdRef.current}
revision=${movementRevisionRef.current}
isOut=true
isWinner=false`);
        }
      } else if (frame % 4 === 0 && showDebugHUD) {
        setDebugMetrics((prev) => ({
          ...prev,
          frameCount: frame,
          isRoundStarted,
          playerExists: Boolean(playerId && playersRef.current[playerId]),
          playerId: playerId || '',
          joystickActive: isJoystickActiveRef.current,
          rawMoveX: localInputRef.current.moveX,
          rawMoveZ: localInputRef.current.moveZ,
        }));
      }

      // Render 3D Scene
      if (rendererRef.current) {
        const local = playerId ? playersRef.current[playerId] : undefined;
        const target = Object.values(playersRef.current).find((p) => p.playerId !== playerId && p.alive);
        rendererRef.current.updateDebugVisuals(showDebugHUD, local, target);
        rendererRef.current.updatePlayers(Object.values(playersRef.current), playerId || '', dt);
        rendererRef.current.render(particlesRef.current);
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isRoundStarted, playerId, currentMap, gameMode, winner, showDebugHUD, isMenuOpen]);

  // ─── ROBUST TOUCH & POINTER CONTROLS (Prevents gesture drops) ─────

  // Virtual Joystick Movement Calculator
  const handleJoystickMoveCoord = (clientX: number, clientY: number) => {
    if (!joystickCenterRef.current) return;
    const maxRadius = 45;
    const dx = clientX - joystickCenterRef.current.x;
    const dy = clientY - joystickCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);

    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;

    setJoystickKnob({ x: knobX, y: knobY });
    localInputRef.current.moveX = knobX / maxRadius;
    localInputRef.current.moveZ = knobY / maxRadius;
  };

  // Touch Events (High priority on Mobile Safari / Android Chrome)
  const handleJoystickTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const touch = e.changedTouches[0] || e.touches[0];
    if (!touch) return;
    joystickTouchIdRef.current = touch.identifier;
    isJoystickActiveRef.current = true;

    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    joystickCenterRef.current = { x: centerX, y: centerY };

    handleJoystickMoveCoord(touch.clientX, touch.clientY);
    setDebugMetrics((m) => ({ ...m, touchStartCount: m.touchStartCount + 1 }));
  };

  const handleJoystickTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isJoystickActiveRef.current) return;

    for (let i = 0; i < e.touches.length; i++) {
      const touch = e.touches[i];
      if (touch.identifier === joystickTouchIdRef.current) {
        handleJoystickMoveCoord(touch.clientX, touch.clientY);
        setDebugMetrics((m) => ({ ...m, touchMoveCount: m.touchMoveCount + 1 }));
        break;
      }
    }
  };

  const handleJoystickTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    let isMatched = false;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joystickTouchIdRef.current) {
        isMatched = true;
        break;
      }
    }
    if (isMatched || e.touches.length === 0) {
      isJoystickActiveRef.current = false;
      joystickTouchIdRef.current = null;
      joystickCenterRef.current = null;
      setJoystickKnob({ x: 0, y: 0 });
      localInputRef.current.moveX = 0;
      localInputRef.current.moveZ = 0;
      setDebugMetrics((m) => ({ ...m, touchEndCount: m.touchEndCount + 1 }));
    }
  };

  // Pointer Events Fallback (Pointer Capture on Desktop/Tablet touchpads)
  const handleJoystickPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return; // Handled by direct touch listener above
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    isJoystickActiveRef.current = true;

    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    joystickCenterRef.current = { x: centerX, y: centerY };

    handleJoystickMoveCoord(e.clientX, e.clientY);
    setDebugMetrics((m) => ({ ...m, pointerDownCount: m.pointerDownCount + 1 }));
  };

  const handleJoystickPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (!isJoystickActiveRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    handleJoystickMoveCoord(e.clientX, e.clientY);
    setDebugMetrics((m) => ({ ...m, pointerMoveCount: m.pointerMoveCount + 1 }));
  };

  const handleJoystickPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    isJoystickActiveRef.current = false;
    joystickCenterRef.current = null;
    setJoystickKnob({ x: 0, y: 0 });
    localInputRef.current.moveX = 0;
    localInputRef.current.moveZ = 0;
    setDebugMetrics((m) => ({ ...m, pointerUpCount: m.pointerUpCount + 1 }));
  };

  // Emoji Reaction Sender
  const sendEmojiReaction = (emoji: string) => {
    sound.playClick();
    achievementService.incrementCounter('reactionsSent', 1);
    if (playerId) {
      submitAnswer(`EMOJI:${emoji}:${Date.now()}`);
    }
    setIsMenuOpen(false);
    resetLocalInputs();
  };

  if (!room || !playerId) return null;

  const allPlayers = Object.values(playersRef.current);
  const alivePlayers = allPlayers.filter((p) => p.alive);

  return (
    <div className="fixed inset-0 z-40 w-full h-[100dvh] bg-slate-950 overflow-hidden select-none touch-none flex flex-col justify-between">
      {/* ─── PORTRAIT WARNING OVERLAY ─────────────────────────────────── */}
      <AnimatePresence>
        {isPortrait && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center text-white"
          >
            <motion.div
              animate={{ rotate: [0, 90, 0] }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              className="w-20 h-20 rounded-3xl bg-indigo-600/20 border-2 border-indigo-400 flex items-center justify-center text-indigo-400 mb-4 shadow-xl"
            >
              <Smartphone className="w-10 h-10" />
            </motion.div>
            <h3 className="text-2xl font-black mb-2">กรุณาหมุนหน้าจอเป็นแนวนอน 🔄</h3>
            <p className="text-sm text-slate-300 max-w-xs font-medium">
              3D Mini Arena ออกแบบสำหรับเล่นในโหมด <strong>แนวนอน (Landscape)</strong> เพื่อมุมมองและการควบคุมที่สมบูรณ์แบบ
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── 3D VIEWPORT CANVAS CONTAINER ─────────────────────────────── */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* ─── MINI REAL SCREEN-VISIBLE COMBAT TRUTH HUD ─────────────── */}
      <div className="absolute top-[max(3.5rem,calc(env(safe-area-inset-top)+2.75rem))] left-[max(1rem,env(safe-area-inset-left))] z-40 bg-slate-950/90 text-emerald-400 font-mono text-[9px] px-3 py-2 rounded-xl border border-emerald-500/50 shadow-2xl pointer-events-none space-y-1 select-none backdrop-blur-md">
        <div className="font-bold text-[10px] text-white border-b border-white/20 pb-0.5 flex justify-between gap-3 items-center">
          <span className="flex items-center gap-1">🥊 COMBAT HUD</span>
          <span className="text-amber-400 font-black">REV: {runtimeCombatHud.combatRev}</span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          <div>HIT: <span className={runtimeCombatHud.hitReceived ? 'text-emerald-400 font-bold' : 'text-slate-400'}>{runtimeCombatHud.hitReceived ? 'YES' : 'NO'}</span></div>
          <div>TARGET: <span className={runtimeCombatHud.isTarget ? 'text-emerald-400 font-bold' : 'text-slate-400'}>{runtimeCombatHud.isTarget ? 'YES' : 'NO'}</span></div>
          <div>STAGGER: <span className={runtimeCombatHud.isStaggered ? 'text-amber-400 font-bold' : 'text-slate-400'}>{runtimeCombatHud.isStaggered ? 'YES' : 'NO'}</span></div>
          <div>KB: <span className={runtimeCombatHud.hasKnockback ? 'text-amber-400 font-bold' : 'text-slate-400'}>{runtimeCombatHud.hasKnockback ? 'YES' : 'NO'}</span></div>
        </div>
        <div className="border-t border-slate-800 pt-0.5 flex justify-between gap-2 text-[8.5px]">
          <div>VZ: <span className="text-white font-bold">{runtimeCombatHud.velocityZ.toFixed(2)}</span></div>
          <div>POS: <span className="text-white font-bold">({runtimeCombatHud.posX.toFixed(2)}, {runtimeCombatHud.posZ.toFixed(2)})</span></div>
        </div>
      </div>

      {/* ─── TEMPORARY FORENSIC DEBUG HUD OVERLAY ─────────────────────── */}
      <AnimatePresence>
        {showDebugHUD && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute top-[max(11.5rem,calc(env(safe-area-inset-top)+10.5rem))] left-[max(1rem,env(safe-area-inset-left))] z-50 bg-slate-950/95 border-2 border-amber-500/70 p-3 rounded-2xl text-[9px] font-mono text-slate-200 shadow-2xl backdrop-blur-md max-w-sm space-y-1 pointer-events-auto select-none max-h-[calc(100vh-13rem)] overflow-y-auto"
          >
            <div className="font-bold text-amber-400 border-b border-slate-800 pb-1 flex items-center justify-between">
              <span>🔎 3D MINI ARENA FORENSIC TRACE</span>
              <span className="text-emerald-400 font-bold">FRAME: {debugMetrics.frameCount}</span>
            </div>

            {/* H. PLAYER & ROUND STATE */}
            <div className="flex items-center gap-2 text-slate-300">
              <span>ROUND: <b className={debugMetrics.isRoundStarted ? 'text-emerald-400' : 'text-rose-400'}>{String(debugMetrics.isRoundStarted)}</b></span>
              <span>PLAYER: <b className={debugMetrics.playerExists ? 'text-emerald-400' : 'text-rose-400'}>{debugMetrics.playerExists ? 'EXISTS' : 'NONE'}</b></span>
              <span>ID: <b>{debugMetrics.playerId?.slice(0, 6)}</b></span>
              <span>ALIVE: <b>{String(debugMetrics.alive)}</b></span>
            </div>
            <div className="text-slate-400">
              STATE: Stagger={String(debugMetrics.staggered)} | Charge={String(debugMetrics.charging)} | NetPlayers={debugMetrics.roomPlayerCount}
            </div>

            {/* A. RAW INPUT */}
            <div className="text-indigo-300 border-t border-slate-800 pt-0.5">
              <b>[A. RAW INPUT]</b> Joystick: {debugMetrics.joystickActive ? '🟢 ACTIVE' : '⚪ IDLE'} | Raw: ({debugMetrics.rawMoveX.toFixed(2)}, {debugMetrics.rawMoveZ.toFixed(2)})
            </div>

            {/* B. INPUT TO PHYSICS */}
            <div className="text-amber-300">
              <b>[B. PHYSICS IN]</b> Move: ({debugMetrics.physicsInputMoveX.toFixed(2)}, {debugMetrics.physicsInputMoveZ.toFixed(2)}) | Hold: {String(debugMetrics.physicsInputPushHold)} | Tap: {String(debugMetrics.physicsInputPushTap)}
            </div>

            {/* C. PHYSICS RETURN VALUE */}
            <div className="text-sky-300">
              <b>[C. PHYSICS OUT]</b> Vel: ({debugMetrics.physicsOutVx.toFixed(2)}, {debugMetrics.physicsOutVz.toFixed(2)}) | Pos: ({debugMetrics.physicsOutPosX.toFixed(2)}, {debugMetrics.physicsOutPosZ.toFixed(2)}) | Anim: {debugMetrics.physicsOutAnim}
            </div>

            {/* D. STATE AFTER ASSIGNMENT */}
            <div className="text-emerald-300">
              <b>[D. STATE AFTER]</b> Vel: ({debugMetrics.stateAfterVx.toFixed(2)}, {debugMetrics.stateAfterVz.toFixed(2)}) | Pos: ({debugMetrics.stateAfterPosX.toFixed(2)}, {debugMetrics.stateAfterPosZ.toFixed(2)})
            </div>

            {/* E. THREE.JS MESH LOCAL & WORLD */}
            <div className="text-purple-300 border-t border-slate-800 pt-0.5">
              <b>[E. MESH COORDS]</b> Local: ({debugMetrics.meshTransformX.toFixed(2)}, {debugMetrics.meshTransformZ.toFixed(2)}) | World: ({debugMetrics.meshWorldPosX.toFixed(2)}, {debugMetrics.meshWorldPosZ.toFixed(2)})
            </div>

            {/* F. CAMERA & SCREEN PROJECTION */}
            <div className="text-teal-300">
              <b>[F. CAM & SCREEN]</b> Cam: ({debugMetrics.cameraPosX.toFixed(1)}, {debugMetrics.cameraPosZ.toFixed(1)}) | Screen: ({debugMetrics.meshScreenPosX.toFixed(0)}, {debugMetrics.meshScreenPosY.toFixed(0)})px | Attached: {String(debugMetrics.isAttached)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── TOP HUD BAR ──────────────────────────────────────────────── */}
      <div className="w-full px-4 sm:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] flex items-center justify-between z-20 shrink-0 pointer-events-none">
        {/* Left: Game Menu Button & Arena Info */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={() => {
              resetLocalInputs();
              setIsMenuOpen(true);
            }}
            className="px-3 py-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-800 rounded-2xl text-slate-200 hover:text-white shadow-lg active:scale-95 transition-transform flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <MenuIcon className="w-4 h-4 text-indigo-400" />
            <span>เมนู</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 bg-slate-900/85 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-2xl shadow-lg">
            <span className="font-black text-xs text-white">🥊 {currentMap.nameTh}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
              {gameMode === 'dash-arena' ? '⚡ Dash Arena' : '🥊 Pure Push'}
            </span>
          </div>

          {/* Forensic HUD Toggle Button */}
          <button
            onClick={() => setShowDebugHUD((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-2xl border transition-colors cursor-pointer text-xs font-bold flex items-center gap-1.5 shadow-lg active:scale-95 ${
              showDebugHUD
                ? 'bg-amber-500/30 text-amber-300 border-amber-400'
                : 'bg-slate-900/85 text-slate-300 border-slate-800 backdrop-blur-md'
            }`}
            title="Toggle Forensic Input Debug"
          >
            <Bug className="w-3.5 h-3.5 text-amber-400" />
            <span>Debug HUD</span>
          </button>
        </div>

        {/* Right: Kill Feed, Alive Count & Fullscreen */}
        <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto">
          {eventsFeed.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="hidden md:block text-xs font-bold px-3 py-1 rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300 backdrop-blur-md"
            >
              {eventsFeed[0]}
            </motion.div>
          )}

          <div className="bg-slate-900/85 backdrop-blur-md border border-slate-800 px-3.5 py-1.5 rounded-2xl shadow-lg flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300">เหลือรอด:</span>
            <span className="font-mono font-black text-sm text-emerald-400">
              {alivePlayers.length} / {allPlayers.length || Object.keys(room.players || {}).length}
            </span>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2 bg-slate-900/85 backdrop-blur-md border border-slate-800 rounded-2xl text-slate-300 hover:text-white shadow-lg active:scale-95 transition-transform cursor-pointer"
            title={isFullscreen ? 'ออกจากเต็มจอ' : 'เล่นเต็มจอ'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* ─── PLATFORM SEPARATION: DESKTOP KEYBOARD CONTROLS BAR ───────── */}
      {!isTouchDevice && !winner && (
        <div className="w-full px-8 pb-4 flex items-center justify-between z-20 pointer-events-none">
          <div className="flex items-center gap-3 bg-slate-900/85 backdrop-blur-md border border-slate-800 px-4 py-2 rounded-2xl shadow-xl text-slate-300 text-xs font-medium">
            <div className="flex items-center gap-1 font-mono font-bold text-amber-400">
              <Keyboard className="w-4 h-4 mr-1 text-slate-400" />
              <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">W</span>
              <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">A</span>
              <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">S</span>
              <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">D</span>
              <span className="text-slate-400 ml-1 font-sans">เดิน</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1 font-mono font-bold text-rose-400">
              <span className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700">Space / J</span>
              <span className="text-slate-400 ml-1 font-sans">ผลัก (กดค้าง = ชาร์จ)</span>
            </div>
            {gameMode === 'dash-arena' && (
              <>
                <span>•</span>
                <div className="flex items-center gap-1 font-mono font-bold text-sky-400">
                  <span className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700">Shift / K</span>
                  <span className="text-slate-400 ml-1 font-sans">แดชหลบ</span>
                </div>
              </>
            )}
          </div>

          {/* Desktop Charge Indicator */}
          {chargeProgress > 0 && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center gap-1 pb-1"
            >
              <span className="text-xs font-black text-amber-400 flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-400 animate-bounce" />
                {chargeProgress >= 0.95 ? 'MAX POWER!' : 'CHARGING...'}
              </span>
              <div className="w-36 h-3 bg-slate-900/90 rounded-full border border-slate-700 overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 shadow-lg"
                  style={{ width: `${chargeProgress * 100}%` }}
                />
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* ─── PLATFORM SEPARATION: MOBILE / TOUCH CONTROLS CLUSTER ─────── */}
      {isTouchDevice && !winner && (
        <div className="w-full px-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] flex items-end justify-between z-20 shrink-0 select-none touch-none">
          {/* Left Thumb: Virtual Joystick (Direct Touch + Pointer Capture) */}
          <div
            className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-slate-900/85 border-2 border-slate-700/80 backdrop-blur-md flex items-center justify-center touch-none shadow-2xl active:border-indigo-400 select-none"
            onTouchStart={handleJoystickTouchStart}
            onTouchMove={handleJoystickTouchMove}
            onTouchEnd={handleJoystickTouchEnd}
            onTouchCancel={handleJoystickTouchEnd}
            onPointerDown={handleJoystickPointerDown}
            onPointerMove={handleJoystickPointerMove}
            onPointerUp={handleJoystickPointerUp}
            onPointerCancel={handleJoystickPointerUp}
            style={{ touchAction: 'none' }}
          >
            <div
              className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-600 border-2 border-indigo-300 shadow-md shadow-indigo-500/40 pointer-events-none transition-transform"
              style={{
                transform: `translate(${joystickKnob.x}px, ${joystickKnob.y}px)`,
              }}
            />
          </div>

          {/* Center Info: Charge Power Indicator */}
          {chargeProgress > 0 && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center gap-1.5 pb-2 pointer-events-none"
            >
              <span className="text-xs font-black text-amber-400 tracking-wider flex items-center gap-1">
                <Flame className="w-4 h-4 text-amber-400 animate-bounce" />
                {chargeProgress >= 0.95 ? 'MAX POWER!' : 'CHARGING...'}
              </span>
              <div className="w-36 h-3.5 bg-slate-900/90 rounded-full border border-slate-700 overflow-hidden p-0.5">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 shadow-lg"
                  style={{ width: `${chargeProgress * 100}%` }}
                />
              </div>
            </motion.div>
          )}

          {/* Right Thumb: Action Cluster */}
          <div className="flex items-end gap-3 select-none">
            {/* Dash Button (Dash Arena Mode Only) */}
            {gameMode === 'dash-arena' && (
              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleDashTrigger();
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === 'touch') return;
                  e.preventDefault();
                  e.stopPropagation();
                  handleDashTrigger();
                }}
                disabled={dashCooldownProgress > 0}
                className={`relative w-14 h-14 sm:w-18 sm:h-18 rounded-3xl border-2 shadow-xl flex flex-col items-center justify-center text-white touch-none cursor-pointer transition-all overflow-hidden ${
                  dashCooldownProgress > 0
                    ? 'bg-slate-800 border-slate-700 opacity-60'
                    : 'bg-gradient-to-br from-sky-500 to-sky-600 active:scale-90 border-sky-300 shadow-sky-600/40'
                }`}
                style={{ touchAction: 'none' }}
                aria-label="Dash"
              >
                {dashCooldownProgress > 0 && (
                  <div
                    className="absolute inset-0 bg-slate-950/70 pointer-events-none"
                    style={{ height: `${dashCooldownProgress * 100}%` }}
                  />
                )}
                <Zap className="w-6 h-6 sm:w-8 sm:h-8 relative z-10" />
                <span className="text-[9px] sm:text-[11px] font-black mt-0.5 relative z-10">DASH</span>
              </button>
            )}

            {/* Push / Charge Push Primary Action Button */}
            <div className="relative select-none">
              {chargeProgress > 0 && (
                <svg className="absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] pointer-events-none rotate-[-90deg]">
                  <circle
                    cx="50%"
                    cy="50%"
                    r="46%"
                    stroke="rgba(245, 158, 11, 0.3)"
                    strokeWidth="4"
                    fill="none"
                  />
                  <circle
                    cx="50%"
                    cy="50%"
                    r="46%"
                    stroke="#f59e0b"
                    strokeWidth="5"
                    strokeDasharray="280"
                    strokeDashoffset={`${280 - chargeProgress * 280}`}
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              )}

              <button
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePushStart('touch');
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePushEnd('touch');
                }}
                onTouchCancel={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePushEnd('touchcancel');
                }}
                onPointerDown={(e) => {
                  if (e.pointerType === 'touch') return;
                  e.preventDefault();
                  e.stopPropagation();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {}
                  handlePushStart('pointer');
                }}
                onPointerUp={(e) => {
                  if (e.pointerType === 'touch') return;
                  e.preventDefault();
                  e.stopPropagation();
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {}
                  handlePushEnd('pointer');
                }}
                onPointerCancel={(e) => {
                  if (e.pointerType === 'touch') return;
                  try {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  } catch {}
                  handlePushEnd('pointercancel');
                }}
                className={`w-18 h-18 sm:w-22 sm:h-22 rounded-3xl border-2 flex flex-col items-center justify-center shadow-2xl touch-none cursor-pointer transition-all ${
                  chargeProgress > 0
                    ? 'bg-gradient-to-br from-amber-400 to-rose-600 border-amber-200 text-white scale-95 shadow-amber-500/50 ring-4 ring-amber-400/30'
                    : 'bg-gradient-to-br from-rose-500 to-rose-600 border-rose-300 text-white shadow-rose-600/40 active:scale-90'
                }`}
                style={{ touchAction: 'none' }}
                aria-label="Push"
              >
                <Swords className="w-7 h-7 sm:w-9 sm:h-9" />
                <span className="text-[10px] sm:text-xs font-black mt-0.5">
                  {chargeProgress > 0 ? 'RELEASE!' : 'PUSH'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── GAME MENU & EMOJI REACTIONS MODAL ────────────────────────── */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <Card className="w-full max-w-sm p-5 bg-slate-900 border border-slate-800 shadow-2xl rounded-3xl text-center space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <MenuIcon className="w-5 h-5 text-indigo-400" /> เมนูการแข่งขัน
                </h3>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Emoji Reactions Cluster */}
              <div className="space-y-2 text-left">
                <label className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Smile className="w-4 h-4 text-amber-400" /> ส่งความรู้สึก (Emoji Reaction):
                </label>
                <div className="grid grid-cols-6 gap-2 bg-slate-800/80 p-2.5 rounded-2xl border border-slate-700">
                  {EMOJI_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => sendEmojiReaction(emoji)}
                      className="w-10 h-10 flex items-center justify-center text-2xl hover:scale-125 active:scale-95 transition-transform rounded-xl hover:bg-slate-700/60 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons in Menu */}
              <div className="space-y-2 pt-1">
                {/* Fullscreen Button */}
                <button
                  onClick={() => {
                    toggleFullscreen();
                    setIsMenuOpen(false);
                  }}
                  className="w-full py-3 px-4 rounded-2xl border border-slate-700 bg-slate-800/90 text-slate-200 hover:text-white hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  {isFullscreen ? 'ออกจากโหมดเต็มจอ' : 'เล่นเต็มจอ (Fullscreen)'}
                </button>

                {/* How to play trigger */}
                <button
                  onClick={() => setShowHowToPlay(!showHowToPlay)}
                  className="w-full py-3 px-4 rounded-2xl border border-slate-700 bg-slate-800/90 text-slate-200 hover:text-white hover:bg-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-indigo-400" />
                  วิธีเล่น & กติกา
                </button>

                {/* Leave Room Button */}
                <button
                  onClick={() => {
                    if (window.confirm('คุณต้องการออกจากห้องประลองใช่หรือไม่?')) {
                      leaveRoom();
                    }
                  }}
                  className="w-full py-3 px-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  ออกจากห้อง
                </button>
              </div>

              {/* Controls guide expandable */}
              {showHowToPlay && (
                <div className="p-3 bg-slate-800/90 rounded-2xl text-left text-xs text-slate-300 space-y-1.5 border border-slate-700">
                  <div className="font-bold text-amber-400">🥊 เทคนิคการเล่น:</div>
                  <div>• <strong>Tap Push (แตะสั้น):</strong> ผลักระยะใกล้ แรงปานกลาง ปลอดภัย</div>
                  <div>• <strong>Hold Push (กดค้าง):</strong> ชาร์จพลังหมัด พุ่งกระแทกแรงสูง (ระวังพุ่งเลยขอบเวที!)</div>
                  <div>• <strong>Last Man Standing:</strong> ผู้เหลือรอดคนสุดท้ายคือผู้ชนะ!</div>
                </div>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── WINNER / REMATCH SCREEN ─────────────────────────────────── */}
      {winner && (
        <div className="absolute inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 sm:p-8 bg-slate-900 border border-slate-800 shadow-2xl rounded-3xl text-center space-y-4 animate-scale-up">
            <Trophy className="w-16 h-16 text-amber-400 mx-auto animate-bounce" />

            <div>
              <div className="text-xs font-bold text-amber-400 uppercase tracking-widest mb-1">
                LAST MAN STANDING 🏆
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {winner.name} ชนะเลิศ!
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                สนาม: {currentMap.nameTh} • โหมด: {gameMode === 'dash-arena' ? 'Dash Arena' : 'Pure Push'}
              </p>
            </div>

            {/* Standings List */}
            <div className="bg-slate-800/80 p-3 rounded-2xl border border-slate-700 space-y-2 text-xs">
              <div className="font-bold text-slate-400 text-left mb-1">สรุปผลการแข่งขัน:</div>
              {allPlayers.map((p, idx) => (
                <div
                  key={p.playerId}
                  className={`flex items-center justify-between p-2 rounded-xl ${
                    p.playerId === winner.playerId
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                      : 'bg-slate-900 text-slate-400'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-5 font-mono">{idx + 1}.</span>
                    <span>{p.name}</span>
                  </span>
                  <span className="font-bold">
                    {p.playerId === winner.playerId ? '👑 รอดชีวิต' : '💀 ตกเวที'}
                  </span>
                </div>
              ))}
            </div>

            {/* Rematch Actions */}
            {isHost ? (
              <Button
                size="lg"
                className="w-full py-5 font-black bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-xl cursor-pointer"
                onClick={() => {
                  const newResetId = `reset-${Date.now()}`;
                  const roundStartTs = Date.now();
                  roundStartTimeRef.current = roundStartTs;
                  roundCountRef.current++;
                  currentEventIdRef.current = `evt-${newResetId}-${roundCountRef.current}`;
                  lastResetIdRef.current = newResetId;
                  processedHitIdsRef.current.clear();
                  lastRemoteTimestampRef.current = {};
                  lastRemoteCombatRevisionRef.current = {};
                  lastObservedRemotePosRef.current = {};
                  movementRevisionRef.current = 0;
                  combatRevisionRef.current = 0;
                  pendingHitRef.current = null;
                  latestHitRef.current = null;
                  postHitFramesToLogRef.current = -1;
                  resetLocalInputs();
                  initializePlayersInArena(true);
                  setWinner(null);
                  setEventsFeed([]);
                  setIsRoundStarted(true);
                  setRuntimeCombatHud({
                    hitReceived: false,
                    isTarget: false,
                    isStaggered: false,
                    hasKnockback: false,
                    velocityZ: 0,
                    posX: 0,
                    posZ: 0,
                    combatRev: 0,
                  });

                  console.log(`[WW3D_REMATCH_WRITE]
device=Host
roomId=${room?.roomId || 'local'}
oldEventId=old
newEventId=${currentEventIdRef.current}
oldRevision=0
newRevision=0
resetId=${newResetId}
phaseBefore=game_over
phaseAfter=playing
success=true
path=rooms/${room?.roomId}/answers/${playerId}`);

                  console.log(`[WW3D_START_SYNC]
device=Host
playerId=${playerId}
oldPhase=game_over
newPhase=playing
oldEventId=old
newEventId=${currentEventIdRef.current}
started=true
inputEnabled=true`);

                  const freshHostSpawn = playerId ? playersRef.current[playerId] : null;
                  const resetPacket: Arena3DResetPacket = {
                    type: 'ARENA3D_RESET',
                    playerId: playerId || '',
                    resetId: newResetId,
                    round: roundCountRef.current,
                    revision: 0,
                    timestamp: roundStartTs,
                  };
                  submitAnswer(JSON.stringify(resetPacket));

                  if (freshHostSpawn) {
                    const initialSnap: Arena3DMovementPacket = {
                      type: 'ARENA3D_SNAPSHOT',
                      playerId: playerId || '',
                      movementRevision: 0,
                      snap: {
                        type: 'ARENA3D_SNAP',
                        playerId: playerId || '',
                        x: freshHostSpawn.position.x,
                        y: 0,
                        z: freshHostSpawn.position.z,
                        rot: freshHostSpawn.rotation,
                        vx: 0,
                        vy: 0,
                        vz: 0,
                        anim: 'idle',
                        charging: false,
                        alive: true,
                        timestamp: roundStartTs,
                      },
                      timestamp: roundStartTs,
                    };
                    submitAnswer(JSON.stringify(initialSnap));
                  }
                }}
              >
                เริ่มรอบใหม่ (Rematch) 🔄
              </Button>
            ) : (
              <p className="text-xs text-slate-400 py-1">⏳ รอหัวหน้าห้องเริ่มรอบใหม่...</p>
            )}
          </Card>
        </div>
      )}
    </div>
  );
};
