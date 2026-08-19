import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Dices, Trophy, Sparkles } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

const DICE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export function DiceDuel() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [dice1, setDice1] = useState(1);
  const [dice2, setDice2] = useState(1);
  const [isRolling, setIsRolling] = useState(false);
  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      return normalizeQuestion({
        id: `dd-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: ทอยเต๋าวัดดวง! ใครแต้มสูงชนะ`,
      });
    },
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hasSubmitted = playerId ? Boolean(answers[playerId]) : false;

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      nextRound(normalizeQuestion({
        id: `dd-${(room.currentRound || 0) + 1}`,
        text: 'รอบที่ 1: ทอยเต๋าวัดดวง! ใครแต้มสูงชนะ',
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Reset dice on new round
  useEffect(() => {
    if (isAnswering) {
      setIsRolling(false);
    }
  }, [room?.currentRound, isAnswering]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  const handleRoll = () => {
    if (!room || !playerId || hasSubmitted || isRolling) return;

    sound.playClick();
    setIsRolling(true);

    let rollsCount = 0;
    const interval = setInterval(() => {
      setDice1(Math.floor(Math.random() * 6) + 1);
      setDice2(Math.floor(Math.random() * 6) + 1);
      rollsCount++;

      if (rollsCount > 10) {
        clearInterval(interval);
        const finalD1 = Math.floor(Math.random() * 6) + 1;
        const finalD2 = Math.floor(Math.random() * 6) + 1;
        const total = finalD1 + finalD2;

        setDice1(finalD1);
        setDice2(finalD2);
        setIsRolling(false);
        sound.playSuccess();

        submitAnswer(
          `${DICE_FACES[finalD1 - 1]} ${DICE_FACES[finalD2 - 1]} = ${total} แต้ม`
        );
      }
    }, 80);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-black">
            <Dices className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">ทอยเต๋ามหาสนุก</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className="bg-amber-50 text-amber-700 px-3 py-1.5 rounded-xl border border-amber-200 font-bold text-xs">
          {hasSubmitted ? '✓ ทอยแล้ว' : '⏳ รอดวง'}
        </div>
      </div>

      {/* Dice Arena */}
      {isAnswering && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
        >
          <div>
            <span className="text-xs font-black bg-amber-100 text-amber-700 px-3 py-1 rounded-full uppercase tracking-wider">
              Rolling Dice Duel
            </span>
            <h2 className="text-2xl font-black text-slate-800 mt-2">ทอยเต๋า 2 ลูก 🎲🎲</h2>
            <p className="text-xs text-slate-500 mt-1">ใครทอยได้แต้มรวมสูงสุดรับคะแนนไปเลย!</p>
          </div>

          {/* Dice visual */}
          <div className="flex gap-4 items-center justify-center py-4">
            <motion.div
              animate={isRolling ? { rotate: [0, 90, 180, 270, 360], scale: [1, 1.2, 1] } : {}}
              transition={{ repeat: isRolling ? Infinity : 0, duration: 0.3 }}
              className="w-24 h-24 bg-linear-to-br from-amber-400 to-amber-500 text-amber-950 rounded-2xl shadow-xl flex items-center justify-center text-6xl border-4 border-amber-200 select-none"
            >
              {DICE_FACES[dice1 - 1]}
            </motion.div>

            <motion.div
              animate={isRolling ? { rotate: [0, -90, -180, -270, -360], scale: [1, 1.2, 1] } : {}}
              transition={{ repeat: isRolling ? Infinity : 0, duration: 0.3 }}
              className="w-24 h-24 bg-linear-to-br from-amber-400 to-amber-500 text-amber-950 rounded-2xl shadow-xl flex items-center justify-center text-6xl border-4 border-amber-200 select-none"
            >
              {DICE_FACES[dice2 - 1]}
            </motion.div>
          </div>

          {!hasSubmitted ? (
            <Button
              size="lg"
              className="w-full py-6 font-black text-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white rounded-2xl shadow-lg cursor-pointer"
              onClick={handleRoll}
              disabled={isRolling}
            >
              {isRolling ? 'กำลังทอย...' : '🎲 กดเพื่อทอยเต๋า!'}
            </Button>
          ) : (
            <div className="text-xs bg-slate-100 text-slate-600 px-4 py-3 rounded-2xl border border-slate-200 w-full">
              แต้มของคุณ: <strong className="text-amber-600 font-bold">{answers[playerId]}</strong> (รอเพื่อนๆ...)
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
            <h3 className="text-xl font-black text-slate-800">ผลทอยเต๋าประจำรอบ 🎲</h3>
            <p className="text-xs text-slate-500 mt-1">ใครดวงดีแต้มสูงสุด?</p>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {allPlayers.map((p) => (
              <div
                key={p.playerId}
                className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-100"
              >
                <div className="flex items-center gap-2.5">
                  <Avatar name={p.name} size="sm" />
                  <span className="font-bold text-slate-800 text-sm truncate max-w-[120px]">{p.name}</span>
                </div>
                <span className="font-black text-amber-600 text-base">
                  {answers[p.playerId] || '0 แต้ม'}
                </span>
              </div>
            ))}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-amber-500 hover:bg-amber-600 text-white rounded-2xl shadow-lg cursor-pointer"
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
