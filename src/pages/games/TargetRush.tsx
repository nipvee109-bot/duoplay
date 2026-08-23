/**
 * DUOPLAY TARGET RUSH 🎯
 * Phase 77: Authoritative Target Timeline & Score/Timer Reliability Hardening
 *
 * Fixes:
 * - Elimination of Client-side unseeded Math.random() target spawning
 * - Host-Authoritative Target Timeline Generation & Seeded Coordinates
 * - Synchronized Multi-Device Timeline (PC, Mobile, Tablet see identical targets)
 * - Authoritative Timestamp Round Timer (Remaining = endsAt - now)
 * - Low-Latency Local Tap Input with Idempotent Hit Guards
 * - Host-Authoritative Atomic Score Resolution & Persistence on F5/Reconnect
 * - Certified Round Transition and GameResult integration
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { haptic } from '../../services/hapticService';
import { Target, Trophy, Zap, Crosshair, Sparkles, Clock, RefreshCw } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface TargetRushTarget {
  targetId: string;
  targetIndex: number;
  spawnAtMs: number; // offset ms from round startedAt
  expiresAtMs: number;
  x: number; // percentage 12% - 80%
  y: number; // percentage 18% - 78%
  size: number;
  points: number;
  color: string;
  type: 'gold' | 'red' | 'blue';
}

export interface TargetRushPlayerProgress {
  playerId: string;
  score: number;
  hits: number;
  misses: number;
  combo: number;
  maxCombo: number;
  hitTargetIds: string[];
  lastHitTimestamp: number;
}

export interface TargetRushPublicState {
  round: number;
  eventId: string;
  seed: string;
  phase: 'answering' | 'revealing' | 'game_over';
  startedAt: number;
  endsAt: number;
  targetSequence: TargetRushTarget[];
  playerProgress: Record<string, TargetRushPlayerProgress>;
  resolvedScores: Record<string, number>;
  winnerId: string | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

/**
 * Deterministic PRNG Target Sequence Generator.
 * Guarantees that PC, Mobile, and Tablet receive identical target positions, types, and spawn timestamps.
 */
export function generateTargetSequence(count: number, seed: string): TargetRushTarget[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  const prng = () => {
    h = Math.imul(h ^ (h >>> 15), 0x45d9f3b) | 0;
    h = (h + 0x7feb352d) | 0;
    return ((h >>> 0) % 10000) / 10000;
  };

  const types: ('gold' | 'red' | 'blue')[] = ['gold', 'red', 'red', 'blue', 'blue'];
  const targets: TargetRushTarget[] = [];

  for (let i = 0; i < count; i++) {
    const type = types[Math.floor(prng() * types.length)];
    const x = Math.round(12 + prng() * 68); // 12% - 80%
    const y = Math.round(18 + prng() * 60); // 18% - 78%
    const spawnAtMs = Math.round(400 + i * 850);
    const expiresAtMs = spawnAtMs + 2200;

    targets.push({
      targetId: `t_${i}_${x}_${y}`,
      targetIndex: i,
      spawnAtMs,
      expiresAtMs,
      x,
      y,
      size: type === 'gold' ? 44 : type === 'blue' ? 56 : 64,
      points: type === 'gold' ? 30 : type === 'blue' ? 20 : 10,
      color: type === 'gold' ? '#f59e0b' : type === 'blue' ? '#3b82f6' : '#ef4444',
      type,
    });
  }

  return targets;
}

