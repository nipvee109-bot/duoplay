import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { ScorePop } from '../../components/game/ScorePop';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Zap, Clock, Trophy, AlertTriangle, CheckCircle2, Play, Flame } from 'lucide-react';
import { getSafeMaxRounds, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

type ReflexState = 'waiting' | 'ready_delay' | 'go' | 'false_start' | 'tapped';

export function FastestFinger() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [reflexState, setReflexState] = useState<ReflexState>('waiting');
  const [reactionTimeMs, setReactionTimeMs] = useState<number | null>(null);
  const [scorePopPoints, setScorePopPoints] = useState(0);
  const [scorePopType, setScorePopType] = useState<'correct' | 'wrong' | 'bonus'>('correct');
  const [scoreTrigger, setScoreTrigger] = useState(0);

  const goSignalTimeRef = useRef<number>(0);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hostInitRef = useRef(false);
  const scoreCalculatedRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('fastest-finger', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('fastest-finger', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
      return buildSafeQuestion(q);
    },
  });

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('fastest-finger', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('fastest-finger', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(buildSafeQuestion(q));
    }
  }, [room?.gamePhase, isHost]);

  // Reset round state on round change
  useEffect(() => {
    if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
    scoreCalculatedRef.current = false;
    setReactionTimeMs(null);
    setReflexState('ready_delay');

    // Deterministic random delay between 1.8s and 4.2s based on session + round
    const seedNum = (Number(room?.currentRound || 1) * 9301 + 49297) % 233280;
    const delayMs = 1800 + (seedNum % 2400);

    delayTimerRef.current = setTimeout(() => {
      goSignalTimeRef.current = Date.now();
      setReflexState('go');
      sound.playSuccess();
      hapticService.light();
    }, delayMs);

    return () => {
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
    };
  }, [room?.currentRound]);

  // Handle tap
  const handleTap = () => {
    if (reflexState === 'ready_delay') {
      // False start! Tapped before GO signal
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
      setReflexState('false_start');
      sound.playError();
      hapticService.error();
      submitAnswer(JSON.stringify({ time: 99999, falseStart: true }));
      return;
    }

    if (reflexState === 'go') {
      const now = Date.now();
      const elapsed = Math.max(1, now - goSignalTimeRef.current);
      setReactionTimeMs(elapsed);
      setReflexState('tapped');
      sound.playClick();
      hapticService.success();
      submitAnswer(JSON.stringify({ time: elapsed, falseStart: false }));
    }
  };

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const allSubmitted = (room?.submittedPlayers || []).length >= Object.keys(room?.players || {}).length;

  // Auto-reveal when all players submitted
  useEffect(() => {
    if (allSubmitted && !isRevealed && isHost && room?.gamePhase !== 'revealing') {
      revealAnswers();
    }
  }, [allSubmitted, isRevealed, isHost]);

  // Calculate scores once revealed on host
  useEffect(() => {
    if (isRevealed && !scoreCalculatedRef.current && isHost && room?.answers) {
      scoreCalculatedRef.current = true;
      const playerResults: { playerId: string; time: number; falseStart: boolean }[] = [];

      for (const [pId, rawAns] of Object.entries(room.answers)) {
        try {
          const parsed = JSON.parse(rawAns);
          playerResults.push({
            playerId: pId,
            time: parsed.time || 99999,
            falseStart: Boolean(parsed.falseStart),
          });
        } catch {
          playerResults.push({ playerId: pId, time: 99999, falseStart: true });
        }
      }

      // Sort by valid fastest reaction time
      playerResults.sort((a, b) => {
        if (a.falseStart && !b.falseStart) return 1;
        if (!a.falseStart && b.falseStart) return -1;
        return a.time - b.time;
      });

      const currentScores = room.scores || {};
      const newScores = { ...currentScores };
      const scoreTiers = [1000, 600, 300, 100];

      playerResults.forEach((res, rank) => {
        if (!res.falseStart && res.time < 5000) {
          const award = scoreTiers[rank] || 50;
          newScores[res.playerId] = (newScores[res.playerId] || 0) + award;
        }
      });

      updateScores(newScores);
    }
  }, [isRevealed, isHost, room?.answers]);

  // Parse round answers for ranking display
  const parsedRankings = Object.entries(room?.answers || {}).map(([pId, rawAns]) => {
    let time = 99999;
    let falseStart = false;
    try {
      const parsed = JSON.parse(rawAns);
      time = parsed.time;
      falseStart = Boolean(parsed.falseStart);
    } catch {}
    return {
      playerId: pId,
      name: room?.players?.[pId]?.name || 'ผู้เล่น',
      time,
      falseStart,
    };
  }).sort((a, b) => {
    if (a.falseStart && !b.falseStart) return 1;
    if (!a.falseStart && b.falseStart) return -1;
    return a.time - b.time;
  });

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-amber-100 text-amber-800 text-xs font-black rounded-full border border-amber-200 shadow-xs flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 fill-amber-500" /> รอบที่ {currentRoundNum} / {maxRounds}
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
            className={`w-full min-h-[320px] rounded-3xl p-6 flex flex-col items-center justify-center text-center cursor-pointer shadow-xl transition-all duration-200 relative overflow-hidden border-4 ${
              reflexState === 'ready_delay'
                ? 'bg-rose-500 border-rose-600 text-white shadow-rose-200'
                : reflexState === 'go'
                ? 'bg-emerald-500 border-emerald-600 text-white shadow-emerald-200 animate-pulse'
                : reflexState === 'false_start'
                ? 'bg-slate-800 border-slate-900 text-rose-400'
                : 'bg-indigo-600 border-indigo-700 text-white'
            }`}
          >
            <AnimatePresence mode="wait">
              {reflexState === 'ready_delay' && (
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
                  <p className="text-sm font-medium text-rose-100">ห้ามกดตอนสีแดง! รอจนกว่าจะกลายเป็นสีเขียว</p>
                </motion.div>
              )}

              {reflexState === 'go' && (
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
                  <h2 className="text-4xl sm:text-5xl font-black mb-2 tracking-tight uppercase">กดเลยยยยย! ⚡</h2>
                  <p className="text-sm font-bold text-emerald-100">แตะหน้าจอให้เร็วที่สุด!</p>
                </motion.div>
              )}

              {reflexState === 'tapped' && (
                <motion.div
                  key="tapped"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center mb-3">
                    <CheckCircle2 className="w-8 h-8 text-emerald-300" />
                  </div>
                  <h3 className="text-2xl font-black mb-1">บันทึกเวลาแล้ว!</h3>
                  <div className="text-4xl font-black tracking-tight text-amber-300 mb-2">
                    {reactionTimeMs} <span className="text-xl font-bold text-white">ms</span>
                  </div>
                  <p className="text-xs text-indigo-100">กำลังรอเพื่อนๆ ตอบให้ครบ...</p>
                </motion.div>
              )}

              {reflexState === 'false_start' && (
                <motion.div
                  key="false"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mb-3">
                    <AlertTriangle className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-black text-rose-400 mb-1">ฟาวล์! กดเร็วเกินไป ❌</h3>
                  <p className="text-xs text-slate-400">คุณกดก่อนสัญญาณไฟเขียว (รอบนี้ได้ 0 คะแนน)</p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) : (
          /* Round Result Podium */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white rounded-3xl p-6 border border-slate-200 shadow-xl"
          >
            <div className="text-center mb-5">
              <div className="inline-flex p-3 bg-amber-100 text-amber-700 rounded-2xl mb-2">
                <Trophy className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-black text-slate-800">ผลการประลองความไวรอบนี้!</h3>
              <p className="text-xs font-bold text-slate-400">จัดอันดับตามความเร็วปฏิกิริยาสะท้อน</p>
            </div>

            <div className="space-y-2 mb-6">
              {parsedRankings.map((res, idx) => (
                <div
                  key={res.playerId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                    idx === 0 && !res.falseStart
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-slate-50 border-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm w-5 text-center">
                      {idx === 0 && !res.falseStart ? '🥇' : idx === 1 && !res.falseStart ? '🥈' : idx === 2 && !res.falseStart ? '🥉' : `${idx + 1}`}
                    </span>
                    <span className="font-bold text-sm">{res.name}</span>
                  </div>
                  <div className="text-right">
                    {res.falseStart ? (
                      <span className="text-xs font-black text-rose-500 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                        ฟาวล์ ❌
                      </span>
                    ) : (
                      <span className="font-mono font-black text-sm text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                        {res.time} ms
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Host Advance Button */}
            {isHost && (
              <Button
                onClick={handleNextRound}
                disabled={isTransitioning}
                className="w-full py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg"
              >
                {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'ไปข้อถัดไป ➔'}
              </Button>
            )}
          </motion.div>
        )}
      </div>

      <ScorePop
        trigger={scoreTrigger}
        points={scorePopPoints}
        type={scorePopType}
      />
    </div>
  );
}
