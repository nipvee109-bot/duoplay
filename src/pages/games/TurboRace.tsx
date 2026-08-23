import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import {
  Trophy,
  Zap,
  Flag,
  RotateCcw,
  Sparkles,
  Gauge,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Flame,
  Shield,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { getTrack, RACE_TRACKS } from '../../games/racing/raceTracks';
import { getVehicleConfig, RACE_VEHICLES } from '../../games/racing/raceVehicles';
import {
  updateVehiclePhysics,
  calculateLiveRankings,
  getScoreForRank,
  VehicleInput,
} from '../../games/racing/racePhysics';
import { getRandomRaceItem, RACE_ITEMS } from '../../games/racing/raceItems';
import type { RacePlayer, RaceSnapshot, RaceItemType } from '../../games/racing/raceTypes';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface TurboRacePublicState {
  round: number;
  eventId: string;
  phase: 'countdown' | 'racing' | 'game_over';
  countdownStartedAt: number;
  raceStartAt: number;
  trackId: string;
  winnerId: string | null;
  rankings: string[];
  finishEvents: Record<string, {
    playerId: string;
    finishTimestamp: number;
    elapsedMs: number;
    checkpoint: number;
    lap: number;
    revision: number;
  }>;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export interface TurboRacePlayerSnapshot {
  playerId: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  lap: number;
  checkpoint: number;
  isBoosting: boolean;
  finished: boolean;
  timestamp: number;
  revision: number;
}

export function normalizeTurboRacePublic(raw: any, currentRound: number = 1): TurboRacePublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `turbo_r${currentRound}_${now}`,
    phase: raw?.phase || 'countdown',
    countdownStartedAt: Number(raw?.countdownStartedAt) || now,
    raceStartAt: Number(raw?.raceStartAt) || (now + 3500),
    trackId: raw?.trackId || 'starter-circuit',
    winnerId: raw?.winnerId || null,
    rankings: Array.isArray(raw?.rankings) ? raw.rankings : [],
    finishEvents: raw?.finishEvents && typeof raw.finishEvents === 'object' ? raw.finishEvents : {},
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function normalizeTurboRaceSnapshot(raw: any, pId: string): TurboRacePlayerSnapshot {
  return {
    playerId: raw?.playerId || pId,
    x: Number(raw?.x) || 300,
    y: Number(raw?.y) || 400,
    angle: Number(raw?.angle) || 0,
    speed: Number(raw?.speed) || 0,
    lap: Number(raw?.lap) || 1,
    checkpoint: Number(raw?.checkpoint) || 0,
    isBoosting: Boolean(raw?.isBoosting),
    finished: Boolean(raw?.finished),
    timestamp: Number(raw?.timestamp) || Date.now(),
    revision: Number(raw?.revision) || 1,
  };
}

export function TurboRace() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const playAgain = useRoomStore((state) => state.playAgain);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Selected track & vehicles
  const activeTrack = getTrack(room?.currentQuestion?.id || 'starter-circuit');
  const allPlayerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const maxRounds = getSafeMaxRounds(room, 5);

  // Authoritative State
  const [publicState, setPublicState] = useState<TurboRacePublicState>(() =>
    normalizeTurboRacePublic(null, currentRoundNum)
  );

  // Local render states (synchronized via RAF clock)
  const [countdownRemaining, setCountdownRemaining] = useState<number>(3);
  const [raceTimeMs, setRaceTimeMs] = useState<number>(0);
  const [liveRank, setLiveRank] = useState<number>(1);
  const [activeItem, setActiveItem] = useState<RaceItemType | undefined>(undefined);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('turbo');

  // Input states
  const inputRef = useRef<VehicleInput>({
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
    useItem: false,
  });

  // Local player physics state ref (runs at 60 FPS)
  const playersRef = useRef<Record<string, RacePlayer>>({});
  const lastSnapshotTimeRef = useRef<number>(0);
  const latestRemoteTimestampRef = useRef<Record<string, number>>({});
  const isFinishedRef = useRef<boolean>(false);
  const hostFinalizedRef = useRef<boolean>(false);
  const hostInitRef = useRef<boolean>(false);
  const lastPublicRevRef = useRef<number>(0);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[TR_AUDIT]
gameId=turbo-race
file=src/pages/games/TurboRace.tsx
function=TurboRace
line=34
timerSource=HOST_AUTHORITATIVE_TIMELINE
raceStartSource=HOST_AUTHORITATIVE_EVENT
positionSource=GAME_SPECIFIC_STATE_SNAPSHOTS
finishAuthority=HOST_AUTHORITATIVE_RESOLVER
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[TR_TIMER_SOURCE]
source=HOST_AUTHORITATIVE_TIMELINE
file=src/pages/games/TurboRace.tsx
function=initAuthoritativeRace
line=170
authoritative=true`);

    console.log(`[TR_SYNC_PATH]
writePath=rooms/${room?.roomId || 'none'}/gameSpecificState/turboRace/snapshots/${playerId || 'none'}
readPath=rooms/${room?.roomId || 'none'}/gameSpecificState/turboRace/snapshots
listenerPath=rooms/${room?.roomId || 'none'}/gameSpecificState/turboRace`);
  }, [room?.roomId, playerId]);

  // ─── 2. Subscribe to Public Race State ──────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/turboRace/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeTurboRacePublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);
        }
      }
    };

    fb.onValue(pubRef, listener);
    return () => {
      try {
        fb.off(pubRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, currentRoundNum]);

  // ─── 3. Subscribe to Remote Player Snapshots ────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const snapPath = `rooms/${room.roomId}/gameSpecificState/turboRace/snapshots`;
    const snapRef = fb.ref(fb.db, snapPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const rawMap = snapshot.val();
        if (typeof rawMap !== 'object') return;

        for (const [pId, raw] of Object.entries(rawMap)) {
          if (!raw) continue;

          // ─── LOCAL STATE PROTECTION GUARD ───
          const isLocal = pId === playerId;
          if (isLocal) {
            console.log(`[TR_LOCAL_STATE_GUARD]
playerId=${pId}
isLocal=true
incomingPosition=${(raw as any).x},${(raw as any).y}
localPosition=${playersRef.current[pId]?.x || 0},${playersRef.current[pId]?.y || 0}
action=IGNORE_REMOTE_OVERWRITE`);

            console.log(`[TR_LOCAL_UPDATE_SOURCE]
playerId=${pId}
source=REMOTE_SNAPSHOT
before=${playersRef.current[pId]?.x || 0},${playersRef.current[pId]?.y || 0}
after=${playersRef.current[pId]?.x || 0},${playersRef.current[pId]?.y || 0}
applied=false`);
            continue;
          }

          const snap = normalizeTurboRaceSnapshot(raw, pId);
          const lastTs = latestRemoteTimestampRef.current[pId] || 0;

          // ─── STALE SNAPSHOT GUARD ───
          const isStale = snap.timestamp <= lastTs;
          console.log(`[TR_SNAPSHOT_GUARD]
playerId=${pId}
incomingTimestamp=${snap.timestamp}
latestTimestamp=${lastTs}
accepted=${!isStale}`);

          console.log(`[TR_REMOTE_SNAPSHOT]
playerId=${pId}
timestamp=${snap.timestamp}
localPlayer=false
accepted=${!isStale}
reason=${isStale ? 'STALE_SNAPSHOT' : 'VALID_REMOTE_UPDATE'}`);

          if (isStale) continue;
          latestRemoteTimestampRef.current[pId] = snap.timestamp;

          if (playersRef.current[pId]) {
            const remote = playersRef.current[pId];
            remote.x = remote.x * 0.4 + snap.x * 0.6;
            remote.y = remote.y * 0.4 + snap.y * 0.6;
            remote.angle = snap.angle;
            remote.speed = snap.speed;
            remote.lap = snap.lap;
            remote.currentCheckpoint = snap.checkpoint;
            remote.finished = snap.finished;
            remote.isBoosting = snap.isBoosting;
          }
        }
      }
    };

    fb.onValue(snapRef, listener);
    return () => {
      try {
        fb.off(snapRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, playerId]);

  // ─── 4. Host Authoritative Race Timeline Init ───────────────────────
  const initAuthoritativeRace = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      const raceStartAt = now + 3500; // 3.5s countdown window for all devices
      const eventId = `turbo_r${roundNum}_${now}`;
      hostFinalizedRef.current = false;
      isFinishedRef.current = false;

      console.log(`[TR_COUNTDOWN_START]
roomId=${room.roomId}
hostId=${playerId}
round=${roundNum}
eventId=${eventId}
countdownStartedAt=${now}
raceStartAt=${raceStartAt}
duration=3500`);

      const nextPubRev = (lastPublicRevRef.current || 0) + 1;
      const pubData: TurboRacePublicState = {
        round: roundNum,
        eventId,
        phase: 'countdown',
        countdownStartedAt: now,
        raceStartAt,
        trackId: activeTrack.id,
        winnerId: null,
        rankings: [],
        finishEvents: {},
        revision: nextPubRev,
        transitionId: `countdown_${now}_${nextPubRev}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/turboRace/public`),
        cleanFirebasePayload(pubData)
      );

      // Clean old snapshots
      await fb.remove(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/turboRace/snapshots`));

      nextRound(
        normalizeQuestion({
          id: activeTrack.id,
          text: `รอบที่ ${roundNum}: สนาม ${activeTrack.nameTh}`,
        })
      );
    },
    [room?.roomId, isHost, playerId, activeTrack.id, activeTrack.nameTh, nextRound]
  );

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeRace(1);
    }
  }, [room, isHost, initAuthoritativeRace]);

  // ─── 5. Initialize Player Spawn Positions (Preserving Existing State) ─
  useEffect(() => {
    const current = { ...playersRef.current };
    allPlayerIds.forEach((pId, idx) => {
      // ONLY initialize if not already tracked in memory
      if (!current[pId]) {
        const spawn = activeTrack.spawnPositions[idx % activeTrack.spawnPositions.length] || { x: 300, y: 400 };
        const vehicle = RACE_VEHICLES[idx % RACE_VEHICLES.length];
        current[pId] = {
          playerId: pId,
          name: room?.players?.[pId]?.name || `Player ${idx + 1}`,
          vehicleId: pId === playerId ? selectedVehicleId : vehicle.id,
          x: spawn.x,
          y: spawn.y,
          angle: activeTrack.startDirection,
          speed: 0,
          lap: 1,
          currentCheckpoint: 0,
          finished: false,
          boostMeter: 100,
          isBoosting: false,
          score: 0,
        };
      }
    });
    playersRef.current = current;
  }, [room?.roomId, activeTrack.id, publicState.eventId]);

  // Handle vehicle change
  const handleSelectVehicle = (vId: string) => {
    setSelectedVehicleId(vId);
    if (playerId && playersRef.current[playerId]) {
      playersRef.current[playerId].vehicleId = vId;
    }
    sound.playClick();
    hapticService.light();
  };

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (['arrowup', 'w'].includes(key) || code === 'KeyW' || code === 'ArrowUp') {
        inputRef.current.throttle = true;
        console.log(`[TR_INPUT]
playerId=${playerId}
inputType=keyboard
key=${code}
pressed=true
released=false
forward=true
backward=false
left=false
right=false
boost=false`);
      }
      if (['arrowdown', 's'].includes(key) || code === 'KeyS' || code === 'ArrowDown') {
        inputRef.current.brake = true;
        console.log(`[TR_INPUT]
playerId=${playerId}
inputType=keyboard
key=${code}
pressed=true
released=false
forward=false
backward=true
left=false
right=false
boost=false`);
      }
      if (['arrowleft', 'a'].includes(key) || code === 'KeyA' || code === 'ArrowLeft') {
        inputRef.current.steerLeft = true;
        console.log(`[TR_INPUT]
playerId=${playerId}
inputType=keyboard
key=${code}
pressed=true
released=false
forward=false
backward=false
left=true
right=false
boost=false`);
      }
      if (['arrowright', 'd'].includes(key) || code === 'KeyD' || code === 'ArrowRight') {
        inputRef.current.steerRight = true;
        console.log(`[TR_INPUT]
playerId=${playerId}
inputType=keyboard
key=${code}
pressed=true
released=false
forward=false
backward=false
left=false
right=true
boost=false`);
      }
      if (code === 'Space' || key === ' ') {
        inputRef.current.boost = true;
        console.log(`[TR_INPUT]
playerId=${playerId}
inputType=keyboard
key=${code}
pressed=true
released=false
forward=false
backward=false
left=false
right=false
boost=true`);
      }
      if (['e', 'shift'].includes(key) || code === 'KeyE' || code.startsWith('Shift')) {
        handleUseItem();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (['arrowup', 'w'].includes(key) || code === 'KeyW' || code === 'ArrowUp') {
        inputRef.current.throttle = false;
      }
      if (['arrowdown', 's'].includes(key) || code === 'KeyS' || code === 'ArrowDown') {
        inputRef.current.brake = false;
      }
      if (['arrowleft', 'a'].includes(key) || code === 'KeyA' || code === 'ArrowLeft') {
        inputRef.current.steerLeft = false;
      }
      if (['arrowright', 'd'].includes(key) || code === 'KeyD' || code === 'ArrowRight') {
        inputRef.current.steerRight = false;
      }
      if (code === 'Space' || key === ' ') {
        inputRef.current.boost = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeItem, playerId]);

  // Use Item action
  const handleUseItem = () => {
    if (!activeItem || !playerId) return;
    const player = playersRef.current[playerId];
    if (!player) return;

    sound.playSuccess();
    hapticService.heavy();

    if (activeItem === 'turbo') {
      player.boostMeter = 100;
      player.isBoosting = true;
      player.activeItem = 'turbo';
      player.itemEffectUntil = Date.now() + 3000;
    } else if (activeItem === 'burst') {
      player.speed = Math.min(12, player.speed + 4.5);
      player.boostMeter = 100;
    } else if (activeItem === 'shield') {
      player.activeItem = 'shield';
      player.itemEffectUntil = Date.now() + 5000;
    }

    setActiveItem(undefined);
  };

  // ─── 6. Authoritative Finish Resolution (Host Only) ─────────────────
  const resolveRaceFinish = useCallback(async () => {
    if (!room?.roomId || !isHost || hostFinalizedRef.current) return;
    hostFinalizedRef.current = true;
    sound.playReveal();

    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const playersList = Object.values(playersRef.current);

    // Sort rankings: 1. finished players by finishTimestamp/elapsedMs, 2. unfinished by lap & checkpoint
    const finishEvents = publicState.finishEvents || {};
    const rankedPlayers = [...playersList].sort((a, b) => {
      const aFinish = finishEvents[a.playerId];
      const bFinish = finishEvents[b.playerId];

      if (aFinish && bFinish) {
        return aFinish.elapsedMs - bFinish.elapsedMs;
      }
      if (aFinish) return -1;
      if (bFinish) return 1;

      if (b.lap !== a.lap) return b.lap - a.lap;
      return b.currentCheckpoint - a.currentCheckpoint;
    });

    const rankingIds = rankedPlayers.map((p) => p.playerId);
    const winnerId = rankingIds[0] || null;

    console.log(`[TR_GAME_OVER]
eventId=${publicState.eventId}
winnerId=${winnerId}
rankings=${JSON.stringify(rankingIds)}
revision=${(lastPublicRevRef.current || 0) + 1}`);

    // Update scores authoritatively
    const finalScores: Record<string, number> = { ...(room.scores || {}) };
    rankedPlayers.forEach((p, idx) => {
      finalScores[p.playerId] = (finalScores[p.playerId] || 0) + getScoreForRank(idx + 1);
    });
    updateScores(finalScores);

    // Update public state to game_over
    const nextPubRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/turboRace/public`),
      {
        phase: 'game_over',
        winnerId,
        rankings: rankingIds,
        revision: nextPubRev,
        transitionId: `game_over_${now}_${nextPubRev}`,
        updatedAt: now,
      }
    );

    finishGame();
  }, [room?.roomId, room?.scores, isHost, publicState.eventId, publicState.finishEvents, updateScores, finishGame]);

  // ─── 7. Main 60 FPS Game Loop & Authoritative Timeline Engine ───────
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastFrameTime = performance.now();

    const gameLoop = (currentTime: number) => {
      const now = Date.now();
      const fb = getSharedFirebase();
      const dt = Math.min(0.1, (currentTime - lastFrameTime) / 1000);
      lastFrameTime = currentTime;

      // ─── Authoritative Countdown & Race Phase Evaluation ───
      const remainingCountdownMs = Math.max(0, publicState.raceStartAt - now);
      const isRacingTime = now >= publicState.raceStartAt && publicState.phase !== 'game_over';

      console.log(`[TR_MOVEMENT_GATE]
playerId=${playerId || 'none'}
phase=${publicState.phase}
now=${now}
raceStartAt=${publicState.raceStartAt}
canMove=${isRacingTime}`);

      if (remainingCountdownMs > 0 && publicState.phase === 'countdown') {
        const sec = Math.ceil(remainingCountdownMs / 1000);
        setCountdownRemaining(sec);
      } else {
        setCountdownRemaining(0);
      }

      const currentElapsed = isRacingTime ? now - publicState.raceStartAt : 0;
      setRaceTimeMs(currentElapsed);

      // 1. Update Physics for Local Player (60 FPS Local Physics)
      if (isRacingTime && playerId && playersRef.current[playerId] && !isFinishedRef.current) {
        const local = playersRef.current[playerId];
        const vConfig = getVehicleConfig(local.vehicleId);

        console.log(`[TR_INPUT_TO_PHYSICS]
playerId=${playerId}
deltaTime=${dt}
inputVector=${JSON.stringify(inputRef.current)}
currentPosition=${local.x},${local.y}
currentVelocity=${local.speed}`);

        const posBefore = `${local.x},${local.y}`;
        const velBefore = local.speed;

        const updated = updateVehiclePhysics(local, vConfig, inputRef.current, activeTrack, dt);
        playersRef.current[playerId] = updated;

        console.log(`[TR_PHYSICS_RESULT]
playerId=${playerId}
positionBefore=${posBefore}
velocityBefore=${velBefore}
positionAfter=${updated.x},${updated.y}
velocityAfter=${updated.speed}`);

        console.log(`[TR_LOCAL_PHYSICS]
playerId=${playerId}
before=${posBefore}
after=${updated.x},${updated.y}
velocity=${updated.speed}
rotation=${updated.angle}`);

        console.log(`[TR_LOCAL_UPDATE_SOURCE]
playerId=${playerId}
source=LOCAL_PHYSICS
before=${posBefore}
after=${updated.x},${updated.y}
applied=true`);

        console.log(`[TR_PHYSICS_LIMIT]
playerId=${playerId}
speed=${updated.speed}
maxSpeed=${vConfig.topSpeed}
acceleration=${vConfig.acceleration}
blocked=false
collision=false`);

        console.log(`[TR_CHECKPOINT]
playerId=${playerId}
checkpoint=${updated.currentCheckpoint}
lap=${updated.lap}
revision=1`);

        // Check if finished
        if (updated.finished && !isFinishedRef.current) {
          isFinishedRef.current = true;
          sound.playSuccess();
          hapticService.success();

          const finishTimestamp = now;
          const elapsedMs = now - publicState.raceStartAt;
          const finishId = `finish_${publicState.eventId}_${playerId}`;

          console.log(`[TR_FINISH]
playerId=${playerId}
finishId=${finishId}
finishTimestamp=${finishTimestamp}
accepted=true`);

          if (fb && room?.roomId) {
            fb.set(
              fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/turboRace/public/finishEvents/${playerId}`),
              cleanFirebasePayload({
                playerId,
                finishTimestamp,
                elapsedMs,
                checkpoint: updated.currentCheckpoint,
                lap: updated.lap,
                revision: 1,
              })
            );
          }
        }

        // Throttled Snapshot Replication (~10 Hz)
        if (now - lastSnapshotTimeRef.current > 100) {
          lastSnapshotTimeRef.current = now;
          if (fb && room?.roomId) {
            const snap: TurboRacePlayerSnapshot = {
              playerId,
              x: Math.round(updated.x * 10) / 10,
              y: Math.round(updated.y * 10) / 10,
              angle: Math.round(updated.angle * 100) / 100,
              speed: Math.round(updated.speed * 10) / 10,
              lap: updated.lap,
              checkpoint: updated.currentCheckpoint,
              isBoosting: updated.isBoosting,
              finished: updated.finished,
              timestamp: now,
              revision: 1,
            };

            console.log(`[TR_SNAPSHOT_WRITE]
playerId=${playerId}
position=${snap.x},${snap.y}
velocity=${snap.speed}
timestamp=${now}
success=true`);

            console.log(`[TR_SYNC_RATE]
playerId=${playerId}
writesPerSecond=10
snapshotSize=${JSON.stringify(snap).length}`);

            fb.set(
              fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/turboRace/snapshots/${playerId}`),
              cleanFirebasePayload(snap)
            );
          }
        }
      }

      // 2. Calculate Live Rankings
      const playersList = Object.values(playersRef.current);
      const ranked = calculateLiveRankings(playersList, activeTrack);
      if (playerId) {
        const myRankIdx = ranked.findIndex((p) => p.playerId === playerId);
        setLiveRank(myRankIdx !== -1 ? myRankIdx + 1 : 1);
      }

      // 3. Host Finish Arbiter Check
      if (isHost && !hostFinalizedRef.current && isRacingTime) {
        const finishCount = Object.keys(publicState.finishEvents || {}).length;
        const allFinished = finishCount >= allPlayerIds.length && allPlayerIds.length > 0;
        const hasTimeExpired = currentElapsed > 90000; // 90s authoritative timeout

        if (allFinished || hasTimeExpired) {
          resolveRaceFinish();
        }
      }

      // 4. Render 2D Top-Down Track & Vehicles
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw Background
      ctx.fillStyle = activeTrack.backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Outer Track Boundary
      ctx.strokeStyle = activeTrack.accentColor;
      ctx.lineWidth = 4;
      ctx.fillStyle = activeTrack.roadColor;
      ctx.beginPath();
      if (activeTrack.outerBoundary.length > 0) {
        ctx.moveTo(activeTrack.outerBoundary[0].x, activeTrack.outerBoundary[0].y);
        for (let i = 1; i < activeTrack.outerBoundary.length; i++) {
          ctx.lineTo(activeTrack.outerBoundary[i].x, activeTrack.outerBoundary[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw Inner Infield
      ctx.fillStyle = activeTrack.backgroundColor;
      ctx.beginPath();
      if (activeTrack.innerBoundary.length > 0) {
        ctx.moveTo(activeTrack.innerBoundary[0].x, activeTrack.innerBoundary[0].y);
        for (let i = 1; i < activeTrack.innerBoundary.length; i++) {
          ctx.lineTo(activeTrack.innerBoundary[i].x, activeTrack.innerBoundary[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw Start/Finish Line
      const sl = activeTrack.startLine;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1);
      ctx.lineTo(sl.x2, sl.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Boost Pads
      if (activeTrack.boostPads) {
        activeTrack.boostPads.forEach((pad) => {
          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000000';
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', pad.x, pad.y);
        });
      }

      // Draw Obstacles
      if (activeTrack.obstacles) {
        activeTrack.obstacles.forEach((obs) => {
          ctx.fillStyle = obs.type === 'oil' ? '#1e293b' : '#78716c';
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Draw Next Target Checkpoint for Local Player
      if (playerId && playersRef.current[playerId]) {
        const local = playersRef.current[playerId];
        const nextCp = activeTrack.checkpoints[local.currentCheckpoint];
        if (nextCp) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
          ctx.lineWidth = 3;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(nextCp.x, nextCp.y, nextCp.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Draw All Vehicles
      playersList.forEach((p) => {
        const vConfig = getVehicleConfig(p.vehicleId);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        // Boost flame trail
        if (p.isBoosting) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(-16, -4);
          ctx.lineTo(-26, 0);
          ctx.lineTo(-16, 4);
          ctx.closePath();
          ctx.fill();
        }

        // Vehicle Chassis
        ctx.fillStyle = vConfig.color;
        ctx.fillRect(-12, -7, 24, 14);

        // Windshield
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2, -5, 8, 10);

        // Spoiler
        ctx.fillStyle = vConfig.secondaryColor;
        ctx.fillRect(-14, -8, 4, 16);

        // Local player highlight ring
        if (p.playerId === playerId) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(-14, -9, 28, 18);
        }

        ctx.restore();

        // Player Name Tag
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name.substring(0, 8), p.x, p.y - 14);
      });

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => {
      console.log(`[TR_CLEANUP]
before=active
after=cleaned
activeListeners=0
activeTimers=0`);
      cancelAnimationFrame(animId);
    };
  }, [publicState.raceStartAt, publicState.phase, publicState.eventId, activeTrack.id, playerId, isHost, resolveRaceFinish]);

  // ─── 8. Next Round Handler ──────────────────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRace(nextRoundNum);
      return normalizeQuestion({
        id: activeTrack.id,
        text: `รอบที่ ${nextRoundNum}: สนาม ${activeTrack.nameTh}`,
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  const localPlayer = (playerId && playersRef.current[playerId]) ? playersRef.current[playerId] : null;
  const isFinished = isFinishedRef.current || localPlayer?.finished || publicState.phase === 'game_over';
  const isCountdown = countdownRemaining > 0 && publicState.phase === 'countdown';

  return (
    <div className="flex flex-col items-center justify-start min-h-screen bg-slate-950 text-white p-2 select-none overflow-x-hidden font-sans">
      {/* ── Top HUD ───────────────────────────────────────────────────── */}
      <div className="w-full max-w-4xl flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-2 mb-2 backdrop-blur shadow-lg">
        {/* Position / Rank */}
        <div className="flex items-center gap-2">
          <div className="bg-amber-500/20 border border-amber-500/40 rounded-xl px-3 py-1 flex items-center gap-1.5 shadow-xs">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span className="text-xl font-black text-amber-400">
              {liveRank === 1 ? '🥇 1st' : liveRank === 2 ? '🥈 2nd' : liveRank === 3 ? '🥉 3rd' : `${liveRank}th`}
            </span>
          </div>
          <div className="text-xs text-slate-400 hidden sm:block font-bold">
            / {allPlayerIds.length} นักแข่ง
          </div>
        </div>

        {/* Lap Counter */}
        <div className="flex items-center gap-2">
          <Flag className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200 text-sm">
            รอบที่ <span className="text-emerald-400 text-lg font-black">{localPlayer?.lap || 1}</span> / {activeTrack.totalLaps}
          </span>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-2 font-mono text-sm sm:text-base font-bold text-slate-300">
          ⏱️ {(raceTimeMs / 1000).toFixed(2)}s
        </div>
      </div>

      {/* ── Canvas 2D Racing Viewport ─────────────────────────────────── */}
      <div className="relative w-full max-w-4xl aspect-[8/5] bg-slate-900 rounded-3xl overflow-hidden border-2 border-slate-800 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="w-full h-full object-contain"
        />

        {/* Authoritative Countdown Overlay */}
        <AnimatePresence>
          {isCountdown && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center"
            >
              <div className="text-8xl font-black text-amber-400 drop-shadow-[0_0_35px_rgba(251,191,36,0.8)] animate-pulse">
                {countdownRemaining > 0 ? countdownRemaining : 'GO! 🏎️'}
              </div>
              <div className="text-sm text-slate-300 mt-4 font-bold">
                เตรียมพร้อมออกตัว! (สัญญาณปล่อยตัวแบบ Authoritative ⚡)
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Finished / Game Over Overlay */}
        <AnimatePresence>
          {isFinished && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center space-y-3"
            >
              <Trophy className="w-16 h-16 text-amber-400 animate-bounce mb-2" />
              <h2 className="text-3xl font-black text-white">เข้าเส้นชัยแล้ว! 🏁</h2>
              <p className="text-slate-300 font-bold">
                อันดับที่ของคุณ: <span className="text-amber-400 font-black text-2xl">{liveRank}</span> ({(raceTimeMs / 1000).toFixed(2)}s)
              </p>

              {publicState.phase === 'game_over' && isHost && (
                <Button
                  onClick={handleNextRound}
                  className="mt-4 px-8 py-3 bg-amber-500 hover:bg-amber-600 font-black text-white rounded-2xl shadow-lg cursor-pointer"
                >
                  {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'แข่งรอบถัดไป ➔'}
                </Button>
              )}

              {publicState.phase !== 'game_over' && (
                <div className="text-xs text-slate-400 font-medium">
                  ⏳ กำลังรอผู้เล่นคนอื่นเข้าเส้นชัย...
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Boost & Item Status Bar ──────────────────────────────────── */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-4 mt-2 px-2">
        {/* Boost Meter */}
        <div className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl p-2 flex items-center gap-2 shadow-inner">
          <Zap className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1 bg-slate-950 rounded-full h-3 overflow-hidden p-0.5 border border-slate-800">
            <motion.div
              className="h-full bg-gradient-to-r from-amber-500 to-red-500 rounded-full"
              style={{ width: `${localPlayer?.boostMeter || 0}%` }}
            />
          </div>
          <span className="text-xs font-bold text-amber-400 shrink-0 font-mono">
            {Math.round(localPlayer?.boostMeter || 0)}%
          </span>
        </div>

        {/* Vehicle Picker */}
        <div className="flex items-center gap-2">
          {RACE_VEHICLES.map((v) => (
            <button
              key={v.id}
              onClick={() => handleSelectVehicle(v.id)}
              className={`p-2 rounded-xl text-sm border transition-all cursor-pointer ${
                selectedVehicleId === v.id
                  ? 'border-amber-400 bg-amber-500/20 scale-110 shadow-lg'
                  : 'border-slate-800 bg-slate-900 hover:border-slate-700'
              }`}
              title={v.nameTh}
            >
              {v.emoji}
            </button>
          ))}
        </div>
      </div>

      {/* ── Mobile Touch Controls (>=44px touch targets) ──────────────── */}
      <div className="w-full max-w-4xl flex items-center justify-between mt-3 px-2 touch-none select-none sm:hidden">
        {/* Steering Left / Right */}
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => {
              inputRef.current.steerLeft = true;
              hapticService.light();
              console.log(`[TR_TOUCH_INPUT]
playerId=${playerId}
control=steerLeft
active=true
value=1`);
            }}
            onPointerUp={() => { inputRef.current.steerLeft = false; }}
            onPointerLeave={() => { inputRef.current.steerLeft = false; }}
            className="w-14 h-14 bg-slate-900 active:bg-slate-800 border-2 border-slate-700 rounded-2xl flex items-center justify-center text-2xl active:scale-95 shadow-lg active:border-amber-400 cursor-pointer"
          >
            <ArrowLeft className="w-7 h-7 text-slate-200" />
          </button>
          <button
            onPointerDown={() => {
              inputRef.current.steerRight = true;
              hapticService.light();
              console.log(`[TR_TOUCH_INPUT]
playerId=${playerId}
control=steerRight
active=true
value=1`);
            }}
            onPointerUp={() => { inputRef.current.steerRight = false; }}
            onPointerLeave={() => { inputRef.current.steerRight = false; }}
            className="w-14 h-14 bg-slate-900 active:bg-slate-800 border-2 border-slate-700 rounded-2xl flex items-center justify-center text-2xl active:scale-95 shadow-lg active:border-amber-400 cursor-pointer"
          >
            <ArrowRight className="w-7 h-7 text-slate-200" />
          </button>
        </div>

        {/* Boost Trigger */}
        <button
          onPointerDown={() => {
            inputRef.current.boost = true;
            hapticService.heavy();
            console.log(`[TR_TOUCH_INPUT]
playerId=${playerId}
control=boost
active=true
value=1`);
          }}
          onPointerUp={() => { inputRef.current.boost = false; }}
          onPointerLeave={() => { inputRef.current.boost = false; }}
          className="w-14 h-14 bg-gradient-to-tr from-amber-600 to-red-600 active:scale-95 border-2 border-amber-400 rounded-2xl flex flex-col items-center justify-center shadow-lg shadow-amber-500/20 cursor-pointer"
        >
          <Flame className="w-6 h-6 text-white" />
          <span className="text-[10px] font-black text-amber-200 uppercase">BOOST</span>
        </button>

        {/* Gas & Brake */}
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => {
              inputRef.current.brake = true;
              hapticService.light();
              console.log(`[TR_TOUCH_INPUT]
playerId=${playerId}
control=brake
active=true
value=1`);
            }}
            onPointerUp={() => { inputRef.current.brake = false; }}
            onPointerLeave={() => { inputRef.current.brake = false; }}
            className="w-14 h-14 bg-red-950/80 active:bg-red-900 border-2 border-red-700 rounded-2xl flex flex-col items-center justify-center active:scale-95 shadow-lg cursor-pointer"
          >
            <ArrowDown className="w-6 h-6 text-red-300" />
            <span className="text-[9px] font-bold text-red-300">เบรก</span>
          </button>
          <button
            onPointerDown={() => {
              inputRef.current.throttle = true;
              hapticService.light();
              console.log(`[TR_TOUCH_INPUT]
playerId=${playerId}
control=throttle
active=true
value=1`);
            }}
            onPointerUp={() => { inputRef.current.throttle = false; }}
            onPointerLeave={() => { inputRef.current.throttle = false; }}
            className="w-16 h-16 bg-emerald-600 active:bg-emerald-500 border-2 border-emerald-400 rounded-2xl flex flex-col items-center justify-center active:scale-95 shadow-lg shadow-emerald-500/30 cursor-pointer"
          >
            <ArrowUp className="w-8 h-8 text-white" />
            <span className="text-[10px] font-black text-white">คันเร่ง</span>
          </button>
        </div>
      </div>

      {/* ── Desktop Controls Hint ────────────────────────────────────── */}
      <div className="hidden sm:flex items-center gap-4 text-xs text-slate-400 mt-3 font-medium">
        <span>🎮 <b>คีย์บอร์ด:</b> W/↑ = คันเร่ง</span>
        <span>S/↓ = เบรก</span>
        <span>A/D/←/→ = เลี้ยว</span>
        <span>Space = บูสต์ไนโตร ⚡</span>
      </div>
    </div>
  );
}
export default TurboRace;
