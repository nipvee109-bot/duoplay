import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Calculator, Trophy, Zap, Clock } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

function generateMathProblem() {
  const ops = ['+', '-', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let num1 = 0;
  let num2 = 0;
  let answer = 0;

  if (op === '+') {
    num1 = Math.floor(Math.random() * 45) + 10;
    num2 = Math.floor(Math.random() * 45) + 10;
    answer = num1 + num2;
  } else if (op === '-') {
    num1 = Math.floor(Math.random() * 50) + 20;
    num2 = Math.floor(Math.random() * (num1 - 5)) + 5;
    answer = num1 - num2;
  } else {
    num1 = Math.floor(Math.random() * 12) + 3;
    num2 = Math.floor(Math.random() * 9) + 2;
    answer = num1 * num2;
  }

  // Generate 3 distractors
  const distractors = new Set<number>();
  while (distractors.size < 3) {
    const offset = (Math.floor(Math.random() * 7) + 1) * (Math.random() < 0.5 ? 1 : -1);
    const d = answer + offset;
    if (d !== answer && d > 0) distractors.add(d);
  }

  const options = Array.from(distractors).concat(answer).sort(() => Math.random() - 0.5);

  return {
    text: `${num1} ${op} ${num2} = ?`,
    answer: answer.toString(),
    options: options.map(String),
  };
}

export function FastMath() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [selected, setSelected] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(8);
  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const prob = generateMathProblem();
      return normalizeQuestion({
        id: `fm-${nextRoundNum}`,
        text: prob.text,
        answer: prob.answer,
        options: prob.options,
        timeLimit: 8,
      });
    },
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hasSubmitted = playerId ? Boolean(answers[playerId]) : false;

  const currentText = room?.currentQuestion?.text || '12 + 15 = ?';
  const currentOptions = room?.currentQuestion?.options || ['25', '27', '30', '22'];
  const correctAnswer = room?.currentQuestion?.answer || '27';

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const prob = generateMathProblem();
      nextRound(normalizeQuestion({
        id: `fm-${(room.currentRound || 0) + 1}`,
        text: prob.text,
        answer: prob.answer,
        options: prob.options,
        timeLimit: 8,
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Timer per round
  useEffect(() => {
    if (isAnswering) {
      setSelected(null);
      setTimeLeft(8);
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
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

  const handleSelect = (opt: string) => {
    if (!room || !playerId || hasSubmitted) return;
    sound.playClick();
    setSelected(opt);
    submitAnswer(opt);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-black">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">คิดเลขเร็วสายฟ้า</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border font-bold text-xs ${
          timeLeft <= 3 ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse' : 'bg-slate-100 text-slate-700 border-slate-200'
        }`}>
          <Clock className="w-3.5 h-3.5" />
          <span>{timeLeft}s</span>
        </div>
      </div>

      {/* Arena */}
      {isAnswering && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
        >
          <div>
            <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full uppercase tracking-wider">
              Speed Calculation
            </span>
            <div className="text-4xl sm:text-5xl font-black text-slate-900 mt-4 tracking-tight py-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
              {currentText}
            </div>
          </div>

          {!hasSubmitted ? (
            <div className="grid grid-cols-2 gap-3 w-full">
              {currentOptions.map((opt, idx) => (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelect(opt)}
                  className="py-5 font-black text-2xl bg-white hover:bg-indigo-50 border-2 border-slate-200 hover:border-indigo-500 text-slate-800 rounded-2xl shadow-sm cursor-pointer transition-all"
                >
                  {opt}
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="text-xs bg-slate-100 text-slate-600 px-4 py-3 rounded-2xl border border-slate-200 w-full">
              คำตอบของคุณ: <strong className="text-indigo-600 font-bold">{answers[playerId]}</strong> (รอเพื่อนๆ...)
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
            <h3 className="text-xl font-black text-slate-800">เฉลยคำตอบที่ถูกต้อง 🎉</h3>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              {correctAnswer}
            </p>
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
                    {answers[p.playerId] || '-'} {isCorrect && '✓ ถูกต้อง'}
                  </span>
                </div>
              );
            })}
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
