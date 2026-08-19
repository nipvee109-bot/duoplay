import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Brain, Trophy, Sparkles, CheckCircle2 } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

const EMOJIS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮'];

function generateMemorySequence(length: number = 4) {
  const sequence: string[] = [];
  const shuffled = [...EMOJIS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < length; i++) {
    sequence.push(shuffled[i % shuffled.length]);
  }
  return sequence;
}

export function MemoryMatch() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [phase, setPhase] = useState<'memorize' | 'recall'>('memorize');
  const [countdown, setCountdown] = useState(4);
  const [userSequence, setUserSequence] = useState<string[]>([]);
  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const seq = generateMemorySequence(3 + Math.min(nextRoundNum, 3));
      return normalizeQuestion({
        id: `mm-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: จำลำดับอิโมจิให้แม่น!`,
        options: seq,
        answer: seq.join(' '),
      });
    },
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hasSubmitted = playerId ? Boolean(answers[playerId]) : false;

  const targetSequence = room?.currentQuestion?.options || ['🐶', '🐱', '🐭', '🐰'];
  const correctAnswer = room?.currentQuestion?.answer || targetSequence.join(' ');

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const seq = generateMemorySequence(4);
      nextRound(normalizeQuestion({
        id: `mm-${(room.currentRound || 0) + 1}`,
        text: 'รอบที่ 1: จำลำดับอิโมจิให้แม่น!',
        options: seq,
        answer: seq.join(' '),
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Memorize phase countdown
  useEffect(() => {
    if (isAnswering) {
      setPhase('memorize');
      setCountdown(4);
      setUserSequence([]);

      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setPhase('recall');
            sound.playBeep(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [room?.currentRound, isAnswering]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  const handlePickEmoji = (emoji: string) => {
    if (phase !== 'recall' || hasSubmitted) return;
    sound.playClick();

    const next = [...userSequence, emoji];
    setUserSequence(next);

    if (next.length >= targetSequence.length) {
      sound.playSuccess();
      submitAnswer(next.join(' '));
    }
  };

  const handleResetSequence = () => {
    if (hasSubmitted) return;
    setUserSequence([]);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center font-black">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">จำให้แม่น (Memory Match)</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className="bg-pink-50 text-pink-700 px-3 py-1.5 rounded-xl border border-pink-200 font-bold text-xs">
          {phase === 'memorize' ? `👀 จดจำ (${countdown}s)` : hasSubmitted ? '✓ ตอบแล้ว' : '🤔 กดเรียงลำดับ'}
        </div>
      </div>

      {/* Memory Arena */}
      {isAnswering && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
        >
          {phase === 'memorize' ? (
            <div className="space-y-6 w-full">
              <div>
                <span className="text-xs font-black bg-amber-100 text-amber-700 px-3 py-1 rounded-full uppercase tracking-wider">
                  Memorize Phase
                </span>
                <h2 className="text-2xl font-black text-slate-800 mt-2">จำลำดับอิโมจิต่อไปนี้! ({countdown}s)</h2>
              </div>

              <div className="flex gap-3 justify-center items-center py-4">
                {targetSequence.map((emoji, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="w-16 h-16 bg-pink-50 border-2 border-pink-200 rounded-2xl flex items-center justify-center text-4xl shadow-md"
                  >
                    {emoji}
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 w-full">
              <div>
                <span className="text-xs font-black bg-pink-100 text-pink-700 px-3 py-1 rounded-full uppercase tracking-wider">
                  Recall Phase
                </span>
                <h2 className="text-2xl font-black text-slate-800 mt-2">กดเรียงลำดับตามที่จำได้!</h2>
              </div>

              {/* Player selected slots */}
              <div className="flex gap-2.5 justify-center items-center min-h-[64px] bg-slate-50 p-2 rounded-2xl border border-slate-200">
                {targetSequence.map((_, idx) => (
                  <div
                    key={idx}
                    className="w-12 h-12 bg-white border-2 border-slate-200 rounded-xl flex items-center justify-center text-2xl shadow-inner font-bold text-slate-400"
                  >
                    {userSequence[idx] || (idx + 1)}
                  </div>
                ))}
              </div>

              {!hasSubmitted ? (
                <>
                  <div className="grid grid-cols-4 gap-2 w-full">
                    {Array.from(new Set([...targetSequence, ...EMOJIS.slice(0, 6)])).map((emoji, idx) => (
                      <motion.button
                        key={idx}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handlePickEmoji(emoji)}
                        className="p-3 bg-white hover:bg-pink-50 border-2 border-slate-200 hover:border-pink-400 rounded-xl text-3xl flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        {emoji}
                      </motion.button>
                    ))}
                  </div>

                  {userSequence.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetSequence}
                      className="text-xs text-rose-500 hover:underline font-bold"
                    >
                      ↺ ล้างคำตอบแล้วกดใหม่
                    </button>
                  )}
                </>
              ) : (
                <div className="text-xs bg-slate-100 text-slate-600 px-4 py-3 rounded-2xl border border-slate-200 w-full">
                  คำตอบของคุณ: <strong className="text-pink-600 font-bold">{answers[playerId]}</strong> (รอเพื่อนๆ...)
                </div>
              )}
            </div>
          )}
        </motion.div>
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
            <h3 className="text-xl font-black text-slate-800">เฉลยลำดับที่ถูกต้อง 🧠</h3>
            <div className="flex gap-2 justify-center items-center mt-3">
              {targetSequence.map((e, idx) => (
                <span key={idx} className="text-3xl bg-pink-50 p-2 rounded-xl border border-pink-200 shadow-xs">
                  {e}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {allPlayers.map((p) => {
              const isCorrect = answers[p.playerId] === correctAnswer;
              return (
                <div
                  key={p.playerId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                    isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800 text-sm truncate max-w-[120px]">{p.name}</span>
                  </div>
                  <span className={`font-black text-sm ${isCorrect ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {answers[p.playerId] || '-'} {isCorrect && '✓ ถูกเป๊ะ'}
                  </span>
                </div>
              );
            })}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-pink-600 hover:bg-pink-700 text-white rounded-2xl shadow-lg cursor-pointer"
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
