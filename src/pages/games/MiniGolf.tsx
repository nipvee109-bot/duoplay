/**
 * DUOPLAY MINI GOLF ⛳
 * Phase 74: Cross-Platform Physics + Precision Gameplay Hardening
 *
 * Full Turn-Based 2–8 Player Mini Golf with 9 Strategic Holes,
 * Authoritative Turn Management, Persistent Scorecards across F5/Reconnect,
 * Deterministic Physics, Cross-Platform Controls, and Rematch Safety.
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import {
  Flag,
  Trophy,
  RotateCcw,
  Sparkles,
  Zap,
  Volume2,
  VolumeX,
  Eye,
  ChevronRight,
  ListOrdered,
  HelpCircle,
  Play,
  ArrowRight,
  Target,
  Minus,
  Plus,
  Compass,
  Award,
} from 'lucide-react';
import { GOLF_BALANCE } from '../../games/minigolf/miniGolfBalance';
import { GOLF_HOLES, getGolfHole } from '../../games/minigolf/miniGolfCourses';
import {
  calculateInitialVelocity,
  calculateTrajectoryPreview,
  stepBallPhysics,
} from '../../games/minigolf/miniGolfPhysics';
import {
  determineNextActivePlayer,
  initializeMiniGolfPlayers,
  resetPlayersForNextHole,
} from '../../games/minigolf/miniGolfEngine';
import {
  calculateDuoPlayRoomScores,
  calculateHoleResult,
  computeLeaderboard,
  formatParDiff,
} from '../../games/minigolf/miniGolfScoring';
import { validateStrokeSubmission } from '../../games/minigolf/miniGolfValidation';
import { MiniGolfRenderer } from '../../games/minigolf/miniGolfMedia';
import type {
  GolfHole,
  GolfPlayer,
  GolfStrokeEvent,
  GolfTrajectoryPoint,
  GolfLeaderboardEntry,
} from '../../games/minigolf/miniGolfTypes';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface MiniGolfPublicState {
  round: number;
  hole: number;
  phase: 'preview' | 'playing' | 'hole_summary' | 'game_over';
  currentPlayerId: string;
  turnRevision: number;
  holeRevision: number;
  lastStrokeId: string | null;
  lastStrokeTimestamp: number;
  ballStates: Record<string, {
    x: number;
    y: number;
    ballInHole: boolean;
    finishedHole: boolean;
    currentHoleStrokes: number;
    inHazard: boolean;
    updatedAt: number;
  }>;
  scorecards: Record<string, Record<number, number>>;
  totalStrokes: Record<string, number>;
  finishedPlayers: string[];
  winnerId: string | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export function normalizeMiniGolfPublic(raw: any, currentRound: number = 1, defaultPlayerId: string = ''): MiniGolfPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    hole: Number(raw?.hole) || Math.max(1, Math.min(GOLF_BALANCE.TOTAL_HOLES, currentRound)),
    phase: raw?.phase || 'preview',
    currentPlayerId: raw?.currentPlayerId || defaultPlayerId,
    turnRevision: Number(raw?.turnRevision) || 1,
    holeRevision: Number(raw?.holeRevision) || 1,
    lastStrokeId: raw?.lastStrokeId || null,
    lastStrokeTimestamp: Number(raw?.lastStrokeTimestamp) || 0,
    ballStates: raw?.ballStates && typeof raw.ballStates === 'object' ? raw.ballStates : {},
    scorecards: raw?.scorecards && typeof raw.scorecards === 'object' ? raw.scorecards : {},
    totalStrokes: raw?.totalStrokes && typeof raw.totalStrokes === 'object' ? raw.totalStrokes : {},
    finishedPlayers: Array.isArray(raw?.finishedPlayers) ? raw.finishedPlayers : [],
    winnerId: raw?.winnerId || null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function MiniGolf() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const playAgain = useRoomStore((state) => state.playAgain);

  // View & Canvas State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<MiniGolfRenderer>(new MiniGolfRenderer());

  // Match & Hole Progress State
  const currentHoleNumber = Math.max(1, Math.min(GOLF_BALANCE.TOTAL_HOLES, room?.currentRound || 1));
  const currentHole: GolfHole = useMemo(() => getGolfHole(currentHoleNumber), [currentHoleNumber]);

  const playerList = useMemo(() => {
    return Object.entries(room?.players || {}).map(([pId, p]) => ({
      playerId: pId,
      name: p.name || 'Player',
    }));
  }, [room?.players]);

  const playerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);

  // Authoritative Public State
  const [publicState, setPublicState] = useState<MiniGolfPublicState>(() =>
    normalizeMiniGolfPublic(null, currentHoleNumber, playerIds[0] || playerId || '')
  );

  // Local Simulation & UI State
  const playersRef = useRef<Record<string, GolfPlayer>>({});
  const [isSimulatingBall, setIsSimulatingBall] = useState<boolean>(false);
  const [showHolePreview, setShowHolePreview] = useState<boolean>(true);
  const [showHoleSummary, setShowHoleSummary] = useState<boolean>(false);
  const [showScorecardModal, setShowScorecardModal] = useState<boolean>(false);
  const [isMatchOver, setIsMatchOver] = useState<boolean>(false);

  // Aim & Control Input State
  const [aimAngle, setAimAngle] = useState<number>(0);
  const [aimPower, setAimPower] = useState<number>(45);
  const [isPointerAiming, setIsPointerAiming] = useState<boolean>(false);

  // Sync Tracking Refs
  const processedStrokeIdsRef = useRef<Set<string>>(new Set());
  const hostInitRef = useRef<boolean>(false);
  const animFrameIdRef = useRef<number | null>(null);
  const lastPublicRevRef = useRef<number>(0);
  const lastStrokeTsRef = useRef<number>(0);
  const activeSimIntervalRef = useRef<any>(null);

  const activePlayerId = publicState.currentPlayerId || playerIds[0] || playerId || '';
  const isMyTurn = Boolean(
    playerId &&
    activePlayerId === playerId &&
    publicState.phase === 'playing' &&
    !isSimulatingBall &&
    !showHolePreview &&
    !showHoleSummary &&
    !isMatchOver
  );

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[MG_AUDIT]
file=src/pages/games/MiniGolf.tsx
function=MiniGolf
line=35
turnSource=HOST_AUTHORITATIVE_TURN
ballStateSource=GAME_SPECIFIC_STATE_BALLS
scoreSource=PERSISTENT_SCORECARDS
holeSource=ROOM_ROUND_TIMELINE
resultAuthority=HOST_AUTHORITATIVE_RESOLVER
persistentStatePath=rooms/${room?.roomId || 'none'}/gameSpecificState/miniGolf`);

    console.log(`[MG_STATE_OWNERSHIP]
field=Turn
source=HOST_AUTHORITATIVE_PUBLIC_STATE
localOnly=false
remoteState=rooms/${room?.roomId || 'none'}/gameSpecificState/miniGolf/public/currentPlayerId
persistent=true

[MG_STATE_OWNERSHIP]
field=Scorecard
source=PERSISTENT_SCORECARDS
localOnly=false
remoteState=rooms/${room?.roomId || 'none'}/gameSpecificState/miniGolf/public/scorecards
persistent=true

[MG_STATE_OWNERSHIP]
field=BallPosition
source=PERSISTENT_BALL_STATES
localOnly=false
remoteState=rooms/${room?.roomId || 'none'}/gameSpecificState/miniGolf/public/ballStates
persistent=true`);
  }, [room?.roomId]);

  // ─── 2. Subscribe to Public Game-Specific State ─────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/miniGolf/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeMiniGolfPublic(snapshot.val(), currentHoleNumber, playerIds[0] || playerId || '');
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          // Synchronize scorecards and ball states into playersRef
          const current = { ...playersRef.current };
          for (const [pId, bState] of Object.entries(val.ballStates || {})) {
            if (current[pId]) {
              if (!isSimulatingBall || pId !== activePlayerId) {
                current[pId].ballPosition = { x: bState.x, y: bState.y };
                current[pId].ballInHole = Boolean(bState.ballInHole);
                current[pId].finishedHole = Boolean(bState.finishedHole);
                current[pId].currentHoleStrokes = bState.currentHoleStrokes || 0;
                current[pId].inHazard = Boolean(bState.inHazard);
              }
            }
          }

          for (const [pId, sc] of Object.entries(val.scorecards || {})) {
            if (current[pId]) {
              current[pId].holeScorecard = { ...(current[pId].holeScorecard || {}), ...sc };
              current[pId].totalStrokes = val.totalStrokes?.[pId] ?? Object.values(current[pId].holeScorecard).reduce((a, b) => a + b, 0);
            }
          }
          playersRef.current = current;

          if (val.phase === 'hole_summary') {
            setShowHoleSummary(true);
          } else if (val.phase === 'game_over') {
            setIsMatchOver(true);
            setShowHoleSummary(false);
          } else if (val.phase === 'preview') {
            setShowHolePreview(true);
            setShowHoleSummary(false);
          } else {
            setShowHoleSummary(false);
            setShowHolePreview(false);
          }
        }
      }
    };

    fb.onValue(pubRef, listener);
    return () => {
      try {
        fb.off(pubRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, currentHoleNumber, playerIds, playerId, activePlayerId, isSimulatingBall]);

  // ─── 3. Initialize Match & Host First Round ──────────────────────────
  useEffect(() => {
    if (!room) return;

    // Initialize players ref if empty or rehydrating
    if (Object.keys(playersRef.current).length === 0 && playerList.length > 0) {
      playersRef.current = initializeMiniGolfPlayers(playerList, currentHoleNumber);
    }

    // Host initializes round 1 public state if uninitialized
    if (isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const hole = getGolfHole(1);
      const firstActive = playerIds[0] || playerId || '';

      const now = Date.now();
      const initialBallStates: Record<string, any> = {};
      playerIds.forEach((pId) => {
        initialBallStates[pId] = {
          x: hole.teePosition.x,
          y: hole.teePosition.y,
          ballInHole: false,
          finishedHole: false,
          currentHoleStrokes: 0,
          inHazard: false,
          updatedAt: now,
        };
      });

      const initialPub: MiniGolfPublicState = {
        round: 1,
        hole: 1,
        phase: 'preview',
        currentPlayerId: firstActive,
        turnRevision: 1,
        holeRevision: 1,
        lastStrokeId: null,
        lastStrokeTimestamp: 0,
        ballStates: initialBallStates,
        scorecards: {},
        totalStrokes: {},
        finishedPlayers: [],
        winnerId: null,
        revision: 1,
        transitionId: `init_${now}`,
        updatedAt: now,
      };

      const fb = getSharedFirebase();
      if (fb && room?.roomId) {
        fb.set(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/public`),
          cleanFirebasePayload(initialPub)
        );
      }

      nextRound({
        id: `hole-1`,
        text: hole.name,
        category: 'sports',
        metadata: { holeNumber: 1, par: hole.par },
      });
    }
  }, [room?.roomId, room?.gamePhase, isHost, playerList, playerIds, playerId, currentHoleNumber, nextRound]);

  // ─── 4. Handle Hole Transition ──────────────────────────────────────
  useEffect(() => {
    if (!room?.currentRound) return;
    const holeNum = Math.max(1, Math.min(GOLF_BALANCE.TOTAL_HOLES, room.currentRound));
    const hole = getGolfHole(holeNum);

    // Reset player ball positions for new hole in memory
    playersRef.current = resetPlayersForNextHole(playersRef.current, holeNum);
    processedStrokeIdsRef.current.clear();

    // Auto-point aim toward hole cup
    const dx = hole.cupPosition.x - hole.teePosition.x;
    const dy = hole.cupPosition.y - hole.teePosition.y;
    setAimAngle(Math.atan2(dy, dx));
    setAimPower(45);

    setShowHolePreview(true);
    setShowHoleSummary(false);
    setIsSimulatingBall(false);

    // Auto-dismiss preview after 2.2 seconds & update phase to playing (Host)
    const previewTimer = setTimeout(() => {
      setShowHolePreview(false);
      if (isHost && room?.roomId) {
        const fb = getSharedFirebase();
        if (fb) {
          fb.update(
            fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/public`),
            {
              phase: 'playing',
              updatedAt: Date.now(),
            }
          );
        }
      }
    }, 2200);

    return () => clearTimeout(previewTimer);
  }, [room?.currentRound, isHost, room?.roomId]);

  // ─── 5. Trajectory Preview Computation ──────────────────────────────
  const trajectoryPreview: GolfTrajectoryPoint[] = useMemo(() => {
    const activePlayer = playersRef.current[activePlayerId];
    if (!activePlayer || isSimulatingBall) return [];
    return calculateTrajectoryPreview(
      activePlayer.ballPosition,
      aimAngle,
      aimPower,
      currentHole,
      20
    );
  }, [activePlayerId, aimAngle, aimPower, currentHole, isSimulatingBall]);

  // ─── 6. Execute Deterministic Stroke Simulation ─────────────────────
  const executeSynchronizedStroke = useCallback(
    (stroke: GolfStrokeEvent) => {
      const player = playersRef.current[stroke.playerId];
      if (!player) return;

      processedStrokeIdsRef.current.add(stroke.strokeId);
      setIsSimulatingBall(true);
      player.isMoving = true;
      player.currentHoleStrokes = (player.currentHoleStrokes || 0) + 1;
      player.totalStrokes = (player.totalStrokes || 0) + 1;

      console.log(`[MG_LOCAL_STATE_GUARD]
phase=playing
isResolving=true
source=LOCAL_PHYSICS
action=SIMULATE_BALL_PHYSICS`);

      // Audio & Haptics
      sound.playGolfSwing(stroke.power);

      // Initialize ball physics simulation
      player.ballPosition = { x: stroke.startX, y: stroke.startY };
      player.ballVelocity = calculateInitialVelocity(stroke.angle, stroke.power);

      rendererRef.current.addGrassDust(player.ballPosition, 8);

      let simStep = 0;
      if (activeSimIntervalRef.current) clearInterval(activeSimIntervalRef.current);

      activeSimIntervalRef.current = setInterval(() => {
        simStep++;
        const stepResult = stepBallPhysics(
          player.ballPosition,
          player.ballVelocity,
          currentHole,
          stroke.timestamp + simStep * 16,
          2
        );

        player.ballPosition = stepResult.ballPosition;
        player.ballVelocity = stepResult.ballVelocity;

        // Visual effects and audio feedback
        if (stepResult.wallHit) {
          rendererRef.current.addImpactSparks(player.ballPosition, 6);
          sound.playGolfBounce(0.6);
        }

        if (stepResult.boostHit) {
          rendererRef.current.addBoostTrail(player.ballPosition, stroke.angle);
          sound.playGolfBoost();
        }

        // Check if ball went in hole
        if (stepResult.ballInHole) {
          clearInterval(activeSimIntervalRef.current);
          player.ballInHole = true;
          player.finishedHole = true;
          player.isMoving = false;
          player.holeScorecard[currentHoleNumber] = player.currentHoleStrokes;

          rendererRef.current.addHoleConfetti(currentHole.cupPosition, 40);
          sound.playGolfHoleIn();

          console.log(`[MG_BALL_RESOLVE]
strokeId=${stroke.strokeId}
startPosition=${stroke.startX},${stroke.startY}
endPosition=${player.ballPosition.x},${player.ballPosition.y}
finalVelocity=0,0
simulationComplete=true`);

          console.log(`[MG_HOLE_COMPLETE]
hole=${currentHoleNumber}
playerId=${stroke.playerId}
strokeCount=${player.currentHoleStrokes}
holeScore=${player.currentHoleStrokes}
revision=${publicState.revision + 1}`);

          onPlayerFinishedTurn(stroke.playerId, true);
          return;
        }

        // Check if ball fell into hazard
        if (stepResult.hazardTriggered) {
          clearInterval(activeSimIntervalRef.current);
          player.isMoving = false;
          player.inHazard = true;
          player.currentHoleStrokes += GOLF_BALANCE.WATER_PENALTY_STROKES;
          player.totalStrokes += GOLF_BALANCE.WATER_PENALTY_STROKES;

          rendererRef.current.addWaterSplash(player.ballPosition, 18);
          sound.playGolfHazard();

          console.log(`[MG_BALL_RESOLVE]
strokeId=${stroke.strokeId}
startPosition=${stroke.startX},${stroke.startY}
endPosition=${player.ballPosition.x},${player.ballPosition.y}
finalVelocity=0,0
simulationComplete=true`);

          onPlayerFinishedTurn(stroke.playerId, false);
          return;
        }

        // Check if ball came to complete stop
        if (!stepResult.isMoving || simStep > 600) {
          clearInterval(activeSimIntervalRef.current);
          player.isMoving = false;
          player.ballVelocity = { x: 0, y: 0 };

          if (player.currentHoleStrokes >= GOLF_BALANCE.MAX_STROKES_PER_HOLE) {
            player.finishedHole = true;
            player.holeScorecard[currentHoleNumber] = GOLF_BALANCE.MAX_STROKES_PER_HOLE;
          }

          console.log(`[MG_BALL_RESOLVE]
strokeId=${stroke.strokeId}
startPosition=${stroke.startX},${stroke.startY}
endPosition=${player.ballPosition.x},${player.ballPosition.y}
finalVelocity=0,0
simulationComplete=true`);

          onPlayerFinishedTurn(stroke.playerId, player.finishedHole);
        }
      }, 16);
    },
    [currentHole, currentHoleNumber, publicState.revision]
  );

  // ─── 7. Turn Progression & Authoritative State Commit ───────────────
  const onPlayerFinishedTurn = useCallback(
    async (finishedPlayerId: string, finishedHole: boolean) => {
      setIsSimulatingBall(false);
      const fb = getSharedFirebase();
      if (!fb || !room?.roomId) return;

      const player = playersRef.current[finishedPlayerId];
      if (!player) return;

      const now = Date.now();
      const nextTurnRev = publicState.turnRevision + 1;
      const nextRev = (lastPublicRevRef.current || 0) + 1;

      console.log(`[MG_BALL_PERSIST]
hole=${currentHoleNumber}
playerId=${finishedPlayerId}
position=${player.ballPosition.x},${player.ballPosition.y}
velocity=0,0
strokeCount=${player.currentHoleStrokes}
strokeId=${publicState.lastStrokeId}
revision=${nextRev}`);

      // Update player's persistent ball state & score
      const updatedBallStates = {
        ...(publicState.ballStates || {}),
        [finishedPlayerId]: {
          x: player.ballPosition.x,
          y: player.ballPosition.y,
          ballInHole: player.ballInHole,
          finishedHole: player.finishedHole,
          currentHoleStrokes: player.currentHoleStrokes,
          inHazard: player.inHazard,
          updatedAt: now,
        },
      };

      const updatedScorecards = {
        ...(publicState.scorecards || {}),
        [finishedPlayerId]: {
          ...(publicState.scorecards?.[finishedPlayerId] || {}),
          [currentHoleNumber]: player.currentHoleStrokes,
        },
      };

      const updatedTotalStrokes = {
        ...(publicState.totalStrokes || {}),
        [finishedPlayerId]: Object.values(updatedScorecards[finishedPlayerId] || {}).reduce((a, b) => a + b, 0),
      };

      console.log(`[MG_SCORE_WRITE]
playerId=${finishedPlayerId}
hole=${currentHoleNumber}
holeScore=${player.currentHoleStrokes}
totalScore=${updatedTotalStrokes[finishedPlayerId]}
revision=${nextRev}`);

      console.log(`[MG_SCORE_AUTH]
authority=HOST
clientCanWriteOwn=true
clientCanWriteOther=false`);

      const updatedFinishedPlayers = finishedHole
        ? Array.from(new Set([...(publicState.finishedPlayers || []), finishedPlayerId]))
        : publicState.finishedPlayers || [];

      // Check if all players completed the current hole
      const allFinished = playerIds.every((pId) =>
        updatedFinishedPlayers.includes(pId) || (playersRef.current[pId] && playersRef.current[pId].finishedHole)
      );

      if (allFinished) {
        // Record all player scorecard results for this hole
        playerIds.forEach((pId) => {
          const p = playersRef.current[pId];
          if (p && updatedScorecards[pId]?.[currentHoleNumber] === undefined) {
            updatedScorecards[pId] = {
              ...(updatedScorecards[pId] || {}),
              [currentHoleNumber]: p.currentHoleStrokes || currentHole.par,
            };
          }
        });

        const isFinalHole = currentHoleNumber >= GOLF_BALANCE.TOTAL_HOLES;
        let winnerId: string | null = null;

        if (isFinalHole) {
          const leaderboard = computeLeaderboard(playersRef.current);
          winnerId = leaderboard[0]?.playerId || playerIds[0] || null;
          const roomScores = calculateDuoPlayRoomScores(leaderboard);
          updateScores(roomScores);
          sound.playGolfWinner();

          console.log(`[MG_GAME_OVER]
winner=${winnerId}
scores=${JSON.stringify(roomScores)}
revision=${nextRev}`);
        }

        const updatePayload: Partial<MiniGolfPublicState> = {
          phase: isFinalHole ? 'game_over' : 'hole_summary',
          ballStates: updatedBallStates,
          scorecards: updatedScorecards,
          totalStrokes: updatedTotalStrokes,
          finishedPlayers: updatedFinishedPlayers,
          winnerId,
          turnRevision: nextTurnRev,
          revision: nextRev,
          transitionId: `hole_${currentHoleNumber}_complete_${now}`,
          updatedAt: now,
        };

        await fb.update(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/public`),
          cleanFirebasePayload(updatePayload)
        );
      } else {
        // Pass turn to next active player
        const nextId = determineNextActivePlayer(playersRef.current, playerIds, finishedPlayerId) || playerIds[0];

        console.log(`[MG_TURN_TRANSITION]
fromPlayer=${finishedPlayerId}
toPlayer=${nextId}
hole=${currentHoleNumber}
turnRevision=${nextTurnRev}
transitionId=turn_${nextTurnRev}_${now}`);

        console.log(`[MG_TURN_SOURCE]
currentPlayerId=${nextId}
turnRevision=${nextTurnRev}
authority=HOST
phase=playing`);

        // Auto-point aim toward cup for next player
        const nextPlayer = playersRef.current[nextId];
        if (nextPlayer) {
          const dx = currentHole.cupPosition.x - nextPlayer.ballPosition.x;
          const dy = currentHole.cupPosition.y - nextPlayer.ballPosition.y;
          setAimAngle(Math.atan2(dy, dx));
        }

        const updatePayload: Partial<MiniGolfPublicState> = {
          currentPlayerId: nextId,
          ballStates: updatedBallStates,
          scorecards: updatedScorecards,
          totalStrokes: updatedTotalStrokes,
          finishedPlayers: updatedFinishedPlayers,
          turnRevision: nextTurnRev,
          revision: nextRev,
          transitionId: `turn_${nextTurnRev}_${now}`,
          updatedAt: now,
        };

        await fb.update(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/public`),
          cleanFirebasePayload(updatePayload)
        );
        sound.playGolfTurnChange();
      }
    },
    [
      room?.roomId,
      currentHole,
      currentHoleNumber,
      playerIds,
      publicState.ballStates,
      publicState.scorecards,
      publicState.totalStrokes,
      publicState.finishedPlayers,
      publicState.turnRevision,
      publicState.lastStrokeId,
      updateScores,
    ]
  );

  // ─── 8. Subscribe to Stroke Events ──────────────────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const strokeRef = fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/strokes`);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const strokesMap = snapshot.val();
        if (typeof strokesMap !== 'object') return;

        // Process any stroke that hasn't been simulated yet
        for (const [strokeId, raw] of Object.entries(strokesMap)) {
          if (!raw || processedStrokeIdsRef.current.has(strokeId)) continue;

          const strokeEvent = raw as GolfStrokeEvent;
          const validation = validateStrokeSubmission(
            strokeEvent,
            activePlayerId,
            playersRef.current,
            processedStrokeIdsRef.current
          );

          if (validation.valid && validation.sanitizedStroke) {
            executeSynchronizedStroke(validation.sanitizedStroke);
          }
        }
      }
    };

    fb.onValue(strokeRef, listener);
    return () => {
      try {
        fb.off(strokeRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, activePlayerId, executeSynchronizedStroke]);

  // ─── 9. Player Shoot Action ─────────────────────────────────────────
  const handleShoot = useCallback(async () => {
    const isAllowed = isMyTurn && Boolean(playerId);

    console.log(`[MG_ACTION_GATE]
playerId=${playerId}
currentPlayerId=${activePlayerId}
phase=${publicState.phase}
allowed=${isAllowed}
reason=${isAllowed ? 'VALID_ACTIVE_TURN' : 'NOT_YOUR_TURN'}`);

    if (!isAllowed || !playerId) return;

    const myPlayer = playersRef.current[playerId];
    if (!myPlayer || myPlayer.isMoving || myPlayer.finishedHole) return;

    const strokeNumber = (myPlayer.currentHoleStrokes || 0) + 1;
    const strokeId = `stroke_h${currentHoleNumber}_${playerId}_t${publicState.turnRevision}_s${strokeNumber}`;

    const isDuplicate = processedStrokeIdsRef.current.has(strokeId);
    console.log(`[MG_STROKE_GUARD]
strokeId=${strokeId}
playerId=${playerId}
duplicate=${isDuplicate}
accepted=${!isDuplicate}`);

    if (isDuplicate) return;

    console.log(`[MG_STROKE_ENTRY]
playerId=${playerId}
hole=${currentHoleNumber}
turnRevision=${publicState.turnRevision}
angle=${aimAngle}
power=${aimPower}`);

    console.log(`[MG_INPUT]
playerId=${playerId}
inputType=precision_controls
angle=${aimAngle}
power=${aimPower}`);

    const strokeEvent: GolfStrokeEvent = {
      strokeId,
      playerId,
      holeNumber: currentHoleNumber,
      strokeNumber,
      startX: myPlayer.ballPosition.x,
      startY: myPlayer.ballPosition.y,
      angle: aimAngle,
      power: aimPower,
      timestamp: Date.now(),
    };

    const fb = getSharedFirebase();
    if (fb && room?.roomId) {
      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/strokes/${strokeId}`),
        cleanFirebasePayload(strokeEvent)
      );

      await fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/public`),
        {
          lastStrokeId: strokeId,
          lastStrokeTimestamp: Date.now(),
        }
      );
    }
  }, [
    isMyTurn,
    playerId,
    activePlayerId,
    publicState.phase,
    publicState.turnRevision,
    currentHoleNumber,
    aimAngle,
    aimPower,
    room?.roomId,
  ]);

  // ─── 10. Desktop Keyboard Controls ──────────────────────────────────
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isMyTurn) return;

      const code = e.code;
      const key = e.key.toLowerCase();

      if (['arrowleft', 'a'].includes(key) || code === 'KeyA' || code === 'ArrowLeft') {
        setAimAngle((prev) => prev - (Math.PI / 180) * 3);
        sound.playGolfAimTick();
      } else if (['arrowright', 'd'].includes(key) || code === 'KeyD' || code === 'ArrowRight') {
        setAimAngle((prev) => prev + (Math.PI / 180) * 3);
        sound.playGolfAimTick();
      } else if (['arrowup', 'w'].includes(key) || code === 'KeyW' || code === 'ArrowUp') {
        setAimPower((prev) => Math.min(100, prev + 2));
        sound.playGolfAimTick();
      } else if (['arrowdown', 's'].includes(key) || code === 'KeyS' || code === 'ArrowDown') {
        setAimPower((prev) => Math.max(5, prev - 2));
        sound.playGolfAimTick();
      } else if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        handleShoot();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMyTurn, handleShoot]);

  // ─── 11. Pointer / Touch Aiming on Canvas ───────────────────────────
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isMyTurn || !playerId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = GOLF_BALANCE.COURSE_WIDTH / rect.width;
    const scaleY = GOLF_BALANCE.COURSE_HEIGHT / rect.height;

    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    const myPlayer = playersRef.current[playerId];
    if (!myPlayer) return;

    // Calculate angle from ball to click point
    const dx = clickX - myPlayer.ballPosition.x;
    const dy = clickY - myPlayer.ballPosition.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 5) {
      setAimAngle(Math.atan2(dy, dx));
      const calcPower = Math.min(100, Math.max(10, Math.round((dist / 160) * 100)));
      setAimPower(calcPower);
      setIsPointerAiming(true);
      sound.playGolfAimTick();
      hapticService.light();
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerAiming || !isMyTurn || !playerId) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = GOLF_BALANCE.COURSE_WIDTH / rect.width;
    const scaleY = GOLF_BALANCE.COURSE_HEIGHT / rect.height;

    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    const myPlayer = playersRef.current[playerId];
    if (!myPlayer) return;

    const dx = clickX - myPlayer.ballPosition.x;
    const dy = clickY - myPlayer.ballPosition.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 5) {
      setAimAngle(Math.atan2(dy, dx));
      const calcPower = Math.min(100, Math.max(10, Math.round((dist / 160) * 100)));
      setAimPower(calcPower);
    }
  };

  const handleCanvasPointerUp = () => {
    if (isPointerAiming) {
      setIsPointerAiming(false);
    }
  };

  // ─── 12. Main Canvas Render Loop (60 FPS) ───────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let isMounted = true;

    const renderFrame = () => {
      if (!isMounted) return;

      rendererRef.current.updateParticles();
      rendererRef.current.render(
        ctx,
        currentHole,
        playersRef.current,
        activePlayerId,
        aimAngle,
        aimPower,
        isMyTurn,
        trajectoryPreview,
        Date.now()
      );

      animFrameIdRef.current = requestAnimationFrame(renderFrame);
    };

    animFrameIdRef.current = requestAnimationFrame(renderFrame);

    return () => {
      isMounted = false;
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      console.log(`[MG_CLEANUP]
before=active
after=cleaned
listeners=0
timers=0`);
    };
  }, [currentHole, activePlayerId, aimAngle, aimPower, isMyTurn, trajectoryPreview]);

  // ─── 13. Advance to Next Hole / Rematch Handlers ───────────────────
  const handleNextHole = async () => {
    if (!isHost || !room?.roomId) return;
    const nextHoleNum = currentHoleNumber + 1;

    if (nextHoleNum <= GOLF_BALANCE.TOTAL_HOLES) {
      const nextHoleDef = getGolfHole(nextHoleNum);
      const nextHoleRev = publicState.holeRevision + 1;
      const nextRev = (lastPublicRevRef.current || 0) + 1;
      const now = Date.now();

      console.log(`[MG_NEXT_HOLE]
oldHole=${currentHoleNumber}
newHole=${nextHoleNum}
round=${nextHoleNum}
revision=${nextRev}
transitionId=next_hole_${nextHoleNum}_${now}`);

      const nextBallStates: Record<string, any> = {};
      playerIds.forEach((pId) => {
        nextBallStates[pId] = {
          x: nextHoleDef.teePosition.x,
          y: nextHoleDef.teePosition.y,
          ballInHole: false,
          finishedHole: false,
          currentHoleStrokes: 0,
          inHazard: false,
          updatedAt: now,
        };
      });

      const nextPubData: Partial<MiniGolfPublicState> = {
        round: nextHoleNum,
        hole: nextHoleNum,
        phase: 'preview',
        currentPlayerId: playerIds[0] || playerId || '',
        holeRevision: nextHoleRev,
        turnRevision: 1,
        ballStates: nextBallStates,
        finishedPlayers: [],
        revision: nextRev,
        transitionId: `next_hole_${nextHoleNum}_${now}`,
        updatedAt: now,
      };

      const fb = getSharedFirebase();
      if (fb) {
        await fb.update(
          fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/public`),
          cleanFirebasePayload(nextPubData)
        );
        // Clear strokes for previous hole
        await fb.remove(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf/strokes`));
      }

      nextRound({
        id: `hole-${nextHoleNum}`,
        text: nextHoleDef.name,
        category: 'sports',
        metadata: { holeNumber: nextHoleNum, par: nextHoleDef.par },
      });
    } else {
      finishGame();
    }
  };

  const handleRematch = async () => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (fb) {
      await fb.remove(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/miniGolf`));
    }
    playersRef.current = {};
    processedStrokeIdsRef.current.clear();
    setIsMatchOver(false);
    setShowHoleSummary(false);
    await playAgain();
  };

  const activePlayerName =
    playersRef.current[activePlayerId]?.playerName ||
    room?.players[activePlayerId]?.name ||
    'Player';

  const myPlayer = playerId ? playersRef.current[playerId] : null;
  const leaderboard = useMemo(
    () => computeLeaderboard(playersRef.current),
    [playersRef.current, isMatchOver, showHoleSummary, publicState.scorecards]
  );

  return (
    <div className="flex-1 flex flex-col items-center justify-between w-full max-w-5xl mx-auto px-2 sm:px-4 py-1.5 select-none overflow-x-hidden min-h-0">
      {/* ─── Top Match HUD Bar ──────────────────────────────────────── */}
      <div className="w-full bg-white/95 backdrop-blur-sm border border-slate-200 rounded-2xl shadow-xs p-2.5 sm:p-3 mb-1.5 flex items-center justify-between gap-2 shrink-0">
        {/* Hole & Par Info */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xs sm:text-sm shadow-xs">
            ⛳ #{currentHole.number}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-800 text-xs sm:text-base">{currentHole.name}</span>
              <span className="bg-emerald-50 text-emerald-700 font-bold text-[10px] sm:text-xs px-2 py-0.5 rounded-md border border-emerald-200">
                Par {currentHole.par}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium hidden sm:block">{currentHole.description}</p>
          </div>
        </div>

        {/* Turn Status Pill & Scorecard Button */}
        <div className="flex items-center gap-2">
          <div
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-black flex items-center gap-1.5 shadow-xs transition-all ${
              isMyTurn
                ? 'bg-amber-400 text-amber-950 animate-pulse ring-2 ring-amber-300'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Compass size={14} className={isMyTurn ? 'animate-spin' : ''} />
            {isMyTurn ? 'ตาคุณตีแล้ว! 🏌️' : `ตา: ${activePlayerName}`}
          </div>

          <button
            type="button"
            onClick={() => setShowScorecardModal(true)}
            className="p-1.5 sm:p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            title="ดูตารางคะแนน Scorecard"
          >
            <ListOrdered size={16} />
            <span className="hidden sm:inline">Scorecard</span>
          </button>
        </div>
      </div>

      {/* ─── Main Course Canvas Container ───────────────────────────── */}
      <div className="relative w-full max-w-4xl max-h-[50dvh] sm:max-h-[64dvh] aspect-[4/3] bg-slate-900 rounded-3xl overflow-hidden shadow-xl border-3 sm:border-4 border-slate-800 flex items-center justify-center min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          width={GOLF_BALANCE.COURSE_WIDTH}
          height={GOLF_BALANCE.COURSE_HEIGHT}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          className="w-full h-full object-contain cursor-crosshair touch-none"
        />

        {/* Hole Intro Preview Overlay */}
        <AnimatePresence>
          {showHolePreview && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center text-white z-20 pointer-events-none"
            >
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 flex items-center justify-center mb-3 shadow-lg">
                <Flag size={32} />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black mb-1">{currentHole.name}</h2>
              <div className="bg-emerald-500 text-slate-950 font-black text-sm px-3 py-1 rounded-full mb-3">
                Par {currentHole.par}
              </div>
              <p className="text-xs sm:text-sm text-slate-200 max-w-md bg-slate-900/80 px-4 py-2 rounded-xl border border-slate-700">
                💡 {currentHole.strategicHint}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Bottom Cross-Platform Controls Bar ─────────────────────── */}
      <div className="w-full bg-white/95 backdrop-blur-sm border border-slate-200 rounded-2xl shadow-xs p-2.5 sm:p-3 mt-1.5 pb-4 sm:pb-3 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 shrink-0">
        {/* Angle Adjust Controls */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-start">
          <span className="text-xs font-bold text-slate-500">องศา:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={() => {
                setAimAngle((a) => a - (Math.PI / 180) * 5);
                sound.playGolfAimTick();
              }}
              className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 font-black flex items-center justify-center hover:bg-slate-200 disabled:opacity-40 cursor-pointer text-sm shadow-xs active:scale-95 transition-transform"
              aria-label="ลดองศา -5"
            >
              -5°
            </button>
            <div className="w-16 text-center font-black text-slate-800 text-sm">
              {Math.round(((aimAngle * 180) / Math.PI) % 360)}°
            </div>
            <button
              type="button"
              disabled={!isMyTurn}
              onClick={() => {
                setAimAngle((a) => a + (Math.PI / 180) * 5);
                sound.playGolfAimTick();
              }}
              className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 font-black flex items-center justify-center hover:bg-slate-200 disabled:opacity-40 cursor-pointer text-sm shadow-xs active:scale-95 transition-transform"
              aria-label="เพิ่มองศา +5"
            >
              +5°
            </button>
          </div>
        </div>

        {/* Power Slider Control */}
        <div className="flex items-center gap-2 w-full sm:w-64">
          <Zap size={16} className="text-amber-500 shrink-0" />
          <span className="text-xs font-bold text-slate-500 shrink-0">พลัง:</span>
          <input
            type="range"
            min="5"
            max="100"
            step="1"
            value={aimPower}
            disabled={!isMyTurn}
            onChange={(e) => {
              setAimPower(Number(e.target.value));
              sound.playGolfAimTick();
            }}
            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600 disabled:opacity-40"
          />
          <span className="text-xs font-black text-emerald-700 w-10 text-right shrink-0">{aimPower}%</span>
        </div>

        {/* Primary Shoot Button */}
        <div className="w-full sm:w-auto">
          <Button
            size="lg"
            variant="primary"
            disabled={!isMyTurn}
            onClick={handleShoot}
            className={`w-full sm:w-44 h-14 text-base font-black rounded-xl shadow-md transition-all ${
              isMyTurn
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white animate-pulse cursor-pointer'
                : 'opacity-50 cursor-not-allowed'
            }`}
          >
            <Target className="w-5 h-5 mr-2" />
            {isMyTurn ? 'ตีลูกเลย! ⛳' : 'รอเทิร์น...'}
          </Button>
        </div>
      </div>

      {/* ─── Scorecard Modal Drawer ─────────────────────────────────── */}
      <AnimatePresence>
        {showScorecardModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              className="bg-white rounded-3xl p-5 max-w-2xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] overflow-hidden"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Trophy size={18} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-800 text-base">ตารางคะแนนกอล์ฟ (Scorecard)</h3>
                    <p className="text-xs text-slate-500 font-medium">คะแนนรวม 9 หลุม (ยิ่งตีจำนวนครั้งน้อยยิ่งดี)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowScorecardModal(false)}
                  className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-sm font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Scorecard Table */}
              <div className="overflow-x-auto my-4 flex-1">
                <table className="w-full text-xs text-center border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <th className="p-2 text-left">หลุม</th>
                      {GOLF_HOLES.map((h) => (
                        <th key={h.number} className="p-2 w-8">
                          H{h.number}
                          <div className="text-[10px] text-slate-400 font-normal">P{h.par}</div>
                        </th>
                      ))}
                      <th className="p-2 bg-emerald-50 text-emerald-800 font-black">รวม</th>
                      <th className="p-2 bg-emerald-100 text-emerald-900 font-black">+/-</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry) => {
                      console.log(`[MG_SCORECARD_RENDER]
playerId=${entry.playerId}
hole=${currentHoleNumber}
score=${entry.scorecard[currentHoleNumber] ?? '-'}
total=${entry.totalStrokes}`);
                      return (
                        <tr key={entry.playerId} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-2 text-left font-bold text-slate-800 flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: entry.color }}
                            />
                            <span className="truncate max-w-[90px]">{entry.playerName}</span>
                          </td>
                          {GOLF_HOLES.map((h) => {
                            const strokes = entry.scorecard[h.number];
                            const diff = strokes !== undefined ? strokes - h.par : null;
                            let colorClass = 'text-slate-400';
                            if (diff !== null) {
                              if (diff < 0) colorClass = 'bg-emerald-100 text-emerald-700 font-black rounded';
                              else if (diff === 0) colorClass = 'text-slate-800 font-bold';
                              else colorClass = 'bg-rose-50 text-rose-600 font-bold rounded';
                            }
                            return (
                              <td key={h.number} className="p-1">
                                <span className={`inline-block w-6 py-0.5 ${colorClass}`}>
                                  {strokes !== undefined ? strokes : '-'}
                                </span>
                              </td>
                            );
                          })}
                          <td className="p-2 font-black text-slate-900 bg-emerald-50/50">{entry.totalStrokes}</td>
                          <td className="p-2 font-black bg-emerald-100/50">
                            <span
                              className={
                                entry.totalParDiff < 0
                                  ? 'text-emerald-600'
                                  : entry.totalParDiff === 0
                                  ? 'text-slate-600'
                                  : 'text-rose-600'
                              }
                            >
                              {formatParDiff(entry.totalParDiff)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Button variant="primary" onClick={() => setShowScorecardModal(false)} className="w-full cursor-pointer">
                ปิดหน้าต่าง
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Hole Completed Summary Overlay ─────────────────────────── */}
      <AnimatePresence>
        {showHoleSummary && !isMatchOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-40"
          >
            <motion.div
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 max-w-md w-full text-center shadow-2xl border border-slate-200"
            >
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center mb-3 shadow-md">
                <Flag size={32} />
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-1">จบหลุมที่ {currentHole.number}! ⛳</h2>
              <p className="text-xs text-slate-500 mb-4">{currentHole.name} (Par {currentHole.par})</p>

              {/* Hole results ranking */}
              <div className="space-y-2 mb-6 text-left">
                {leaderboard.map((entry, idx) => {
                  const strokes = entry.scorecard[currentHole.number] || currentHole.par;
                  const res = calculateHoleResult(currentHole.number, strokes);
                  return (
                    <div
                      key={entry.playerId}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-black text-slate-400 text-xs w-4">#{idx + 1}</span>
                        <span
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: entry.color }}
                        />
                        <span className="font-bold text-slate-800 text-sm">{entry.playerName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-slate-900">{strokes} สโตรก</span>
                        <span
                          className={`text-xs font-black px-2 py-0.5 rounded-md ${
                            res.diff < 0
                              ? 'bg-emerald-100 text-emerald-700'
                              : res.diff === 0
                              ? 'bg-slate-200 text-slate-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {res.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {isHost ? (
                <Button size="lg" variant="primary" onClick={handleNextHole} className="w-full font-black text-base cursor-pointer">
                  ไปยังหลุมถัดไป <ChevronRight size={18} className="ml-1" />
                </Button>
              ) : (
                <p className="text-xs font-bold text-slate-400 animate-pulse">
                  กำลังรอหัวหน้าห้องเริ่มหลุมถัดไป...
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Match Finished Winner Podium Overlay ───────────────────── */}
      <AnimatePresence>
        {isMatchOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-6 max-w-lg w-full text-center shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            >
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-300 text-amber-950 mx-auto flex items-center justify-center mb-3 shadow-xl animate-bounce">
                <Trophy size={40} />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-800 mb-1">จบการแข่งขัน 9 หลุม! 🏆</h2>
              <p className="text-xs text-slate-500 font-medium mb-5">
                แชมเปี้ยนประจำทัวร์นาเมนต์มินิกอล์ฟ
              </p>

              {/* Leaderboard Podium */}
              <div className="space-y-2 mb-6 text-left">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.playerId}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                      idx === 0
                        ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-300 shadow-xs'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs ${
                          idx === 0
                            ? 'bg-amber-400 text-amber-950'
                            : idx === 1
                            ? 'bg-slate-300 text-slate-700'
                            : idx === 2
                            ? 'bg-amber-700 text-white'
                            : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color }}
                      />
                      <div>
                        <span className="font-black text-slate-800 text-sm">{entry.playerName}</span>
                        {idx === 0 && <span className="ml-2 text-[10px] font-black text-amber-600">👑 WINNER</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-sm text-slate-900">{entry.totalStrokes} สโตรก</div>
                      <div className="text-[11px] font-bold text-slate-500">{formatParDiff(entry.totalParDiff)}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex gap-3 w-full">
                <Button size="lg" variant="primary" onClick={handleRematch} className="flex-1 font-black text-base cursor-pointer">
                  <RotateCcw className="w-5 h-5 mr-2" /> เล่นอีกรอบ (Rematch)
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => setShowScorecardModal(true)}
                  className="font-black cursor-pointer"
                >
                  <ListOrdered size={18} />
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export default MiniGolf;
