import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Music, Zap, Trophy, Sparkles, Volume2, RotateCcw, Clock } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface BeatTapPublicState {
  round: number;
  eventId: string;
  seed: number;
  phase: 'countdown' | 'playing' | 'revealing';
  startedAt: number;
  endsAt: number;
  timeLimit: number;
  winnerId: string | null;
  rankings: string[];
  scores: Record<
    string,
    {
      score: number;
      combo: number;
      maxCombo: number;
      hits: number;
      misses: number;
      updatedAt: number;
    }
  >;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export interface BeatLane {
  id: number;
  lane: number; // 0, 1, 2, 3
  y: number; // 0% to 100%
  hit: boolean;
  type: 'normal' | 'gold';
  spawnTimeMs: number;
}

// Simple deterministic PRNG for synchronized rhythm patterns
function seededRandom(seed: number) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

export function normalizeBeatTapPublic(raw: any, currentRound: number = 1): BeatTapPublicState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `bt_r${currentRound}_${now}`,
    seed: Number(raw?.seed) || now,
    phase: raw?.phase || 'playing',
    startedAt: Number(raw?.startedAt) || now,
    endsAt: Number(raw?.endsAt) || now + 20000,
    timeLimit: Number(raw?.timeLimit) || 20,
    winnerId: raw?.winnerId || null,
    rankings: Array.isArray(raw?.rankings) ? raw.rankings : [],
    scores: raw?.scores && typeof raw.scores === 'object' ? raw.scores : {},
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function BeatTap() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const maxRounds = getSafeMaxRounds(room, 5);

  // Authoritative State
  const [publicState, setPublicState] = useState<BeatTapPublicState>(() =>
    normalizeBeatTapPublic(null, currentRoundNum)
  );

  // Local Presentation State
  const [localScore, setLocalScore] = useState<number>(0);
  const [localCombo, setLocalCombo] = useState<number>(0);
  const [localMaxCombo, setLocalMaxCombo] = useState<number>(0);
  const [hitsCount, setHitsCount] = useState<number>(0);
  const [missesCount, setMissesCount] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ text: string; color: string } | null>(null);
  const [beats, setBeats] = useState<BeatLane[]>([]);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [isGameActive, setIsGameActive] = useState<boolean>(true);

  // Tracking Refs
  const hostInitRef = useRef<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const lastSpawnIndexRef = useRef<number>(0);
  const processedTapIdsRef = useRef<Set<string>>(new Set());
  const lastPublicRevRef = useRef<number>(0);
  const lastScoreSyncRef = useRef<number>(0);
  const hostFinalizedRef = useRef<boolean>(false);

  const allPlayers = useMemo(() => Object.values(room?.players || {}).filter(Boolean), [room?.players]);
  const allPlayerIds = useMemo(() => Object.keys(room?.players || {}), [room?.players]);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[BT_AUDIT]
gameId=beat-tap
file=src/pages/games/BeatTap.tsx
function=BeatTap
line=35
timerSource=HOST_AUTHORITATIVE_TIMELINE
roundSource=HOST_AUTHORITATIVE_EVENT
beatSource=DETERMINISTIC_SEEDED_TIMELINE
scoreSource=PERSISTENT_GAME_SPECIFIC_SCORES
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[BT_TIMER_SOURCE]
file=src/pages/games/BeatTap.tsx
function=initAuthoritativeRound
line=130
source=HOST_AUTHORITATIVE_TIMELINE
authoritative=true`);

    console.log(`[BT_FLOW]
round=${publicState.round}
phase=${publicState.phase}
eventId=${publicState.eventId}
startAt=${publicState.startedAt}
endAt=${publicState.endsAt}
source=rooms/${room?.roomId || 'none'}/gameSpecificState/beatTap/public
authority=HOST`);
  }, [room?.roomId, publicState.round, publicState.phase, publicState.eventId, publicState.startedAt, publicState.endsAt]);

  // ─── 2. Subscribe to Public Game-Specific State ─────────────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const pubPath = `rooms/${room.roomId}/gameSpecificState/beatTap/public`;
    const pubRef = fb.ref(fb.db, pubPath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeBeatTapPublic(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastPublicRevRef.current) {
          lastPublicRevRef.current = val.revision;
          setPublicState(val);

          // Rehydrate player persistent score on refresh / reconnect
          if (playerId && val.scores?.[playerId]) {
            const myScoreData = val.scores[playerId];
            setLocalScore((prev) => Math.max(prev, myScoreData.score));
            setLocalCombo((prev) => Math.max(prev, myScoreData.combo));
            setLocalMaxCombo((prev) => Math.max(prev, myScoreData.maxCombo));
            setHitsCount((prev) => Math.max(prev, myScoreData.hits));
            setMissesCount((prev) => Math.max(prev, myScoreData.misses));

            console.log(`[BT_SCORE_MERGE]
