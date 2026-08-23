import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import {
  HauntingMatchState,
  HauntingPlayerState,
  initializeHauntingMatch,
} from '../../games/haunting/hauntingEngine';
import {
  ESTATE_ZONES,
  ESTATE_LANDMARKS,
  WORLD_BOUNDS,
  EstateZone,
  EstateObjectiveState,
  createRandomEstateObjective,
  findEstateZone,
  getEstateGroundHeight,
  buildEstateWorldColliders,
} from '../../games/haunting/hauntingMapEstate';
import {
  GhostArchetypeId,
  GhostPostureType,
  GHOST_ARCHETYPES,
  ALL_ARCHETYPE_IDS,
} from '../../games/haunting/hauntingGhostArchetypes';
import { HauntingDirector3, DynamicEncounterEvent } from '../../games/haunting/hauntingDirector3';
import { HauntingRenderer } from '../../games/haunting/hauntingRenderer';
import { HauntingAudioDirector } from '../../games/haunting/hauntingAudioDirector';
import { BoxCollider, resolvePlayerMovement } from '../../games/haunting/hauntingCollision';
import { HauntingInputController } from '../../games/haunting/hauntingInput';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';
import { trackEvent } from '../../services/analyticsService';

const SYNC_INTERVAL_MS = 100;
const BASE_MOVE_SPEED = 0.085;
const SPRINT_MULTIPLIER = 1.45;
const FLASHLIGHT_DRAIN_RATE = 0.015;
const AUDIO_STORAGE_KEY = 'duoplay_haunting_audio_volumes_v3';

