import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { ArrowUpDown, Trophy, ArrowUp, ArrowDown } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

export function HigherOrLower() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [currentCard, setCurrentCard] = useState(7);
  const [selected, setSelected] = useState<'higher' | 'lower' | null>(null);
  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const cardNum = Math.floor(Math.random() * 10) + 2; // 2 to 11
      const nextCardNum = Math.floor(Math.random() * 12) + 1;
      return normalizeQuestion({
        id: `hl-${nextRoundNum}`,
        text: `ไพ่ปัจจุบันคือ [ ${cardNum} ] — ไพ่ใบถัดไปจะ สูงกว่า หรือ ต่ำกว่า?`,
        optionA: cardNum.toString(),
        optionB: nextCardNum.toString(),
      });
    },
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hasSubmitted = playerId ? Boolean(answers[playerId]) : false;

  const baseCard = parseInt(room?.currentQuestion?.optionA || '7', 10);
  const nextCard = parseInt(room?.currentQuestion?.optionB || '9', 10);

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const cardNum = Math.floor(Math.random() * 8) + 3;
      const nextCardNum = Math.floor(Math.random() * 12) + 1;
      nextRound(normalizeQuestion({
        id: `hl-${(room.currentRound || 0) + 1}`,
        text: `ไพ่ปัจจุบันคือ [ ${cardNum} ] — ไพ่ใบถัดไปจะ สูงกว่า หรือ ต่ำกว่า?`,
        optionA: cardNum.toString(),
        optionB: nextCardNum.toString(),
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Reset state on new round
  useEffect(() => {
    if (isAnswering) {
      setSelected(null);
    }
  }, [room?.currentRound, isAnswering]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  const handleGuess = (guess: 'higher' | 'lower') => {
    if (!room || !playerId || hasSubmitted) return;
    sound.playClick();
    setSelected(guess);
    const label = guess === 'higher' ? '🔺 ทายว่าสูงกว่า' : '🔻 ทายว่าต่ำกว่า';
    submitAnswer(label);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center font-black">
            <ArrowUpDown className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">สูงหรือต่ำ (Higher/Lower)</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl border border-indigo-200 font-bold text-xs">
          {hasSubmitted ? '✓ ทายแล้ว' : '⏳ รอทาย'}
        </div>
      </div>

      {/* Card Arena */}
      {isAnswering && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
        >
          <div>
            <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full uppercase tracking-wider">
              Card Guessing
            </span>
            <h2 className="text-2xl font-black text-slate-800 mt-2">ไพ่ใบถัดไปจะสูงหรือต่ำกว่า?</h2>
          </div>

          {/* Current Card Visual */}
          <div className="w-32 h-44 bg-linear-to-br from-indigo-500 to-indigo-700 text-white rounded-2xl shadow-xl flex flex-col items-center justify-between p-3 border-4 border-indigo-300">
            <span className="font-black text-xl self-start">{baseCard}</span>
            <span className="text-5xl font-black">{baseCard}</span>
            <span className="font-black text-xl self-end">{baseCard}</span>
          </div>

          {!hasSubmitted ? (
            <div className="grid grid-cols-2 gap-3 w-full">
              <Button
                size="lg"
                className="py-6 font-black text-base bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-md cursor-pointer flex items-center justify-center gap-2"
                onClick={() => handleGuess('higher')}
              >
                <ArrowUp className="w-5 h-5" /> สูงกว่า (Higher)
              </Button>

              <Button
                size="lg"
                className="py-6 font-black text-base bg-rose-600 hover:bg-rose-700 text-white rounded-2xl shadow-md cursor-pointer flex items-center justify-center gap-2"
                onClick={() => handleGuess('lower')}
              >
                <ArrowDown className="w-5 h-5" /> ต่ำกว่า (Lower)
              </Button>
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
            <h3 className="text-xl font-black text-slate-800">เฉลยไพ่ใบถัดไป! 🃏</h3>
            <p className="text-sm font-bold text-indigo-600 mt-1">
              ไพ่ใบเดิมคือ {baseCard} ➔ ไพ่ใบใหม่คือ <strong>{nextCard}</strong> ({nextCard > baseCard ? '🔺 สูงกว่า' : nextCard < baseCard ? '🔻 ต่ำกว่า' : 'เสมอ'})
            </p>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {allPlayers.map((p) => {
              const isCorrect = (nextCard > baseCard && answers[p.playerId]?.includes('สูง')) ||
                                (nextCard < baseCard && answers[p.playerId]?.includes('ต่ำ'));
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
