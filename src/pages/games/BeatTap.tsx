import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Music, Zap, Trophy, Sparkles, Volume2 } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

interface BeatLane {
  id: number;
  lane: number; // 0, 1, 2, 3
  y: number; // 0% to 100%
  hit: boolean;
  type: 'normal' | 'gold';
}

export function BeatTap() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; color: string } | null>(null);
  const [beats, setBeats] = useState<BeatLane[]>([]);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFinishedLocal, setHasFinishedLocal] = useState(false);

  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);
  const animFrameRef = useRef<number | null>(null);
  const lastSpawnRef = useRef<number>(0);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      return normalizeQuestion({
        id: `bt-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: แตะตามจังหวะ Beat Tap!`,
        timeLimit: 20,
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
        id: `bt-${(room.currentRound || 0) + 1}`,
        text: 'รอบที่ 1: แตะตามจังหวะ Beat Tap!',
        timeLimit: 20,
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Round loop & timer
  useEffect(() => {
    if (isAnswering) {
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setTimeLeft(20);
      setIsPlaying(true);
      setHasFinishedLocal(false);
      setBeats([]);
      lastSpawnRef.current = Date.now();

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

  // Game loop for falling beats
  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let lastTime = performance.now();

    const loop = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;

      // Spawn beat every 450ms
      if (Date.now() - lastSpawnRef.current > 450) {
        lastSpawnRef.current = Date.now();
        const lane = Math.floor(Math.random() * 4);
        const isGold = Math.random() < 0.2;
        setBeats((prev) => [
          ...prev.filter((b) => b.y < 110),
          { id: Date.now() + Math.random(), lane, y: 0, hit: false, type: isGold ? 'gold' : 'normal' },
        ]);
      }

      // Update positions
      setBeats((prev) =>
        prev
          .map((b) => ({ ...b, y: b.y + 60 * delta }))
          .filter((b) => {
            if (b.y >= 100 && !b.hit) {
              setCombo(0);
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
    };
  }, [isPlaying]);

  // Submission on time out
  useEffect(() => {
    if (timeLeft === 0 && isPlaying === false && !hasFinishedLocal && playerId && room) {
      setHasFinishedLocal(true);
      sound.playSuccess();
      submitAnswer(`${score} แต้ม (Max Combo ${maxCombo})`);

      if (isHost) {
        setTimeout(() => {
          revealAnswers();
        }, 1500);
      }
    }
  }, [timeLeft, isPlaying, hasFinishedLocal, playerId, room?.roomId, score, maxCombo, isHost]);

  const handleLaneTap = (laneIndex: number) => {
    if (!isPlaying) return;

    sound.playClick();

    // Find the closest unhit beat in this lane around the hit line (75% - 95%)
    const hitZoneMin = 65;
    const hitZoneMax = 95;
    const perfectMin = 75;
    const perfectMax = 88;

    const targetBeat = beats.find((b) => b.lane === laneIndex && !b.hit && b.y >= hitZoneMin && b.y <= hitZoneMax);

    if (targetBeat) {
      const isPerfect = targetBeat.y >= perfectMin && targetBeat.y <= perfectMax;
      const pts = (isPerfect ? 50 : 25) * (targetBeat.type === 'gold' ? 2 : 1);

      setScore((prev) => prev + pts + combo * 5);
      setCombo((prev) => {
        const next = prev + 1;
        if (next > maxCombo) setMaxCombo(next);
        return next;
      });

      setFeedback({
        text: isPerfect ? 'PERFECT! ✨' : 'GREAT! 👍',
        color: isPerfect ? 'text-amber-400' : 'text-emerald-400',
      });

      setBeats((prev) => prev.map((b) => (b.id === targetBeat.id ? { ...b, hit: true } : b)));
    } else {
      // Miss tap
      setCombo(0);
      setFeedback({ text: 'MISS!', color: 'text-rose-500' });
    }
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-xs mb-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-black">
            <Music className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Beat Tap</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-xl border border-amber-200 font-black text-sm">
            <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{score}</span>
          </div>

          <div className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl border border-slate-200 font-bold text-sm">
            {timeLeft}s
          </div>
        </div>
      </div>

      {/* Rhythm Highway Arena */}
      {isAnswering && (
        <div className="relative w-full aspect-3/4 max-h-[460px] bg-slate-950 rounded-3xl border-4 border-slate-800 shadow-2xl overflow-hidden flex flex-col justify-between p-2">
          {/* Combo & Feedback Overlay */}
          <div className="absolute top-4 inset-x-0 flex flex-col items-center pointer-events-none z-20">
            {combo > 1 && (
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                className="text-amber-400 font-black text-xl tracking-wider drop-shadow-md flex items-center gap-1"
              >
                <Sparkles className="w-5 h-5" /> {combo} COMBO!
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
              <div key={laneIdx} className="relative h-full bg-slate-900/60 rounded-xl border-x border-slate-800/80 overflow-hidden">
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
                          ? 'bg-linear-to-b from-amber-300 to-amber-500 border border-amber-200 text-amber-950 shadow-amber-500/50'
                          : 'bg-linear-to-b from-indigo-400 to-indigo-600 border border-indigo-300 text-white shadow-indigo-500/50'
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
            <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center text-white text-center p-6 z-30">
              <Trophy className="w-12 h-12 text-amber-400 mb-2 animate-bounce" />
              <h2 className="text-2xl font-black mb-1">จบรอบดนตรี!</h2>
              <p className="text-slate-300 text-sm mb-4">คะแนนรวม {score} แต้ม (Max Combo: {maxCombo})</p>
              <div className="text-xs bg-indigo-900/60 text-indigo-200 px-4 py-2 rounded-full border border-indigo-500/40">
                ⏳ กำลังรวบรวมคะแนนจากทุกคน...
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
            <h3 className="text-xl font-black text-slate-800">ผลคะแนน Beat Tap 🎵</h3>
            <p className="text-xs text-slate-500 mt-1">ใครคือเซียนจังหวะดนตรีแห่งค่ำคืนนี้?</p>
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