export function TheHaunting() {
  const room = useRoomStore((s) => s.room);
  const playerId = useRoomStore((s) => s.playerId);
  const isHost = useRoomStore((s) => s.isHost);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isDebugTest = searchParams.get('test') === 'true';

  // Game state
  const [matchState, setMatchState] = useState<HauntingMatchState | null>(null);
  const matchRef = useRef<HauntingMatchState | null>(null);
  const [localPlayer, setLocalPlayer] = useState<HauntingPlayerState | null>(null);
  const localPlayerRef = useRef<HauntingPlayerState | null>(null);

  // Estate 3.2 Objective & Ghost Archetype
  const [objectiveState, setObjectiveState] = useState<EstateObjectiveState | null>(null);
  const objectiveRef = useRef<EstateObjectiveState | null>(null);
  const [activeGhostArchetype, setActiveGhostArchetype] = useState<GhostArchetypeId>('STALKER');
  const ghostArchetypeRef = useRef<GhostArchetypeId>('STALKER');

  // World Colliders
  const worldCollidersRef = useRef<BoxCollider[]>([]);

  // Platform & Fullscreen State
  const [isMobileDevice, setIsMobileDevice] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isSprintingMobile, setIsSprintingMobile] = useState(false);
  const [showWorldBounds, setShowWorldBounds] = useState(false);

  // 5-Channel Audio Volume State
  const [masterVol, setMasterVol] = useState(1.0);
  const [ambientVol, setAmbientVol] = useState(0.7);
  const [sfxVol, setSfxVol] = useState(0.85);
  const [ghostVol, setGhostVol] = useState(1.0);
  const [jumpscareVol, setJumpscareVol] = useState(0.85);
  const [sensitivity, setSensitivity] = useState(1.0);
  const [screenShake, setScreenShake] = useState(true);

  // Virtual Joystick visual state
  const [joystickVisual, setJoystickVisual] = useState<{ active: boolean; x: number; y: number; originX: number; originY: number }>({
    active: false,
    x: 0,
    y: 0,
    originX: 0,
    originY: 0,
  });

  // Managers
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<HauntingRenderer | null>(null);
  const audioDirectorRef = useRef<HauntingAudioDirector | null>(null);
  const director3Ref = useRef<HauntingDirector3>(new HauntingDirector3());
  const inputControllerRef = useRef<HauntingInputController>(new HauntingInputController());

  const lastSyncRef = useRef(0);
  const footstepCounterRef = useRef(0);
  const matchElapsedRef = useRef(0);

  // ─── Load Audio Volumes from Storage ─────────────────────────────────────────

  useEffect(() => {
    try {
      const saved = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (saved) {
        const p = JSON.parse(saved);
        if (typeof p.master === 'number') setMasterVol(p.master);
        if (typeof p.ambient === 'number') setAmbientVol(p.ambient);
        if (typeof p.sfx === 'number') setSfxVol(p.sfx);
        if (typeof p.ghost === 'number') setGhostVol(p.ghost);
        if (typeof p.jumpscare === 'number') setJumpscareVol(p.jumpscare);
      }
    } catch {}
  }, []);

  // ─── Detect Touch Device & Page Scroll Lock ──────────────────────────────────

  useEffect(() => {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsMobileDevice(isTouch);

    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';

    return () => {
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    };
  }, []);

  // ─── Initialize Estate Match, Colliders & Objectives ─────────────────────────

  useEffect(() => {
    if (!room || !playerId) return;

    const seed = room.gameSessionSeed
      ? parseInt(room.gameSessionSeed, 36)
      : Date.now();

    const playerList = Object.values(room.players).map((p) => ({
      playerId: p.playerId,
      name: p.name,
    }));

    const state = initializeHauntingMatch(seed, playerList);
    matchRef.current = state;
    setMatchState(state);

    const objective = createRandomEstateObjective(seed);
    objectiveRef.current = objective;
    setObjectiveState(objective);

    const chosenGhost = ALL_ARCHETYPE_IDS[Math.abs(seed) % ALL_ARCHETYPE_IDS.length];
    ghostArchetypeRef.current = chosenGhost;
    setActiveGhostArchetype(chosenGhost);

    // Build World Colliders
    worldCollidersRef.current = buildEstateWorldColliders();

    const lp = state.players[playerId];
    if (lp) {
      lp.posX = 0;
      lp.posZ = 0;
      lp.posY = 0;
      localPlayerRef.current = lp;
      setLocalPlayer(lp);
    }

    if (isHost) {
      syncMatchToFirebase(state);
    }

    trackEvent('GAME_STARTED', {
      gameId: 'the-haunting',
      roomId: room.roomId,
      playerCount: playerList.length,
    });

    return () => {
      matchRef.current = null;
    };
  }, [room?.roomId]);

  // ─── Initialize 3D Renderer & Audio Director ─────────────────────────────────

  useEffect(() => {
    if (!canvasContainerRef.current || !matchState) return;

    const container = canvasContainerRef.current;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new HauntingRenderer(container, width, height);
    rendererRef.current = renderer;

    const audioDirector = new HauntingAudioDirector();
    audioDirectorRef.current = audioDirector;
    audioDirector.setVolumes(masterVol, ambientVol, sfxVol, ghostVol, jumpscareVol);

    const inputCtrl = inputControllerRef.current;
    inputCtrl.init(container);
    inputCtrl.setSensitivity(sensitivity);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.resize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          renderer.resize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        audioDirector.setMuted(true);
      } else {
        audioDirector.setMuted(false);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleInitialGesture = () => {
      audioDirector.init();
      if (!isMobileDevice && document.pointerLockElement !== container) {
        container.requestPointerLock?.();
      }
    };
    container.addEventListener('click', handleInitialGesture);
    container.addEventListener('touchstart', handleInitialGesture, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      container.removeEventListener('click', handleInitialGesture);
      container.removeEventListener('touchstart', handleInitialGesture);
      inputCtrl.dispose();
      renderer.dispose();
      audioDirector.dispose();
      rendererRef.current = null;
      audioDirectorRef.current = null;
    };
  }, [matchState?.matchId, sensitivity, isMobileDevice]);

  const updateLocalPlayer = useCallback((updater: (p: HauntingPlayerState) => HauntingPlayerState) => {
    if (!localPlayerRef.current) return;
    const updated = updater(localPlayerRef.current);
    localPlayerRef.current = updated;
    setLocalPlayer(updated);
  }, []);

  // ─── Teleport Debug Navigation ───────────────────────────────────────────────

  const handleTeleport = (x: number, z: number, y: number = 0) => {
    updateLocalPlayer((p) => ({
      ...p,
      posX: x,
      posZ: z,
      posY: y,
    }));
    audioDirectorRef.current?.playSpatialKnock({ x, z }, 0);
  };

  const handleToggleWorldBounds = () => {
    const next = !showWorldBounds;
    setShowWorldBounds(next);
    rendererRef.current?.setShowWorldBounds(next);
  };

  // ─── Objective Item Pickup & Landmark Interaction ───────────────────────────

  const handleInteract = useCallback(() => {
    const player = localPlayerRef.current;
    const obj = objectiveRef.current;
    if (!player || !obj || !player.isAlive || player.isDowned) return;

    audioDirectorRef.current?.init();

    // 1. Check nearby Objective Item pickups (within 2.5m)
    for (const item of obj.itemsRequired) {
      if (!item.collected) {
        const dist = Math.hypot(player.posX - item.pos.x, player.posZ - item.pos.z);
        if (dist < 2.5) {
          item.collected = true;
          obj.itemsCollectedCount += 1;
          audioDirectorRef.current?.playSpatialKnock({ x: player.posX, z: player.posZ }, 1);

          if (obj.itemsCollectedCount >= obj.itemsRequired.length) {
            obj.isCompleted = true;
            obj.escapeUnlocked = true;
            audioDirectorRef.current?.playJumpscareSound('CHASE_TRIGGER_HIT', 0.9);
          }

          setObjectiveState({ ...obj });
          return;
        }
      }
    }

    // 2. Check Target Landmark
    const targetLm = ESTATE_LANDMARKS[obj.targetLandmarkId];
    if (targetLm) {
      const dist = Math.hypot(player.posX - targetLm.pos.x, player.posZ - targetLm.pos.z);
      if (dist < 3.5 && obj.isCompleted) {
        if (matchRef.current) {
          matchRef.current.status = 'ESCAPED';
          setMatchState({ ...matchRef.current });
        }
      }
    }
  }, []);

  // ─── Fullscreen Toggle ───────────────────────────────────────────────────────

  const toggleFullscreen = () => {
    audioDirectorRef.current?.init();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      if (!isMobileDevice) {
        canvasContainerRef.current?.requestPointerLock?.();
      }
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // ─── Main Game & Physics Loop ────────────────────────────────────────────────

  useEffect(() => {
    if (!matchState || !playerId) return;

    let animFrameId: number;
    let lastTime = performance.now();

    const gameLoop = (currentTime: number) => {
      const deltaMs = currentTime - lastTime;
      lastTime = currentTime;
      matchElapsedRef.current += deltaMs / 1000;

      const state = matchRef.current;
      const player = localPlayerRef.current;

      if (!state || !player || state.status === 'ESCAPED' || state.status === 'FAILED') {
        animFrameId = requestAnimationFrame(gameLoop);
        return;
      }

      // ── 1. Update Platform Input ──
      const input = inputControllerRef.current.update();

      if (input.interactRequested) {
        handleInteract();
      }
      if (input.flashlightRequested) {
        updateLocalPlayer((p) => ({ ...p, flashlightOn: !p.flashlightOn }));
      }

      // Mobile Joystick visual update
      const joy = inputControllerRef.current.joystick;
      setJoystickVisual({
        active: joy.active,
        x: joy.currentX,
        y: joy.currentY,
        originX: joy.originX,
        originY: joy.originY,
      });

      // ── 2. Camera Look from Mouse / Touch Drag ──
      if (input.lookDelta.rotY !== 0 || input.lookDelta.rotX !== 0) {
        updateLocalPlayer((p) => ({
          ...p,
          rotY: p.rotY + input.lookDelta.rotY,
          rotX: Math.max(-Math.PI / 3, Math.min(Math.PI / 3, p.rotX + input.lookDelta.rotX)),
        }));
      }

      // ── 3. Camera-Relative Ground Movement with Collision Resolution ──
      let moving = false;
      if (state.status !== 'WAITING' && player.isAlive && !player.isDowned) {
        const moveVec = input.moveVector;

        if (moveVec.x !== 0 || moveVec.z !== 0) {
          const inputForward = -moveVec.z;
          const inputRight = moveVec.x;

          const forwardX = -Math.sin(player.rotY);
          const forwardZ = -Math.cos(player.rotY);
          const rightX = Math.cos(player.rotY);
          const rightZ = -Math.sin(player.rotY);

          const worldDx = inputForward * forwardX + inputRight * rightX;
          const worldDz = inputForward * forwardZ + inputRight * rightZ;

          const len = Math.hypot(worldDx, worldDz);
          const isSprinting = input.isSprinting || isSprintingMobile;
          const speed = (isSprinting ? BASE_MOVE_SPEED * SPRINT_MULTIPLIER : BASE_MOVE_SPEED) * (state.ghost.isHunting ? 1.12 : 1.0);

          const moveDx = (worldDx / (len || 1)) * speed;
          const moveDz = (worldDz / (len || 1)) * speed;
          moving = true;

          // Resolve Collision against all World Colliders
          const resolved = resolvePlayerMovement(
            player.posX,
            player.posZ,
            moveDx,
            moveDz,
            worldCollidersRef.current
          );

          // Hard Clamp inside World Bounds
          const clampedX = Math.max(WORLD_BOUNDS.minX + 0.5, Math.min(WORLD_BOUNDS.maxX - 0.5, resolved.resolvedX));
          const clampedZ = Math.max(WORLD_BOUNDS.minZ + 0.5, Math.min(WORLD_BOUNDS.maxZ - 0.5, resolved.resolvedZ));
          const currentY = player.posY || 0;
          const currentZone = findEstateZone(clampedX, clampedZ, currentY);

          // Calculate Target Elevation from Ground Height Engine
          const targetElevation = getEstateGroundHeight(clampedX, clampedZ, currentZone.bounds.floorLevel, currentY);
          const newY = currentY + (targetElevation - currentY) * 0.25; // Smooth step damping

          updateLocalPlayer((p) => ({
            ...p,
            posX: clampedX,
            posZ: clampedZ,
            posY: newY,
            currentRoomId: currentZone.id,
          }));

          // Footsteps Audio with Zone Surface Detection
          footstepCounterRef.current += speed;
          const stepThreshold = isSprinting ? 1.4 : 1.9;
          if (footstepCounterRef.current > stepThreshold) {
            footstepCounterRef.current = 0;
            let surface: 'WOOD' | 'STONE' | 'TILE' | 'CONCRETE' | 'DIRT' = 'WOOD';
            if (currentZone.isOutdoor) {
              surface = currentZone.id === 'zone_driveway' || currentZone.id === 'zone_front_gate' ? 'STONE' : 'DIRT';
            } else if (currentZone.id === 'zone_kitchen' || currentZone.id === 'zone_bathroom') {
              surface = 'TILE';
            } else if (currentZone.id === 'zone_wine_cellar' || currentZone.id === 'zone_generator_room') {
              surface = 'STONE';
            } else if (currentZone.id === 'zone_garage') {
              surface = 'CONCRETE';
            }
            audioDirectorRef.current?.playSurfaceFootstep(
              { x: clampedX, z: clampedZ },
              surface,
              Math.floor(Math.random() * 4),
              false
            );
          }
        }
      }

      // ── 4. Flashlight Battery Drain ──
      if (player.flashlightOn && player.flashlightBattery > 0 && !player.isDowned) {
        updateLocalPlayer((p) => ({
          ...p,
          flashlightBattery: Math.max(0, p.flashlightBattery - FLASHLIGHT_DRAIN_RATE * (deltaMs / 1000)),
        }));
      }

      // ── 5. Anti-Repetition Horror Director 3.0 ──
      if (isHost && state.status !== 'WAITING') {
        const currentZone = findEstateZone(player.posX, player.posZ, player.posY || 0);

        const encounter = director3Ref.current.evaluateNextEncounter(
          {
            matchElapsedSec: matchElapsedRef.current,
            playerFear: player.fearLevel,
            objectiveProgressRatio: objectiveRef.current
              ? objectiveRef.current.itemsCollectedCount / (objectiveRef.current.itemsRequired.length || 1)
              : 0,
            currentZoneId: currentZone.id,
            isSolo: Object.keys(state.players).length <= 1,
            playerDistanceToGhost: Math.hypot(player.posX - state.ghost.posX, player.posZ - state.ghost.posZ),
            activePlayersCount: Object.keys(state.players).length,
            isChasing: state.ghost.isHunting,
          },
          ghostArchetypeRef.current
        );

        if (encounter) {
          if (encounter.scareType === 'GROUND_CRAWL') {
            rendererRef.current?.setGhostPosture('HORIZONTAL_CRAWL');
          } else if (encounter.scareType === 'CEILING_INVERTED') {
            rendererRef.current?.setGhostPosture('INVERTED_CEILING_HANG');
          } else if (encounter.scareType === 'WINDOW_WATCHER') {
            rendererRef.current?.setGhostPosture('TALL_WATCHER');
          } else if (encounter.scareType === 'CHASE_START') {
            rendererRef.current?.setGhostPosture('HUNCHED_SPRINTER');
          } else {
            rendererRef.current?.setGhostPosture('STANDING_SLENDER');
          }

          if (encounter.triggersChase) {
            matchRef.current!.ghost.isHunting = true;
            matchRef.current!.ghost.isVisible = true;
            audioDirectorRef.current?.playJumpscareSound('CHASE_TRIGGER_HIT', 1.0);
            rendererRef.current?.setChaseEmergency(true);
          } else {
            audioDirectorRef.current?.triggerSilenceWindow(250).then(() => {
              audioDirectorRef.current?.playSpectralScream({ x: player.posX, z: player.posZ }, 0.8);
            });
          }
        }
      }

      // ── 6. 3D Render Loop ──
      const renderer = rendererRef.current;
      if (renderer && player) {
        renderer.updateCamera(player, moving, screenShake);
        renderer.updateGhost(
          state.ghost.posX,
          state.ghost.posZ,
          getEstateGroundHeight(state.ghost.posX, state.ghost.posZ),
          state.ghost.isVisible,
          0
        );
        renderer.render(player.fearLevel);
      }

      // ── 7. Firebase Sync ──
      if (Date.now() - lastSyncRef.current > SYNC_INTERVAL_MS) {
        lastSyncRef.current = Date.now();
        syncPlayerToFirebase(player);
      }

      animFrameId = requestAnimationFrame(gameLoop);
    };

    animFrameId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animFrameId);
  }, [matchState?.matchId, playerId, isHost, screenShake, isSprintingMobile, handleInteract]);

  // ─── Firebase Sync Functions ─────────────────────────────────────────────────

  const syncPlayerToFirebase = useCallback((player: HauntingPlayerState) => {
    const firebase = getSharedFirebase();
    if (!firebase || !room) return;
    const { db, ref, update } = firebase;

    update(
      ref(db, `rooms/${room.roomId}/gameSpecificState/haunting/players/${player.playerId}`),
      cleanFirebasePayload({
        posX: Math.round(player.posX * 100) / 100,
        posZ: Math.round(player.posZ * 100) / 100,
        posY: Math.round((player.posY || 0) * 100) / 100,
        rotY: Math.round(player.rotY * 100) / 100,
        fearLevel: player.fearLevel,
        isAlive: player.isAlive,
        isDowned: player.isDowned,
        flashlightOn: player.flashlightOn,
        currentRoomId: player.currentRoomId,
        lastSyncAt: Date.now(),
      })
    ).catch(() => {});
  }, [room?.roomId]);

  const syncMatchToFirebase = useCallback((state: HauntingMatchState) => {
    const firebase = getSharedFirebase();
    if (!firebase || !room) return;
    const { db, ref, update } = firebase;

    update(
      ref(db, `rooms/${room.roomId}/gameSpecificState/haunting/matchState`),
      cleanFirebasePayload({
        status: state.status,
        ghostPosX: state.ghost.posX,
        ghostPosZ: state.ghost.posZ,
        ghostIsHunting: state.ghost.isHunting,
        ghostIsVisible: state.ghost.isVisible,
      })
    ).catch(() => {});
  }, [room?.roomId]);

  // ─── Volume Controls ─────────────────────────────────────────────────────────

  const handleVolumeChange = (m: number, amb: number, sfx: number, gh: number, jmp: number) => {
    setMasterVol(m);
    setAmbientVol(amb);
    setSfxVol(sfx);
    setGhostVol(gh);
    setJumpscareVol(jmp);

    audioDirectorRef.current?.setVolumes(m, amb, sfx, gh, jmp);

    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEY,
        JSON.stringify({ master: m, ambient: amb, sfx, ghost: gh, jumpscare: jmp })
      );
    } catch {}
  };

  const handleStartGame = () => {
    if (!isHost || !matchRef.current) return;
    matchRef.current.status = 'EXPLORING';
    setMatchState({ ...matchRef.current });
    syncMatchToFirebase(matchRef.current);
    audioDirectorRef.current?.init();
  };

  const handleLeave = async () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    await useRoomStore.getState().leaveRoom();
    navigate('/');
  };

  // ─── Debug Functions ─────────────────────────────────────────────────────────

  const handleDebugSpawnGhost = () => {
    if (!matchRef.current || !localPlayerRef.current) return;
    const p = localPlayerRef.current;
    const spawnX = p.posX - Math.sin(p.rotY) * 3.5;
    const spawnZ = p.posZ - Math.cos(p.rotY) * 3.5;

    matchRef.current.ghost = {
      ...matchRef.current.ghost,
      posX: spawnX,
      posZ: spawnZ,
      isVisible: true,
    };
    setMatchState({ ...matchRef.current });
    audioDirectorRef.current?.playEerieWhisper({ x: spawnX, z: spawnZ });
  };

  const handleDebugTriggerScare = () => {
    if (!localPlayerRef.current) return;
    audioDirectorRef.current?.playJumpscareSound('SHRIEK_HIGH', jumpscareVol);
    rendererRef.current?.trigger3DJumpscareVisual(
      { x: localPlayerRef.current.posX + 2, z: localPlayerRef.current.posZ + 2 },
      { x: localPlayerRef.current.posX, z: localPlayerRef.current.posZ },
      jumpscareVol
    );
  };

  const handleDebugTriggerChase = () => {
    if (!matchRef.current) return;
    matchRef.current.ghost.isHunting = true;
    matchRef.current.ghost.isVisible = true;
    setMatchState({ ...matchRef.current });
    audioDirectorRef.current?.playJumpscareSound('CHASE_TRIGGER_HIT', 1.0);
    rendererRef.current?.setChaseEmergency(true);
  };

  if (!room || !playerId || !matchState) {
    return (
      <div className="flex items-center justify-center min-h-[70vh] bg-black text-white text-center">
        <div className="text-4xl mb-2 animate-bounce">👻</div>
        <p className="font-bold text-sm text-slate-400">กำลังโหลด THE HAUNTING 4.0...</p>
      </div>
    );
  }

  const currentZone = localPlayer
    ? findEstateZone(localPlayer.posX, localPlayer.posZ, localPlayer.posY || 0)
    : ESTATE_ZONES.zone_grand_foyer;

  return (
    <div
      className="fixed inset-0 w-screen h-[100dvh] max-h-[100dvh] bg-black overflow-hidden select-none touch-none z-40"
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {/* 3D Scene Canvas Container */}
      <div ref={canvasContainerRef} className="absolute inset-0 cursor-crosshair z-0" />

      {/* ── HUD OVERLAY ── */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {/* Lobby Start Screen */}
        {matchState.status === 'WAITING' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/85 pointer-events-auto p-4">
            <div className="text-center max-w-sm p-6 bg-slate-900/95 rounded-3xl border border-purple-900 shadow-2xl">
              <div className="text-6xl mb-3 animate-pulse">🏚️</div>
              <h1 className="text-3xl font-black text-white mb-1 tracking-wider">THE HAUNTING 4.0</h1>
              <p className="text-purple-400 text-xs font-bold mb-3">REAL-DEVICE HORROR & GAMEPLAY CERTIFIED</p>

              {objectiveState && (
                <div className="bg-purple-950/40 border border-purple-800/60 p-3 rounded-2xl mb-4 text-left">
                  <div className="text-[11px] font-bold text-purple-300 mb-1">{objectiveState.title}</div>
                  <div className="text-[10px] text-slate-400 leading-tight">{objectiveState.description}</div>
                </div>
              )}

              <div className="flex gap-2 mb-3">
                <button
                  onClick={toggleFullscreen}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  ⛶ {isFullscreen ? 'ออกจากเต็มจอ' : 'เปิดเต็มหน้าจอ'}
                </button>
              </div>

              {isHost ? (
                <button
                  onClick={handleStartGame}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3.5 rounded-2xl text-base shadow-lg shadow-purple-600/40 transform hover:scale-105 transition-all"
                >
                  🏚️ เริ่มการสำรวจคฤหาสน์
                </button>
              ) : (
                <p className="text-purple-400 font-bold text-sm animate-pulse">รอ Host เริ่มการสำรวจ...</p>
              )}
            </div>
          </div>
        )}

        {/* Top Objective Bar */}
        {matchState.status !== 'WAITING' && objectiveState && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-3">
            <div className="bg-black/80 border border-slate-700 px-4 py-1.5 rounded-full flex items-center gap-3 shadow-lg">
              <span className="text-xs font-bold text-yellow-400">
                {objectiveState.title}: {objectiveState.itemsCollectedCount}/{objectiveState.itemsRequired.length}
              </span>
              <span className="text-slate-500">|</span>
              <span className={`text-xs font-bold ${objectiveState.escapeUnlocked ? 'text-emerald-400 animate-pulse' : 'text-slate-400'}`}>
                {objectiveState.escapeUnlocked ? `🚪 ${objectiveState.escapeLocationName} เปิดแล้ว!` : '🚪 ทางหนีล็อก'}
              </span>
            </div>

            <div className="bg-black/70 px-3 py-1.5 rounded-full text-white text-xs font-medium border border-slate-800">
              {currentZone.name}
            </div>
          </div>
        )}

        {/* Left Gauges: Flashlight & Battery */}
        {matchState.status !== 'WAITING' && localPlayer && (
          <div className="absolute left-4 top-14 flex flex-col gap-2">
            <div className="bg-black/80 border border-slate-800 rounded-2xl p-2.5 w-36 shadow-lg">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-300 mb-1">
                <span>🔦 แบตเตอรี่ (F)</span>
                <span className="text-yellow-400 font-mono">{Math.round(localPlayer.flashlightBattery)}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-yellow-400 rounded-full transition-all"
                  style={{ width: `${localPlayer.flashlightBattery}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ── MOBILE CONTROLS: VIRTUAL JOYSTICK & LARGE ACTION BUTTONS ── */}
        {matchState.status === 'EXPLORING' && (
          <>
            {joystickVisual.active && (
              <div
                className="absolute pointer-events-none -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-white/20 bg-black/40 backdrop-blur-sm z-20 flex items-center justify-center"
                style={{ left: joystickVisual.originX, top: joystickVisual.originY }}
              >
                <div
                  className="w-12 h-12 rounded-full bg-purple-500/80 shadow-lg"
                  style={{
                    transform: `translate(${joystickVisual.x - joystickVisual.originX}px, ${joystickVisual.y - joystickVisual.originY}px)`,
                  }}
                />
              </div>
            )}

            <div className="absolute bottom-5 right-6 flex items-center gap-3 pointer-events-auto z-20">
              <button
                onClick={handleInteract}
                className="w-16 h-16 bg-yellow-500 hover:bg-yellow-400 border-2 border-white text-black rounded-2xl flex flex-col items-center justify-center font-black text-xs shadow-2xl active:scale-90"
              >
                <span className="text-xl">🔍</span>
                <span className="text-[9px]">สำรวจ</span>
              </button>

              <button
                onClick={() => setIsSprintingMobile((prev) => !prev)}
                className={`w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-bold text-xs shadow-xl border ${
                  isSprintingMobile ? 'bg-amber-500 border-white text-black' : 'bg-slate-900/90 border-slate-700 text-white'
                } active:scale-90`}
              >
                <span className="text-lg">🏃</span>
                <span className="text-[9px]">{isSprintingMobile ? 'วิ่ง' : 'เดิน'}</span>
              </button>

              <button
                onClick={() => updateLocalPlayer((p) => ({ ...p, flashlightOn: !p.flashlightOn }))}
                className="w-14 h-14 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white rounded-2xl flex flex-col items-center justify-center shadow-xl active:scale-90"
              >
                <span className="text-lg">🔦</span>
                <span className="text-[9px]">ไฟฉาย</span>
              </button>

              <button
                onClick={toggleFullscreen}
                className="w-12 h-12 bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-white rounded-2xl flex items-center justify-center text-lg active:scale-90"
              >
                ⛶
              </button>

              <button
                onClick={() => setShowSettings(true)}
                className="w-12 h-12 bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-white rounded-2xl flex items-center justify-center text-lg active:scale-90"
              >
                ⚙️
              </button>
            </div>
          </>
        )}

        {/* Debug Console (?test=true) with Teleport & Boundary Controls */}
        {isDebugTest && audioDirectorRef.current && (
          <div className="absolute left-4 bottom-4 bg-black/90 border border-purple-500 text-[10px] font-mono text-purple-300 p-3 rounded-xl max-w-xs space-y-1.5 pointer-events-auto max-h-[50vh] overflow-y-auto">
            <div className="font-bold text-white mb-1">🎧 DEBUG CONSOLE 4.3</div>
            <div>ARCHETYPE: <span className="text-yellow-400">{activeGhostArchetype}</span></div>
            <div>ZONE: {currentZone.name} ({currentZone.category})</div>
            <div>FLOOR: {currentZone.bounds.floorLevel === 1 ? 'UPPER_FLOOR (3.6m)' : currentZone.bounds.floorLevel === -1 ? 'BASEMENT (-3.5m)' : 'GROUND_FLOOR (0.0m)'}</div>
            <div>POS: {localPlayer ? `${localPlayer.posX.toFixed(1)}, ${localPlayer.posZ.toFixed(1)} (y: ${(localPlayer.posY || 0).toFixed(2)})` : ''}</div>
            {localPlayer && localPlayer.posX >= -1.8 && localPlayer.posX <= 1.8 && localPlayer.posZ >= 2.4 && localPlayer.posZ <= 6.2 && (
              <div className="bg-purple-950/60 p-1 rounded border border-purple-600 text-[9px] text-purple-200">
                🪜 STAIR TRAVERSAL: {Math.round(Math.max(0, Math.min(1, (localPlayer.posZ - 2.5) / 3.5)) * 100)}% | STAIR Y: {getEstateGroundHeight(localPlayer.posX, localPlayer.posZ, currentZone.bounds.floorLevel, localPlayer.posY || 0).toFixed(2)}m
              </div>
            )}

            <div className="font-bold text-white pt-1">🌐 WORLD BOUNDARY</div>
            <button
              onClick={handleToggleWorldBounds}
              className={`w-full py-1 rounded font-bold text-[9px] ${
                showWorldBounds ? 'bg-emerald-700 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {showWorldBounds ? 'HIDE WORLD BOUNDS' : 'SHOW WORLD BOUNDS'}
            </button>

            <div className="font-bold text-white pt-1">🚀 TELEPORT TO AREA</div>
            <div className="grid grid-cols-3 gap-1">
              <button onClick={() => handleTeleport(0, -24, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">⛩️ FRONT</button>
              <button onClick={() => handleTeleport(0, 0, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🏛️ FOYER</button>
              <button onClick={() => handleTeleport(-15, 0, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🎹 LIVING</button>
              <button onClick={() => handleTeleport(15, 0, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🍷 DINING</button>
              <button onClick={() => handleTeleport(15, 12, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🔪 KITCHEN</button>
              <button onClick={() => handleTeleport(-15, 12, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">📚 STUDY</button>
              <button onClick={() => handleTeleport(0, 2, 3.6)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🖼️ UPSTAIRS</button>
              <button onClick={() => handleTeleport(-15, 2, 3.6)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🛏️ MASTER</button>
              <button onClick={() => handleTeleport(-15, 12, 3.6)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🎠 CHILD</button>
              <button onClick={() => handleTeleport(15, 12, 3.6)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🛁 BATH</button>
              <button onClick={() => handleTeleport(-2, 14, -3.5)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">⚡ CELLAR</button>
              <button onClick={() => handleTeleport(0, 26, 0)} className="bg-slate-800 hover:bg-slate-700 text-[8px] p-1 rounded text-white font-bold">🚪 BACKYARD</button>
            </div>

            <div className="font-bold text-white pt-1">👻 HORROR TRIGGERS</div>
            <div className="grid grid-cols-2 gap-1">
              <button onClick={handleDebugSpawnGhost} className="bg-purple-800 hover:bg-purple-700 text-[9px] px-2 py-1 rounded text-white font-bold">TEST GHOST</button>
              <button onClick={handleDebugTriggerScare} className="bg-red-800 hover:bg-red-700 text-[9px] px-2 py-1 rounded text-white font-bold">JUMPSCARE</button>
              <button onClick={handleDebugTriggerChase} className="bg-orange-800 hover:bg-orange-700 text-[9px] px-2 py-1 rounded text-white font-bold">CHASE</button>
              <button onClick={() => audioDirectorRef.current?.playTestAudio()} className="bg-emerald-800 hover:bg-emerald-700 text-[9px] px-2 py-1 rounded text-white font-bold">TEST AUDIO</button>
            </div>
          </div>
        )}

        {/* Victory Screen */}
        {matchState.status === 'ESCAPED' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/90 pointer-events-auto p-4">
            <div className="text-center p-8 bg-slate-900 border border-emerald-500 rounded-3xl max-w-md">
              <div className="text-6xl mb-3">🎉</div>
              <h1 className="text-3xl font-black text-emerald-400 mb-2">หนีรอดสำเร็จ!</h1>
              <p className="text-slate-300 text-sm mb-6">คุณสามารถทำภารกิจและหนีรอดออกจากคฤหาสน์ร้างได้สำเร็จ!</p>
              <button onClick={handleLeave} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl text-sm">
                🚪 ออกสู่ล็อบบี้
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5-CHANNEL AUDIO & CONTROLS SETTINGS MODAL ── */}
      {showSettings && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50 pointer-events-auto p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-sm w-full text-white space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-base flex items-center gap-1.5">
                <span>🔊</span> การตั้งค่าเสียง & ควบคุม 3.2
              </h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                  <span>🔊 เสียงหลัก (Master)</span>
                  <span className="font-mono text-purple-400">{Math.round(masterVol * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05" value={masterVol}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value), ambientVol, sfxVol, ghostVol, jumpscareVol)}
                  className="w-full accent-purple-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                  <span>🎵 บรรยากาศ (Ambient)</span>
                  <span className="font-mono text-purple-400">{Math.round(ambientVol * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05" value={ambientVol}
                  onChange={(e) => handleVolumeChange(masterVol, parseFloat(e.target.value), sfxVol, ghostVol, jumpscareVol)}
                  className="w-full accent-purple-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                  <span>🔉 เอฟเฟกต์ (SFX)</span>
                  <span className="font-mono text-purple-400">{Math.round(sfxVol * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05" value={sfxVol}
                  onChange={(e) => handleVolumeChange(masterVol, ambientVol, parseFloat(e.target.value), ghostVol, jumpscareVol)}
                  className="w-full accent-purple-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                  <span>👻 เสียงผี (Ghost Vocals)</span>
                  <span className="font-mono text-purple-400">{Math.round(ghostVol * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05" value={ghostVol}
                  onChange={(e) => handleVolumeChange(masterVol, ambientVol, sfxVol, parseFloat(e.target.value), jumpscareVol)}
                  className="w-full accent-purple-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                  <span>😱 Jumpscare Intensity</span>
                  <span className="font-mono text-purple-400">{Math.round(jumpscareVol * 100)}%</span>
                </div>
                <input
                  type="range" min="0" max="1" step="0.05" value={jumpscareVol}
                  onChange={(e) => handleVolumeChange(masterVol, ambientVol, sfxVol, ghostVol, parseFloat(e.target.value))}
                  className="w-full accent-purple-500"
                />
              </div>
            </div>

            <div className="border-t border-slate-800 pt-2 space-y-2">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-0.5">
                  <span>🎯 ความไวเมาส์/สัมผัส</span>
                  <span className="font-mono text-purple-400">{sensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range" min="0.3" max="2.5" step="0.1" value={sensitivity}
                  onChange={(e) => setSensitivity(parseFloat(e.target.value))}
                  className="w-full accent-purple-500"
                />
              </div>
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="w-full bg-purple-600 hover:bg-purple-700 py-2.5 rounded-xl text-xs font-bold mt-2"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