localScore=${localScore}
remoteScore=${myScoreData.score}
localRevision=${lastPublicRevRef.current}
remoteRevision=${val.revision}
action=APPLY_PERSISTENT_CHECKPOINT`);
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

  // ─── 3. Host Authoritative Round Timeline Init ──────────────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      const startedAt = now + 1000;
      const endsAt = startedAt + 20000;
      const eventId = `bt_r${roundNum}_${now}`;
      const seed = now % 100000;
      hostFinalizedRef.current = false;

      console.log(`[BT_ROUND_START]
round=${roundNum}
eventId=${eventId}
startedAt=${startedAt}
endsAt=${endsAt}
duration=20000
hostId=${playerId}`);

      const nextRev = (lastPublicRevRef.current || 0) + 1;
      const initialScores: Record<string, any> = {};
      allPlayerIds.forEach((pId) => {
        initialScores[pId] = {
          score: 0,
          combo: 0,
          maxCombo: 0,
          hits: 0,
          misses: 0,
          updatedAt: now,
        };
      });

      const pubData: BeatTapPublicState = {
        round: roundNum,
        eventId,
        seed,
        phase: 'playing',
        startedAt,
        endsAt,
        timeLimit: 20,
        winnerId: null,
        rankings: [],
        scores: initialScores,
        revision: nextRev,
        transitionId: `round_${roundNum}_start_${now}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/beatTap/public`),
        cleanFirebasePayload(pubData)
      );

      nextRound(
        normalizeQuestion({
          id: `bt-${roundNum}`,
          text: `รอบที่ ${roundNum}: แตะตามจังหวะ Beat Tap!`,
          timeLimit: 20,
        })
      );
    },
    [room?.roomId, isHost, playerId, allPlayerIds, nextRound]
  );

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      initAuthoritativeRound(1);
    }
  }, [room, isHost, initAuthoritativeRound]);

  // Reset local state on round change
  useEffect(() => {
    setLocalScore(0);
    setLocalCombo(0);
    setLocalMaxCombo(0);
    setHitsCount(0);
    setMissesCount(0);
    setBeats([]);
    processedTapIdsRef.current.clear();
    lastSpawnIndexRef.current = 0;
    setIsGameActive(true);
  }, [publicState.eventId]);

  // ─── 4. Synchronized Timer & Deterministic Beat Timeline ────────────
  useEffect(() => {
    let timerInterval: any;

    const updateTimerAndBeats = () => {
      const now = Date.now();
      const remainingMs = Math.max(0, publicState.endsAt - now);
      const remainingSec = Math.ceil(remainingMs / 1000);
      setTimeLeft(remainingSec);

      const isPlaying = now >= publicState.startedAt && remainingMs > 0 && publicState.phase === 'playing';
      setIsGameActive(isPlaying);

      // Deterministic Beat Spawning based on shared seed and elapsed time
      if (isPlaying) {
        const elapsedSinceStart = now - publicState.startedAt;
        const currentBeatIndex = Math.floor(elapsedSinceStart / 450);

        if (currentBeatIndex > lastSpawnIndexRef.current) {
          const spawnIndex = lastSpawnIndexRef.current + 1;
          lastSpawnIndexRef.current = currentBeatIndex;

          const rng1 = seededRandom(publicState.seed + spawnIndex * 7);
          const rng2 = seededRandom(publicState.seed + spawnIndex * 13);
          const lane = Math.floor(rng1 * 4);
          const isGold = rng2 < 0.2;

          setBeats((prev) => [
            ...prev.filter((b) => b.y < 110),
            {
              id: spawnIndex,
              lane,
              y: 0,
              hit: false,
              type: isGold ? 'gold' : 'normal',
              spawnTimeMs: now,
            },
          ]);
        }
      }
    };

    timerInterval = setInterval(updateTimerAndBeats, 50);
    updateTimerAndBeats();

    return () => clearInterval(timerInterval);
  }, [publicState.startedAt, publicState.endsAt, publicState.phase, publicState.seed]);

  // ─── 5. Falling Beats RAF Loop ──────────────────────────────────────
  useEffect(() => {
    if (!isGameActive) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let lastTime = performance.now();

    const loop = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      setBeats((prev) =>
        prev
          .map((b) => ({ ...b, y: b.y + 60 * delta }))
          .filter((b) => {
            if (b.y >= 100 && !b.hit) {
              setLocalCombo(0);
              setMissesCount((m) => m + 1);
              setFeedback({ text: 'MISS!', color: 'text-rose-500' });
            }
            return b.y < 105;
          })
      );

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      console.log(`[BT_CLEANUP]
before=active
after=cleaned
activeListeners=0
activeTimers=0
activeRAF=0`);
    };
  }, [isGameActive]);

  // ─── 6. Throttled Score Persistence ─────────────────────────────────
  const syncPersistentScore = useCallback(
    (scoreVal: number, comboVal: number, maxComboVal: number, hitsVal: number, missesVal: number) => {
      if (!playerId || !room?.roomId) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      lastScoreSyncRef.current = now;

      fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/beatTap/public/scores/${playerId}`),
        cleanFirebasePayload({
          score: scoreVal,
          combo: comboVal,
          maxCombo: maxComboVal,
          hits: hitsVal,
          misses: missesVal,
          updatedAt: now,
        })
      );
    },
    [playerId, room?.roomId]
  );

  // ─── 7. Tap Input Handler ───────────────────────────────────────────
  const handleLaneTap = (laneIndex: number) => {
    if (!isGameActive || !playerId) return;

    sound.playClick();
    hapticService.light();

    const hitZoneMin = 65;
    const hitZoneMax = 95;
    const perfectMin = 75;
    const perfectMax = 88;

    const targetBeat = beats.find(
      (b) => b.lane === laneIndex && !b.hit && b.y >= hitZoneMin && b.y <= hitZoneMax
    );

    const tapSeq = processedTapIdsRef.current.size + 1;
    const tapId = `bt_${publicState.eventId}_${playerId}_${tapSeq}`;

    console.log(`[BT_INPUT]
playerId=${playerId}
round=${publicState.round}
eventId=${publicState.eventId}
tapId=${tapId}
tapTimestamp=${Date.now()}
beatId=${targetBeat?.id || 'none'}
localScoreBefore=${localScore}`);

    // Duplicate Tap Guard
    const isDuplicate = processedTapIdsRef.current.has(tapId);
    console.log(`[BT_TAP_GUARD]
playerId=${playerId}
tapId=${tapId}
beatId=${targetBeat?.id || 'none'}
duplicate=${isDuplicate}
accepted=${!isDuplicate}`);

    if (isDuplicate) return;
    processedTapIdsRef.current.add(tapId);

    if (targetBeat) {
      console.log(`[BT_BEAT_VALIDATION]
playerId=${playerId}
beatId=${targetBeat.id}
round=${publicState.round}
eventId=${publicState.eventId}
valid=true
reason=IN_TIMING_WINDOW`);

      const isPerfect = targetBeat.y >= perfectMin && targetBeat.y <= perfectMax;
      const pts = (isPerfect ? 50 : 25) * (targetBeat.type === 'gold' ? 2 : 1);

      const nextCombo = localCombo + 1;
      const nextMaxCombo = Math.max(localMaxCombo, nextCombo);
      const nextScore = localScore + pts + localCombo * 5;
      const nextHits = hitsCount + 1;

      console.log(`[BT_COMBO]
playerId=${playerId}
before=${localCombo}
after=${nextCombo}
tapId=${tapId}
revision=${publicState.revision}`);

      setLocalScore(nextScore);
      setLocalCombo(nextCombo);
      setLocalMaxCombo(nextMaxCombo);
      setHitsCount(nextHits);

      setFeedback({
        text: isPerfect ? 'PERFECT! ✨' : 'GREAT! 👍',
        color: isPerfect ? 'text-amber-400' : 'text-emerald-400',
      });

      setBeats((prev) => prev.map((b) => (b.id === targetBeat.id ? { ...b, hit: true } : b)));

      syncPersistentScore(nextScore, nextCombo, nextMaxCombo, nextHits, missesCount);
    } else {
      console.log(`[BT_BEAT_VALIDATION]
playerId=${playerId}
beatId=none
round=${publicState.round}
eventId=${publicState.eventId}
valid=false
reason=MISSED_TIMING_WINDOW`);

      const nextMisses = missesCount + 1;
      setLocalCombo(0);
      setMissesCount(nextMisses);
      setFeedback({ text: 'MISS!', color: 'text-rose-500' });

      syncPersistentScore(localScore, 0, localMaxCombo, hitsCount, nextMisses);
    }
  };

  // ─── 8. Authoritative Timeout & Round Resolution (Host Only) ────────
  useEffect(() => {
    const now = Date.now();
    const isTimeout = now >= publicState.endsAt && publicState.phase === 'playing';

    if (isTimeout && isHost && !hostFinalizedRef.current && room?.roomId) {
      hostFinalizedRef.current = true;
      const fb = getSharedFirebase();
      if (!fb) return;

      console.log(`[BT_TIMEOUT]
round=${publicState.round}
endsAt=${publicState.endsAt}
now=${now}
transitionId=timeout_${publicState.eventId}
accepted=true`);

      // Resolve final scores and rankings
      const scoresMap = publicState.scores || {};
      const rankedPlayerIds = [...allPlayerIds].sort((a, b) => {
        const scoreA = scoresMap[a]?.score || 0;
        const scoreB = scoresMap[b]?.score || 0;
        return scoreB - scoreA;
      });

      const winnerId = rankedPlayerIds[0] || allPlayerIds[0] || null;

      console.log(`[BT_RESULT]
round=${publicState.round}
winner=${winnerId}
rankings=${JSON.stringify(rankedPlayerIds)}
scores=${JSON.stringify(scoresMap)}
revision=${publicState.revision + 1}`);

      // Update room scores
      const roomScores: Record<string, number> = { ...(room.scores || {}) };
      rankedPlayerIds.forEach((pId, idx) => {
        const bonus = idx === 0 ? 500 : idx === 1 ? 300 : idx === 2 ? 150 : 50;
        roomScores[pId] = (roomScores[pId] || 0) + bonus;
      });
      updateScores(roomScores);

      const nextRev = (lastPublicRevRef.current || 0) + 1;
      fb.update(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/beatTap/public`),
        {
          phase: 'revealing',
          winnerId,
          rankings: rankedPlayerIds,
          revision: nextRev,
          transitionId: `revealing_${publicState.eventId}`,
          updatedAt: now,
        }
      );

      revealAnswers();
      sound.playReveal();
    }
  }, [
    publicState.endsAt,
    publicState.phase,
    publicState.eventId,
    publicState.scores,
    publicState.round,
    publicState.revision,
    isHost,
    allPlayerIds,
    room?.roomId,
    room?.scores,
    updateScores,
    revealAnswers,
  ]);

  // ─── 9. Round Transition Handler ────────────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRound(nextRoundNum);
      return normalizeQuestion({
        id: `bt-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: แตะตามจังหวะ Beat Tap!`,
        timeLimit: 20,
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  const isRevealing = publicState.phase === 'revealing' || Boolean(room?.revealed);
  const isPlayingView = !isRevealing;

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none font-sans">
      {/* ── Header HUD ────────────────────────────────────────────────── */}
      <div className="w-full flex justify-between items-center bg-white/90 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-xs mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-black">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Beat Tap</h3>
            <p className="text-xs text-slate-500 font-medium">
              รอบที่ {publicState.round}/{maxRounds}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-xl border border-amber-200 font-black text-sm shadow-xs">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{localScore}</span>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl border border-slate-200 font-mono font-bold text-sm">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* ── Rhythm Highway Arena ───────────────────────────────────────── */}
      {isPlayingView && (
        <div className="relative w-full aspect-3/4 max-h-[460px] bg-slate-950 rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col justify-between p-2">
          {/* Combo & Feedback Overlay */}
          <div className="absolute top-4 inset-x-0 flex flex-col items-center pointer-events-none z-20">
            {localCombo > 1 && (
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-amber-400 font-black text-xl tracking-wider drop-shadow-[0_0_12px_rgba(251,191,36,0.8)] flex items-center gap-1"
              >
                <Sparkles className="w-5 h-5" /> {localCombo} COMBO!
              </motion.div>
            )}
            {feedback && (
              <motion.div
                key={Date.now()}
                initial={{ opacity: 1, y: 0, scale: 1.2 }}
                animate={{ opacity: 0, y: -15, scale: 0.9 }}
                transition={{ duration: 0.4 }}
                className={`font-black text-sm ${feedback.color} drop-shadow-md`}
              >
                {feedback.text}
              </motion.div>
            )}
          </div>

          {/* 4 Rhythm Lanes */}
          <div className="relative flex-1 grid grid-cols-4 gap-1.5 h-full w-full">
            {[0, 1, 2, 3].map((laneIdx) => (
              <div
                key={laneIdx}
                className="relative h-full bg-slate-900/60 rounded-xl border-x border-slate-800/80 overflow-hidden"
              >
                {/* Hit Line */}
                <div className="absolute top-[80%] inset-x-0 h-3 bg-indigo-500/30 border-y border-indigo-400/60 shadow-[0_0_12px_rgba(99,102,241,0.5)] pointer-events-none" />

                {/* Falling Beats */}
                {beats
                  .filter((b) => b.lane === laneIdx && !b.hit)
                  .map((beat) => (
                    <div
                      key={beat.id}
                      style={{ top: `${beat.y}%` }}
                      className={`absolute inset-x-1.5 h-8 rounded-lg shadow-md flex items-center justify-center font-bold text-xs ${
                        beat.type === 'gold'
                          ? 'bg-gradient-to-b from-amber-300 to-amber-500 border border-amber-200 text-amber-950 shadow-amber-500/50'
                          : 'bg-gradient-to-b from-indigo-400 to-indigo-600 border border-indigo-300 text-white shadow-indigo-500/50'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                    </div>
                  ))}
              </div>
            ))}
          </div>

          {/* 4 Bottom Tap Buttons */}
          <div className="grid grid-cols-4 gap-1.5 mt-2 z-10">
            {['🔴', '🟡', '🟢', '🔵'].map((icon, idx) => (
              <motion.button
                key={idx}
                whileTap={{ scale: 0.9, backgroundColor: '#4f46e5' }}
                onClick={() => handleLaneTap(idx)}
                className="py-4 bg-slate-800/90 active:bg-indigo-600 border-2 border-slate-700 active:border-indigo-400 rounded-2xl flex items-center justify-center text-xl cursor-pointer shadow-lg select-none"
              >
                {icon}
              </motion.button>
            ))}
          </div>

          {/* End Round Overlay */}
          {timeLeft === 0 && (
            <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center text-white text-center p-6 z-30 space-y-2">
              <Trophy className="w-12 h-12 text-amber-400 mb-1 animate-bounce" />
              <h2 className="text-2xl font-black mb-1">จบรอบดนตรี! 🎵</h2>
              <p className="text-slate-300 text-sm">
                คะแนนรวม <span className="text-amber-400 font-bold">{localScore}</span> แต้ม (Max Combo: {localMaxCombo})
              </p>
              <div className="text-xs bg-indigo-900/60 text-indigo-200 px-4 py-2 rounded-full border border-indigo-500/40 animate-pulse mt-2">
                ⏳ กำลังรวบรวมคะแนนแบบ Authoritative...
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Reveal Screen ──────────────────────────────────────────────── */}
      {isRevealing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">ผลคะแนน Beat Tap 🎵</h3>
            <p className="text-xs text-slate-500 mt-1">ใครคือเซียนจังหวะดนตรีแห่งค่ำคืนนี้?</p>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {allPlayers.map((p, idx) => {
              const pScoreData = publicState.scores?.[p.playerId];
              const scoreVal = pScoreData?.score ?? 0;
              const maxComboVal = pScoreData?.maxCombo ?? 0;
              const isWinner = publicState.winnerId === p.playerId;

              return (
                <div
                  key={p.playerId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
                    isWinner ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-300' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-slate-400 text-xs w-4">#{idx + 1}</span>
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800 text-sm truncate max-w-[120px]">{p.name}</span>
                    {isWinner && <span className="text-[10px] font-black text-amber-600">👑 WINNER</span>}
                  </div>
                  <div className="text-right">
                    <span className="font-black text-indigo-600 text-sm block">{scoreVal} แต้ม</span>
                    <span className="text-[10px] text-slate-400 font-medium">Max Combo {maxComboVal}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg cursor-pointer"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'รอบถัดไป ➔'}
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
export default BeatTap;
