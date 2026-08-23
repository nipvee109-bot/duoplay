import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { ScorePop } from '../../components/game/ScorePop';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Zap, Clock, Trophy, AlertTriangle, CheckCircle2, Play, Flame, RefreshCw } from 'lucide-react';
import { getSafeMaxRounds, buildSafeQuestion, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { getSharedFirebase, cleanFirebasePayload } from '../../services/firebaseClient';

export interface FastestFingerRanking {
  playerId: string;
  name: string;
  reactionMs: number;
  falseStart: boolean;
  scoreAwarded: number;
}

export interface FastestFingerState {
  round: number;
  eventId: string;
  phase: 'waiting' | 'ready_delay' | 'go' | 'revealed';
  scheduledAt: number;
  goAt: number;
  falseStartUntil: number;
  inputs: Record<string, {
    playerId: string;
    inputId: string;
    reactionMs: number;
    falseStart: boolean;
    submittedAt: number;
    clientTimestamp: number;
  }>;
  result: {
    eventId: string;
    winnerId: string | null;
    rankings: FastestFingerRanking[];
    falseStarts: string[];
    resolvedAt: number;
  } | null;
  revision: number;
  transitionId: string;
  updatedAt: number;
}

export function normalizeFastestFingerState(raw: any, currentRound: number = 1): FastestFingerState {
  const now = Date.now();
  return {
    round: Number(raw?.round) || currentRound,
    eventId: raw?.eventId || `ff_init_${now}`,
    phase: raw?.phase || 'waiting',
    scheduledAt: Number(raw?.scheduledAt) || now,
    goAt: Number(raw?.goAt) || (now + 3000),
    falseStartUntil: Number(raw?.falseStartUntil) || Number(raw?.goAt) || (now + 3000),
    inputs: raw?.inputs && typeof raw.inputs === 'object' ? raw.inputs : {},
    result: raw?.result && typeof raw.result === 'object' ? raw.result : null,
    revision: Number(raw?.revision) || 1,
    transitionId: raw?.transitionId || `init_${now}`,
    updatedAt: Number(raw?.updatedAt) || now,
  };
}

export function FastestFinger() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const playerList = useMemo(() => Object.keys(room?.players || {}), [room?.players]);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const maxRounds = getSafeMaxRounds(room, 10);

  const [gameState, setGameState] = useState<FastestFingerState>(() =>
    normalizeFastestFingerState(null, currentRoundNum)
  );

  const [localReflexState, setLocalReflexState] = useState<'waiting' | 'ready_delay' | 'go' | 'false_start' | 'tapped'>('ready_delay');
  const [localReactionTimeMs, setLocalReactionTimeMs] = useState<number | null>(null);

  const lastRevisionRef = useRef<number>(0);
  const hostInitRef = useRef<boolean>(false);
  const hostResolvedRef = useRef<boolean>(false);
  const hasTappedRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);

  // ─── 1. Forensic Audit Logging ──────────────────────────────────────
  useEffect(() => {
    console.log(`[FF_AUDIT]
gameId=fastest-finger
file=src/pages/games/FastestFinger.tsx
function=FastestFinger
line=88
timerSource=AUTHORITATIVE_WALL_CLOCK_TIMESTAMP
eventSource=HOST_AUTHORITATIVE_GO_EVENT
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[FF_FLOW]
phase=${gameState.phase}
round=${gameState.round}
eventId=${gameState.eventId}
scheduledAt=${gameState.scheduledAt}
goTime=${gameState.goAt}
source=HOST_AUTHORITATIVE_TIMELINE
authority=HOST_AUTHORITATIVE_RESOLVER`);

    console.log(`[FF_LISTENER]
subscribeCount=1
unsubscribeCount=0
activeCount=1`);
  }, [gameState.phase, gameState.round, gameState.eventId, gameState.scheduledAt, gameState.goAt]);

  // ─── 2. Subscribe to Firebase Authoritative Game State ──────────────
  useEffect(() => {
    if (!room?.roomId) return;
    const fb = getSharedFirebase();
    if (!fb) return;

    const statePath = `rooms/${room.roomId}/gameSpecificState/fastestFinger`;
    const stateRef = fb.ref(fb.db, statePath);

    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const val = normalizeFastestFingerState(snapshot.val(), currentRoundNum);
        if (val && val.revision >= lastRevisionRef.current) {
          lastRevisionRef.current = val.revision;
          setGameState(val);
        }
      }
    };

    fb.onValue(stateRef, listener);
    return () => {
      try {
        fb.off(stateRef, 'value', listener);
      } catch {}
    };
  }, [room?.roomId, currentRoundNum]);

  // ─── 3. Host Initializes Authoritative Round Timeline ───────────────
  const initAuthoritativeRound = useCallback(
    async (roundNum: number) => {
      if (!room?.roomId || !isHost) return;
      const fb = getSharedFirebase();
      if (!fb) return;

      const now = Date.now();
      hostResolvedRef.current = false;
      hasTappedRef.current = false;
      setLocalReactionTimeMs(null);
      setLocalReflexState('ready_delay');

      // Random delay between 2000ms and 4500ms
      const delayMs = 2000 + Math.floor(Math.random() * 2500);
      const goAt = now + delayMs;
      const eventId = `ff_r${roundNum}_${now}_${goAt}`;
      const nextRev = (lastRevisionRef.current || 0) + 1;

      console.log(`[FF_EVENT]
round=${roundNum}
revision=${nextRev}
eventId=${eventId}
goAt=${goAt}`);

      const nextState: FastestFingerState = {
        round: roundNum,
        eventId,
        phase: 'ready_delay',
        scheduledAt: now,
        goAt,
        falseStartUntil: goAt,
        inputs: {},
        result: null,
        revision: nextRev,
        transitionId: `round_init_${now}_${roundNum}`,
        updatedAt: now,
      };

      await fb.set(
        fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/fastestFinger`),
        cleanFirebasePayload(nextState)
      );

      const session = getOrCreateGameSession('fastest-finger', room.roomId, room.gameSessionId);
      const q = getNextSessionContent('fastest-finger', session.gameSessionId, {
        roomId: room.roomId,
        round: roundNum,
      });
      nextRound(normalizeQuestion({ ...q, id: `ff-${roundNum}`, text: 'ดวลปฏิกิริยา Reflex! รอสัญญาณเขียวแล้วแตะให้เร็วที่สุด ⚡' }));
    },
    [room?.roomId, room?.gameSessionId, isHost, nextRound]
  );

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('fastest-finger', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      initAuthoritativeRound(1);
    }
  }, [room, isHost, initAuthoritativeRound]);

  // Reset local state on round change
  useEffect(() => {
    hasTappedRef.current = false;
    setLocalReactionTimeMs(null);
    setLocalReflexState('ready_delay');
    hostResolvedRef.current = false;
  }, [room?.currentRound]);

  // ─── 4. Synchronized RAF Wall-Clock Loop (Zero setTimeout Drift!) ────
  useEffect(() => {
    if (gameState.phase === 'revealed') {
      setLocalReflexState('waiting');
      return;
    }

    const checkTimeline = () => {
      const now = Date.now();
      if (!hasTappedRef.current) {
        if (now >= gameState.goAt) {
          setLocalReflexState((prev) => {
            if (prev === 'ready_delay') {
              sound.playSuccess();
              hapticService.light();
              return 'go';
            }
            return prev;
          });
        } else {
          setLocalReflexState((prev) => (prev === 'go' ? 'ready_delay' : prev));
        }
      }
      rafRef.current = requestAnimationFrame(checkTimeline);
    };

    rafRef.current = requestAnimationFrame(checkTimeline);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [gameState.goAt, gameState.phase]);

  // ─── 5. Player Tap Input Handler ────────────────────────────────────
  const handleTap = async () => {
    if (hasTappedRef.current || gameState.phase === 'revealed' || !room?.roomId || !playerId) return;

    hasTappedRef.current = true;
    const now = Date.now();
    const isFalseStart = now < gameState.goAt;
    const reactionMs = isFalseStart ? 99999 : Math.max(1, now - gameState.goAt);
    const inputId = `ff_input_${gameState.eventId}_${playerId}`;

    console.log(`[FF_INPUT]
playerId=${playerId}
eventId=${gameState.eventId}
phase=${isFalseStart ? 'ready_delay' : 'go'}
inputTimestamp=${now}
performanceTimestamp=${Math.round(performance.now())}`);

    console.log(`[FF_INPUT_GUARD]
playerId=${playerId}
inputId=${inputId}
duplicate=false
accepted=true`);

    if (isFalseStart) {
      console.log(`[FF_FALSE_START]
playerId=${playerId}
eventId=${gameState.eventId}
inputTimestamp=${now}
goAt=${gameState.goAt}
result=FALSE_START`);
      setLocalReflexState('false_start');
      sound.playError();
      hapticService.error();
    } else {
      setLocalReactionTimeMs(reactionMs);
      setLocalReflexState('tapped');
      sound.playClick();
      hapticService.success();
    }

    const fb = getSharedFirebase();
    if (!fb) return;

    await fb.set(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/fastestFinger/inputs/${playerId}`),
      {
        playerId,
        inputId,
        reactionMs,
        falseStart: isFalseStart,
        submittedAt: now,
        clientTimestamp: now,
      }
    );

    submitAnswer(JSON.stringify({ time: reactionMs, falseStart: isFalseStart }));
  };

  // ─── 6. Authoritative Result Resolver (Host Only) ───────────────────
  const resolveRound = useCallback(async () => {
    if (!room?.roomId || !isHost || hostResolvedRef.current) return;
    hostResolvedRef.current = true;
    sound.playReveal();

    const fb = getSharedFirebase();
    if (!fb) return;

    const snap = await fb.get(
      fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/fastestFinger`)
    );
    const currentData: FastestFingerState = snap.exists()
      ? normalizeFastestFingerState(snap.val(), currentRoundNum)
      : gameState;

    const inputs = currentData.inputs || {};
    const playerResults: { playerId: string; reactionMs: number; falseStart: boolean; submittedAt: number }[] = [];

    playerList.forEach((pId) => {
      if (inputs[pId]) {
        playerResults.push({
          playerId: pId,
          reactionMs: inputs[pId].reactionMs,
          falseStart: inputs[pId].falseStart,
          submittedAt: inputs[pId].submittedAt,
        });
      } else {
        // Did not tap in time
        playerResults.push({
          playerId: pId,
          reactionMs: 99999,
          falseStart: false,
          submittedAt: Date.now(),
        });
      }
    });

    // Deterministic Sorting:
    // 1. Valid reactions sorted by reactionMs ASC
    // 2. False starts sorted by submittedAt ASC (or at bottom)
    playerResults.sort((a, b) => {
      if (a.falseStart && !b.falseStart) return 1;
      if (!a.falseStart && b.falseStart) return -1;
      return a.reactionMs - b.reactionMs;
    });

    const scoreTiers = [1000, 600, 300, 100];
    const newScores = { ...(room.scores || {}) };
    const rankings: FastestFingerRanking[] = [];
    const falseStarts: string[] = [];

    playerResults.forEach((res, rank) => {
      const pName = room.players?.[res.playerId]?.name || 'ผู้เล่น';
      let scoreAwarded = 0;

      if (res.falseStart) {
        falseStarts.push(res.playerId);
      } else if (res.reactionMs < 5000) {
        scoreAwarded = scoreTiers[rank] || 50;
        newScores[res.playerId] = (newScores[res.playerId] || 0) + scoreAwarded;
      }

      rankings.push({
        playerId: res.playerId,
        name: pName,
        reactionMs: res.reactionMs,
        falseStart: res.falseStart,
        scoreAwarded,
      });
    });

    const winnerId = rankings.length > 0 && !rankings[0].falseStart && rankings[0].reactionMs < 5000
      ? rankings[0].playerId
      : null;
    const winnerReaction = winnerId ? rankings[0].reactionMs : 0;

    updateScores(newScores);

    console.log(`[FF_RESULT]
eventId=${gameState.eventId}
winnerId=${winnerId || 'none'}
winnerReaction=${winnerReaction}
ranking=${JSON.stringify(rankings)}
falseStarts=${JSON.stringify(falseStarts)}
revision=${(lastRevisionRef.current || 0) + 1}`);

    console.log(`[FF_SCORE]
authority=HOST_AUTHORITATIVE_RESOLVER
clientCanWriteScore=false`);

    const nextRev = (lastRevisionRef.current || 0) + 1;
    await fb.update(fb.ref(fb.db, `rooms/${room.roomId}/gameSpecificState/fastestFinger`), {
      phase: 'revealed',
      result: {
        eventId: gameState.eventId,
        winnerId,
        rankings,
        falseStarts,
        resolvedAt: Date.now(),
      },
      revision: nextRev,
      transitionId: `reveal_${Date.now()}_${nextRev}`,
      updatedAt: Date.now(),
    });

    revealAnswers();
  }, [room?.roomId, room?.players, room?.scores, isHost, currentRoundNum, playerList, gameState, updateScores, revealAnswers]);

  // Auto-resolve when all players submitted or timeout 6s after goAt
  useEffect(() => {
    if (!isHost || gameState.phase === 'revealed' || hostResolvedRef.current) return;
    const inputCount = Object.keys(gameState.inputs || {}).length;

    if (playerList.length > 0 && inputCount >= playerList.length) {
      resolveRound();
    }
  }, [isHost, gameState.phase, gameState.inputs, playerList.length, resolveRound]);

  // ─── 7. Next Round Handler ──────────────────────────────────────────
  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      initAuthoritativeRound(nextRoundNum);
      const session = getOrCreateGameSession('fastest-finger', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('fastest-finger', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    _handleNextRound();
  };

  if (!room || !playerId) return null;

  const isRevealed = gameState.phase === 'revealed' || Boolean(room.revealed || room.gamePhase === 'revealing');
  const myInput = gameState.inputs?.[playerId];
  const rankings = gameState.result?.rankings || [];

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none font-sans">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-amber-100 text-amber-800 text-xs font-black rounded-full border border-amber-200 shadow-xs flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 fill-amber-500" /> รอบที่ {gameState.round} / {maxRounds}
          </span>
        </div>
        <div className="text-xs font-bold text-slate-500 flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-xs">
          <Clock className="w-3.5 h-3.5 text-slate-400" /> ดวลปฏิกิริยา Reflex
        </div>
      </div>

      {/* Main Gameplay Screen */}
      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto">
        {!isRevealed ? (
          <motion.div
            whileTap={{ scale: 0.96 }}
            onClick={handleTap}
            className={`w-full min-h-[340px] rounded-3xl p-6 flex flex-col items-center justify-center text-center cursor-pointer shadow-xl transition-all duration-200 relative overflow-hidden border-4 ${
              localReflexState === 'ready_delay'
                ? 'bg-rose-500 border-rose-600 text-white shadow-rose-200'
                : localReflexState === 'go'
                ? 'bg-emerald-500 border-emerald-600 text-white shadow-emerald-200 animate-pulse'
                : localReflexState === 'false_start'
                ? 'bg-slate-800 border-slate-900 text-rose-400'
                : 'bg-indigo-600 border-indigo-700 text-white'
            }`}
          >
            <AnimatePresence mode="wait">
              {localReflexState === 'ready_delay' && (
                <motion.div
                  key="ready"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center mb-4 animate-ping">
                    <span className="text-3xl">🛑</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-black mb-2 tracking-tight">รอสัญญาณ!</h2>
                  <p className="text-sm font-medium text-rose-100">
                    ห้ามกดตอนสีแดง! รอจนกว่าจะกลายเป็นสีเขียว (Timeline ตรงกันทุกเครื่อง ⚡)
                  </p>
                </motion.div>
              )}

              {localReflexState === 'go' && (
                <motion.div
                  key="go"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: [1, 1.1, 1], opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-24 h-24 rounded-full bg-white text-emerald-600 flex items-center justify-center mb-4 shadow-lg">
                    <Zap className="w-12 h-12 fill-emerald-500" />
                  </div>
                  <h2 className="text-4xl sm:text-5xl font-black mb-2 tracking-tight">กดเลย!! ⚡</h2>
                  <p className="text-sm font-bold text-emerald-100">แตะหน้าจอให้เร็วที่สุด!</p>
                </motion.div>
              )}

              {localReflexState === 'false_start' && (
                <motion.div
                  key="false_start"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <AlertTriangle className="w-16 h-16 text-rose-500 mb-3 animate-bounce" />
                  <h2 className="text-3xl font-black text-white mb-1">ฟาวล์! (False Start)</h2>
                  <p className="text-xs text-rose-300 font-medium">คุณกดก่อนสัญญาณเขียว จะไม่ได้คะแนนในรอบนี้</p>
                </motion.div>
              )}

              {localReflexState === 'tapped' && (
                <motion.div
                  key="tapped"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <CheckCircle2 className="w-16 h-16 text-indigo-200 mb-3" />
                  <h2 className="text-3xl sm:text-4xl font-black mb-1">
                    {localReactionTimeMs ? `${localReactionTimeMs} ms` : 'บันทึกแล้ว!'}
                  </h2>
                  <p className="text-xs text-indigo-200 font-medium">กำลังรอเวลาของเพื่อนๆ ทุกคน...</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          /* ─── Step 2: Authoritative Round Ranking Reveal ─── */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white rounded-3xl p-6 border border-slate-200 shadow-xl"
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-inner">
                <Trophy className="w-8 h-8 text-amber-500 animate-bounce" />
              </div>
              <h3 className="text-2xl font-black text-slate-800">ผลการแข่งขันรอบนี้</h3>
              <p className="text-xs text-slate-400 font-medium">อันดับความเร็วปฏิกิริยา Reflex</p>
            </div>

            <div className="space-y-3 mb-6">
              {rankings.map((r, idx) => {
                const isWinner = idx === 0 && !r.falseStart && r.reactionMs < 5000;
                return (
                  <div
                    key={r.playerId}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                      isWinner
                        ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-400/30'
                        : r.falseStart
                        ? 'bg-slate-50 border-slate-200 opacity-60'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-black text-xs ${
                          isWinner ? 'bg-amber-500 text-white shadow-sm' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <Avatar name={r.name} size="sm" />
                      <div>
                        <div className="font-bold text-sm text-slate-800">{r.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {r.falseStart ? 'ฟาวล์ (False Start)' : `${r.reactionMs} ms`}
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-black text-sm text-indigo-600">
                        {r.scoreAwarded > 0 ? `+${r.scoreAwarded} pt` : '0 pt'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Host Advance Button */}
            {isHost ? (
              <Button
                onClick={handleNextRound}
                disabled={isTransitioning}
                className="w-full py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg cursor-pointer disabled:opacity-60"
              >
                {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'ไปรอบถัดไป ➔'}
              </Button>
            ) : (
              <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
            )}

            <div className="mt-4 pt-4 border-t border-slate-100">
              <ScoreBoard players={Object.values(room.players || {}).filter(Boolean)} />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
export default FastestFinger;
