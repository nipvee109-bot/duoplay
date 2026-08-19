import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Target, Trophy, Zap, Crosshair, Sparkles, Clock } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

interface TargetItem {
  id: number;
  x: number; // 10% - 85%
  y: number; // 15% - 80%
  size: number; // 48 - 72 px
  points: number;
  speed: number;
  color: string;
  type: 'gold' | 'red' | 'blue';
}

export function TargetRush() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [combo, setCombo] = useState(0);
  const [targets, setTargets] = useState<TargetItem[]>([]);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFinishedLocal, setHasFinishedLocal] = useState(false);

  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);
  const spawnTimerRef = useRef<any>(null);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      return normalizeQuestion({
        id: `tr-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: ตามล่าเป้าหมาย!`,
        timeLimit: 15,
      });
    },
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      nextRound(normalizeQuestion({
        id: `tr-${(room.currentRound || 0) + 1}`,
        text: 'รอบที่ 1: ตามล่าเป้าหมาย!',
        timeLimit: 15,
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Round reset & countdown timer
  useEffect(() => {
    if (isAnswering) {
      setScore(0);
      setHits(0);
      setCombo(0);
      setTimeLeft(15);
      setIsPlaying(true);
      setHasFinishedLocal(false);
      setTargets([]);

      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsPlaying(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [room?.currentRound, isAnswering]);

  // Target spawner
  useEffect(() => {
    if (!isPlaying) {
      if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
      return;
    }

    const spawnTarget = () => {
      const types: ('gold' | 'red' | 'blue')[] = ['gold', 'red', 'red', 'blue', 'blue'];
      const chosenType = types[Math.floor(Math.random() * types.length)];
      const newTarget: TargetItem = {
        id: Date.now() + Math.random(),
        x: 10 + Math.random() * 70,
        y: 15 + Math.random() * 65,
        size: chosenType === 'gold' ? 44 : chosenType === 'blue' ? 56 : 64,
        points: chosenType === 'gold' ? 30 : chosenType === 'blue' ? 20 : 10,
        speed: 1,
        color: chosenType === 'gold' ? '#f59e0b' : chosenType === 'blue' ? '#3b82f6' : '#ef4444',
        type: chosenType,
      };

      setTargets((prev) => [...prev.slice(-6), newTarget]);
    };

    spawnTarget();
    spawnTimerRef.current = setInterval(spawnTarget, 900);

    return () => {
      if (spawnTimerRef.current) clearInterval(spawnTimerRef.current);
    };
  }, [isPlaying]);

  // When time runs out, auto-submit score
  useEffect(() => {
    if (timeLeft === 0 && isPlaying === false && !hasFinishedLocal && playerId && room) {
      setHasFinishedLocal(true);
      sound.playSuccess();
      submitAnswer(`${score} แต้ม (${hits} เป้า)`);

      // If host, check if all submitted
      if (isHost) {
        setTimeout(() => {
          revealAnswers();
        }, 1500);
      }
    }
  }, [timeLeft, isPlaying, hasFinishedLocal, playerId, room?.roomId, score, hits, isHost]);

  const handleHit = (target: TargetItem, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (!isPlaying) return;

    sound.playClick();
    const comboBonus = Math.min(combo * 5, 25);
    const addedPoints = target.points + comboBonus;

    setScore((prev) => prev + addedPoints);
    setHits((prev) => prev + 1);
    setCombo((prev) => prev + 1);

    // Remove hit target
    setTargets((prev) => prev.filter((t) => t.id !== target.id));
  };

  const handleMiss = () => {
    if (!isPlaying) return;
    setCombo(0);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-black">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Target Rush</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-amber-50 text-amber-700 px-3 py-1.5 rounded-xl border border-amber-200 font-bold text-sm">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{score} แต้ม</span>
          </div>

          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-bold text-sm ${
            timeLeft <= 5 ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse' : 'bg-slate-100 text-slate-700 border-slate-200'
          }`}>
            <Clock className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* Target Arena Screen */}
      {isAnswering && (
        <div
          onClick={handleMiss}
          className="relative w-full aspect-4/3 sm:aspect-16/10 bg-slate-900 rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden cursor-crosshair flex-1 min-h-[340px]"
        >
          {/* Background Grid Pattern */}
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px]" />

          {/* Combo Indicator */}
          {combo > 1 && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-4 left-4 bg-amber-500/90 text-white px-3 py-1 rounded-full text-xs font-black shadow-lg flex items-center gap-1 z-10"
            >
              <Sparkles className="w-3.5 h-3.5" />
              COMBO x{combo}!
            </motion.div>
          )}

          {/* Interactive Targets */}
          <AnimatePresence>
            {targets.map((t) => (
              <motion.button
                key={t.id}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [1, 1.1, 1], opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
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

          {/* Game Over Overlay inside arena */}
          {timeLeft === 0 && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center text-white text-center p-6 z-20">
              <Trophy className="w-12 h-12 text-amber-400 mb-2 animate-bounce" />
              <h2 className="text-2xl font-black mb-1">หมดเวลา!</h2>
              <p className="text-slate-300 text-sm mb-4">คุณยิงโดนไป {hits} เป้า ได้คะแนนรวม {score} แต้ม</p>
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
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">ผลการประลองความเร็วรอบนี้ 🎯</h3>
            <p className="text-xs text-slate-500 mt-1">ใครคือสไนเปอร์สายตาเหยี่ยวประจำห้อง?</p>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {allPlayers.map((p, idx) => (
              <div
                key={p.playerId}
                className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-bold text-slate-400 text-xs w-4">#{idx + 1}</span>
                  <Avatar name={p.name} size="sm" />
                  <span className="font-bold text-slate-800 text-sm truncate max-w-[120px]">{p.name}</span>
                </div>
                <span className="font-black text-indigo-600 text-sm">
                  {answers[p.playerId] || '0 แต้ม'}
                </span>
              </div>
            ))}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg cursor-pointer"
              onClick={safeNext}
              disabled={isTransitioning}
            >
              รอบถัดไป ➔
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