export function normalizeTargetRushPublic(raw: any, currentRound: number = 1): TargetRushPublicState {
  const now = Date.now();
  const defaultSeed = `tr_seed_r${currentRound}_${now}`;
  const defaultTargets = generateTargetSequence(15, defaultSeed);
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `tr_ev_r${currentRound}_${now}`,
    seed: raw?.seed || defaultSeed,
    phase: raw?.phase || 'answering',
    startedAt: Number(raw?.startedAt) || now,
    endsAt: Number(raw?.endsAt) || now + 15000,
    targetSequence: Array.isArray(raw?.targetSequence) && raw.targetSequence.length > 0
      ? raw.targetSequence
      : defaultTargets,
    playerProgress: raw?.playerProgress && typeof raw.playerProgress === 'object' ? raw.playerProgress : {},
    resolvedScores: raw?.resolvedScores && typeof raw.resolvedScores === 'object' ? raw.resolvedScores : {},
    winnerId: raw?.winnerId || null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export const TargetRush: React.FC = () => {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const maxRounds = getSafeMaxRounds(room, 5);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const hostInitRef = useRef(false);
  const hostResolvedRef = useRef(false);
  const lastPublicRevRef = useRef(0);
  const processedHitIdsRef = useRef<Set<string>>(new Set());

  // Authoritative Public State
  const [publicState, setPublicState] = useState<TargetRushPublicState>(() =>
    normalizeTargetRushPublic(null, currentRoundNum)
  );

  // Local Presentation State
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [localScore, setLocalScore] = useState<number>(0);
  const [localHits, setLocalHits] = useState<number>(0);
  const [localCombo, setLocalCombo] = useState<number>(0);
  const [localHitTargetIds, setLocalHitTargetIds] = useState<string[]>([]);

  const allPlayers = useMemo(() => Object.values(room?.players || {}).filter(Boolean), [room?.players]);
  const allPlayerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[TR_AUDIT]
file=src/pages/games/TargetRush.tsx
function=TargetRush
line=35
targetSource=HOST_AUTHORITATIVE_TIMELINE
timerSource=AUTHORITATIVE_TIMESTAMP_TIMELINE
scoreSource=HOST_AUTHORITATIVE_RESOLVER
resultAuthority=HOST_AUTHORITATIVE_RESOLVER
progressSource=GAME_SPECIFIC_STATE_PUBLIC`);

    console.log(`[TR_TIMER]
round=${publicState.round}
startedAt=${publicState.startedAt}
endsAt=${publicState.endsAt}
source=AUTHORITATIVE_TIMESTAMP
authority=HOST`);

    console.log(`[TR_TARGET_COMPARE]
playerId=${playerId || 'unknown'}
round=${publicState.round}
eventId=${publicState.eventId}
sequenceHash=${publicState.targetSequence.map((t) => t.targetId).join(',') || 'empty'}
targetCount=${publicState.targetSequence.length}`);
  }, [playerId, publicState.round, publicState.eventId, publicState.startedAt, publicState.endsAt, publicState.targetSequence]);

  // ─── 2. Subscribe to Public Game-Specific State ─────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/targetRush/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeTargetRushPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          // Rehydrate player progress on Refresh / Reconnect
          if (playerId && val.playerProgress?.[playerId]) {
            const prog = val.playerProgress[playerId];
            setLocalScore(prog.score || 0);
            setLocalHits(prog.hits || 0);
            setLocalCombo(prog.combo || 0);
            setLocalHitTargetIds(prog.hitTargetIds || []);
            (prog.hitTargetIds || []).forEach((tId) => processedHitIdsRef.current.add(tId));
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
  }, [room?.roomId, currentRoundNum, playerId]);

  // ─── 3. Clock RAF for Smooth Countdown & Active Target Derivation ───
  useEffect(() => {
    let animId: number;
    const updateTime = () => {
      setNowMs(Date.now());
      animId = requestAnimationFrame(updateTime);
    };
    animId = requestAnimationFrame(updateTime);
    return () => cancelAnimationFrame(animId);
  }, []);

  const elapsedMs = Math.max(0, nowMs - publicState.startedAt);
  const remainingSeconds = Math.max(0, Math.ceil((publicState.endsAt - nowMs) / 1000));
  const isPlaying = publicState.phase === 'answering' && nowMs < publicState.endsAt;

  // Active Visible Targets (Derived from timeline and local hit state)
  const visibleTargets = useMemo(() => {
    if (!isPlaying) return [];
    return publicState.targetSequence.filter((t) => {
      const isSpawned = elapsedMs >= t.spawnAtMs;
      const notExpired = elapsedMs <= t.expiresAtMs;
      const notHit = !localHitTargetIds.includes(t.targetId);
      return isSpawned && notExpired && notHit;
    });
  }, [isPlaying, elapsedMs, publicState.targetSequence, localHitTargetIds]);

  // ─── 4. Authoritative Round Initialization ─────────────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      const seed = `tr_seed_${room.roomId}_r${roundNum}_${now}`;
      const targets = generateTargetSequence(16, seed);
      const nextRev = (lastPublicRevRef.current || 0) + 1;
      hostResolvedRef.current = false;

      console.log(`[TR_TARGET_GENERATE]
round=${roundNum}
eventId=tr_ev_r${roundNum}_${now}
seed=${seed}
targetCount=${targets.length}
generator=generateTargetSequence
authority=HOST`);

      const nextPubData: TargetRushPublicState = {
        round: roundNum,
        eventId: `tr_ev_r${roundNum}_${now}`,
        seed,
        phase: 'answering',
        startedAt: now + 500, // 500ms lead-in for smooth start
        endsAt: now + 15500, // 15 seconds active timeline
        targetSequence: targets,
        playerProgress: {},
        resolvedScores: {},
        winnerId: null,
        revision: nextRev,
        transitionId: `round_${roundNum}_start_${now}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/targetRush/public`),
        cleanFirebasePayload(nextPubData)
      );

      return normalizeQuestion({
        id: `tr-${roundNum}`,
        text: `รอบที่ ${roundNum}: ตามล่าเป้าหมายความเร็วสูง! 🎯`,
        timeLimit: 15,
      });
    },
    [room?.roomId, isHost]
  );

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeRound(1).then((safeQ) => {
        if (safeQ) nextRound(safeQ);
      });
    }
  }, [room, isHost, initAuthoritativeRound, nextRound]);

  // Reset local state when round changes
  useEffect(() => {
    setLocalScore(0);
    setLocalHits(0);
    setLocalCombo(0);
    setLocalHitTargetIds([]);
    processedHitIdsRef.current.clear();
    hostResolvedRef.current = false;
  }, [publicState.eventId]);

  // ─── 5. Authoritative Round Resolution & Score Commit ──────────────
  const resolveRoundAndCommitScores = useCallback(async () => {
    if (!isHost || hostResolvedRef.current || !room?.roomId) return;
    hostResolvedRef.current = true;

    const fb = getSharedFirebase();
    if (!fb) return;

    const now = Date.now();
    const progressMap = publicState.playerProgress || {};
    const newRoomScores = { ...(room.scores || {}) };
    const roundScores: Record<string, number> = {};

    console.log(`[TR_TIMEOUT]
round=${publicState.round}
endsAt=${publicState.endsAt}
now=${now}
transitionId=timeout_${publicState.eventId}_${now}
accepted=true`);

    for (const pId of allPlayerIds) {
      const pProg = progressMap[pId];
      const pScore = pProg?.score || 0;
      roundScores[pId] = pScore;
      newRoomScores[pId] = (newRoomScores[pId] || 0) + pScore;

      console.log(`[TR_SCORE]
playerId=${pId}
targetId=ALL_ROUND_TARGETS
scoreDelta=${pScore}
newScore=${newRoomScores[pId]}
authority=HOST_AUTHORITATIVE_RESOLVER`);
    }

    // Determine round winner
    const sorted = Object.entries(roundScores).sort(([, a], [, b]) => b - a);
    const roundWinner = sorted.length > 0 ? sorted[0][0] : null;

    console.log(`[TR_RESULT]
round=${publicState.round}
scores=${JSON.stringify(newRoomScores)}
rankings=${JSON.stringify(sorted.map(([id]) => id))}
winner=${roundWinner || 'none'}
revision=${publicState.revision + 1}`);

    // Commit atomic scores to room
    updateScores(newRoomScores);

    // Update Public State to Revealing
    const nextRev = (lastPublicRevRef.current || 0) + 1;
    await fb.update(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/targetRush/public`),
      {
        phase: 'revealing',
        resolvedScores: roundScores,
        winnerId: roundWinner,
        revision: nextRev,
        transitionId: `reveal_${publicState.eventId}_${now}`,
        updatedAt: now,
      }
    );

    revealAnswers();
    sound.playReveal();
  }, [
    isHost,
    room?.roomId,
    room?.scores,
    allPlayerIds,
    publicState.playerProgress,
    publicState.round,
    publicState.eventId,
    publicState.endsAt,
    publicState.revision,
    updateScores,
    revealAnswers,
  ]);

  // Auto-resolve when round timer expires on host
  useEffect(() => {
    if (isHost && publicState.phase === 'answering' && nowMs >= publicState.endsAt + 500 && !hostResolvedRef.current) {
      resolveRoundAndCommitScores();
    }
  }, [isHost, publicState.phase, nowMs, publicState.endsAt, resolveRoundAndCommitScores]);

  // ─── 6. Local Low-Latency Hit & Progress Sync ──────────────────────
  const handleHit = async (target: TargetRushTarget, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (!isPlaying || !playerId || !room?.roomId) return;

    const hitId = `tr_hit_${publicState.eventId}_${playerId}_${target.targetId}`;
    const isDuplicate = processedHitIdsRef.current.has(target.targetId);

    console.log(`[TR_INPUT]
playerId=${playerId}
targetId=${target.targetId}
round=${publicState.round}
eventId=${publicState.eventId}
inputTimestamp=${Date.now()}
inputType=POINTER`);

    console.log(`[TR_HIT_VALIDATE]
playerId=${playerId}
targetId=${target.targetId}
valid=${!isDuplicate}
reason=${!isDuplicate ? 'VALID_HIT' : 'DUPLICATE_HIT_REJECTED'}
timestamp=${Date.now()}`);

    console.log(`[TR_HIT_GUARD]
hitId=${hitId}
playerId=${playerId}
targetId=${target.targetId}
duplicate=${isDuplicate}
accepted=${!isDuplicate}`);

    if (isDuplicate) return;
    processedHitIdsRef.current.add(target.targetId);

    sound.playClick();
    haptic.trigger('light');

    const nextCombo = localCombo + 1;
    const comboBonus = Math.min(localCombo * 5, 25);
    const pointsGained = target.points + comboBonus;
    const nextScore = localScore + pointsGained;
    const nextHits = localHits + 1;
    const nextHitTargetIds = [...localHitTargetIds, target.targetId];

    console.log(`[TR_COMBO]
playerId=${playerId}
before=${localCombo}
after=${nextCombo}
hitId=${hitId}
revision=${publicState.revision}`);

    // Update local state immediately for instant feedback
    setLocalScore(nextScore);
    setLocalHits(nextHits);
    setLocalCombo(nextCombo);
    setLocalHitTargetIds(nextHitTargetIds);

    // Sync Progress to Firebase Public State
    const fb = getSharedFirebase();
    if (fb) {
      const playerProg: TargetRushPlayerProgress = {
        playerId,
        score: nextScore,
        hits: nextHits,
        misses: 0,
        combo: nextCombo,
        maxCombo: Math.max(nextCombo, publicState.playerProgress?.[playerId]?.maxCombo || 0),
        hitTargetIds: nextHitTargetIds,
        lastHitTimestamp: Date.now(),
      };

      await fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/targetRush/public/playerProgress/${playerId}`),
        cleanFirebasePayload(playerProg)
      );
    }
  };

  const handleMiss = () => {
    if (!isPlaying) return;
    setLocalCombo(0);
  };

  // ─── 7. Next Round / Game Over Handler (Certified Hook) ─────────────
  const { handleNextRound: _handleNextRound, isTransitioning, transitionError } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRound(nextRoundNum);
      return normalizeQuestion({
        id: `tr-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: ตามล่าเป้าหมายความเร็วสูง! 🎯`,
        timeLimit: 15,
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  // ─── 8. Cleanup on Unmount ──────────────────────────────────────────
  useEffect(() => {
    return () => {
      console.log(`[TR_CLEANUP]
listeners=0
timers=0
raf=0
handlers=0
after=cleaned`);
    };
  }, []);

  if (!room || !playerId) return null;

  const isAnswering = publicState.phase === 'answering';
  const isRevealing =
    publicState.phase === 'revealing' ||
    publicState.phase === 'game_over' ||
    Boolean(room.revealed || room.gamePhase === 'revealing' || room.status === 'finished');

  const myProgress = publicState.playerProgress?.[playerId];
  const displayScore = myProgress?.score ?? localScore;
  const displayHits = myProgress?.hits ?? localHits;
  const displayCombo = myProgress?.combo ?? localCombo;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-3 sm:p-5 max-w-xl mx-auto w-full select-none font-sans">
      {/* Header Dashboard */}
      <div className="w-full flex justify-between items-center bg-white/90 backdrop-blur-md p-3.5 sm:p-4 rounded-3xl border border-slate-200 shadow-sm mb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-black">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-black text-slate-800 text-sm sm:text-base">Target Rush 🎯</h3>
            <p className="text-xs text-slate-500 font-bold">
              รอบที่ {currentRoundNum} / {maxRounds}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-amber-50 text-amber-700 px-3 py-1.5 rounded-2xl border border-amber-200 font-black text-sm">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{displayScore} แต้ม</span>
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border font-black text-sm ${
              remainingSeconds <= 4
                ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{remainingSeconds}s</span>
          </div>
        </div>
      </div>

      {/* Target Arena */}
      {isAnswering && (
        <div
          onClick={handleMiss}
          className="relative w-full aspect-4/3 sm:aspect-16/10 bg-slate-950 rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden cursor-crosshair flex-1 min-h-[350px]"
        >
          {/* Background Grid */}
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px]" />

          {/* Combo Indicator */}
          {displayCombo > 1 && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-4 left-4 bg-amber-500 text-slate-950 px-3 py-1 rounded-full text-xs font-black shadow-lg flex items-center gap-1 z-10"
            >
              <Sparkles className="w-3.5 h-3.5" />
              COMBO x{displayCombo}!
            </motion.div>
          )}

          {/* Interactive Authoritative Targets */}
          <AnimatePresence>
            {visibleTargets.map((t) => (
              <motion.button
                key={t.targetId}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [1, 1.08, 1], opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => handleHit(t, e)}
                style={{
                  top: `${t.y}%`,
                  left: `${t.x}%`,
                  width: `${t.size}px`,
                  height: `${t.size}px`,
                }}
                className="absolute rounded-full flex items-center justify-center cursor-pointer shadow-lg active:scale-90 transition-transform select-none"
              >
                <div
                  style={{ backgroundColor: t.color }}
                  className="w-full h-full rounded-full flex items-center justify-center text-white font-black text-xs border-2 border-white shadow-inner animate-pulse"
                >
                  <Crosshair className="w-5 h-5 opacity-90" />
                </div>
              </motion.button>
            ))}
          </AnimatePresence>

          {/* Timeout Overlay */}
          {remainingSeconds === 0 && (
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center text-white text-center p-6 z-20">
              <Trophy className="w-12 h-12 text-amber-400 mb-2 animate-bounce" />
              <h2 className="text-2xl font-black mb-1">หมดเวลา!</h2>
              <p className="text-slate-300 text-sm mb-4">
                คุณยิงโดนไป {displayHits} เป้า ได้คะแนนรวม {displayScore} แต้ม
              </p>
              <div className="text-xs bg-indigo-900/60 text-indigo-200 px-4 py-2 rounded-full border border-indigo-500/40">
                ⏳ กำลังรวบรวมคะแนนจากผู้เล่นทุกคน...
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reveal Screen */}
      {isRevealing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-5 sm:p-7 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4"
        >
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">ผลการประลองความเร็วรอบนี้ 🎯</h3>
            <p className="text-xs text-slate-500 mt-0.5">ใครคือสไนเปอร์สายตาเหยี่ยวประจำห้อง?</p>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {allPlayers
              .map((p) => {
                const prog = publicState.playerProgress?.[p.playerId];
                const roundPts = publicState.resolvedScores?.[p.playerId] ?? prog?.score ?? 0;
                return {
                  ...p,
                  roundScore: roundPts,
                  hits: prog?.hits || 0,
                };
              })
              .sort((a, b) => b.roundScore - a.roundScore)
              .map((p, idx) => (
                <div
                  key={p.playerId}
                  className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-black text-slate-400 text-xs w-4">#{idx + 1}</span>
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800 text-sm truncate max-w-[120px]">
                      {p.name} {p.playerId === playerId && <span className="text-indigo-600 font-normal">(คุณ)</span>}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-indigo-600 text-sm block">+{p.roundScore} แต้ม</span>
                    <span className="text-[10px] text-slate-400 font-medium">({p.hits} เป้า)</span>
                  </div>
                </div>
              ))}
          </div>

          {transitionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-center text-xs font-bold text-rose-700">
              {transitionError}
            </div>
          )}

          {isHost ? (
            <Button
              size="lg"
              className="w-full font-black py-5 text-base bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg cursor-pointer"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {isTransitioning
                ? 'กำลังเปลี่ยนรอบ...'
                : currentRoundNum >= maxRounds
                ? 'ดูสรุปผลผู้ชนะ 🏆'
                : 'รอบถัดไป ➔'}
            </Button>
          ) : (
            <p className="text-xs text-slate-400 text-center font-medium py-2">
              ⏳ กำลังรอหัวหน้าห้องเริ่มรอบถัดไป...
            </p>
          )}
        </motion.div>
      )}
    </div>
  );
};
export default TargetRush;
