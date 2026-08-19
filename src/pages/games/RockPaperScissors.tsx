import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Scissors, Trophy, CheckCircle2, Swords } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

type Choice = 'rock' | 'paper' | 'scissors';

const CHOICES: { id: Choice; label: string; emoji: string; beats: Choice }[] = [
  { id: 'rock', label: 'ค้อน 🪨', emoji: '🪨', beats: 'scissors' },
  { id: 'paper', label: 'กระดาษ 📄', emoji: '📄', beats: 'rock' },
  { id: 'scissors', label: 'กรรไกร ✂️', emoji: '✂️', beats: 'paper' },
];

export function RockPaperScissors() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [selected, setSelected] = useState<Choice | null>(null);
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
        id: `rps-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: เป่ายิ้งฉุบมหากาฬ! ออกอะไรดี?`,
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
        id: `rps-${(room.currentRound || 0) + 1}`,
        text: 'รอบที่ 1: เป่ายิ้งฉุบมหากาฬ! ออกอะไรดี?',
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Reset local state on new round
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

  const handleSelect = (choice: Choice) => {
    if (!room || !playerId || hasSubmitted) return;
    sound.playClick();
    setSelected(choice);
    const choiceObj = CHOICES.find((c) => c.id === choice);
    submitAnswer(`${choiceObj?.emoji} ${choiceObj?.label}`);
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-black">
            <Scissors className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">เป่ายิ้งฉุบมหากาฬ</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1}/{maxRounds}</p>
          </div>
        </div>

        <div className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl border border-emerald-200 font-bold text-xs">
          {hasSubmitted ? '✓ ออกแล้ว' : '⏳ กำลังเลือก'}
        </div>
      </div>

      {/* Choice Arena */}
      {isAnswering && !hasSubmitted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center"
        >
          <div>
            <span className="text-xs font-black bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full uppercase tracking-wider">
              Ready... Set...
            </span>
            <h2 className="text-2xl font-black text-slate-800 mt-2">ยัน... ยิง... เย้า! ✊✌️✋</h2>
            <p className="text-xs text-slate-500 mt-1">เลือกอาวุธของคุณเพื่อประลองกับทุกคนในห้อง</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {CHOICES.map((c) => (
              <motion.button
                key={c.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleSelect(c.id)}
                className="flex flex-col items-center justify-center p-5 bg-slate-50 hover:bg-emerald-50 active:bg-emerald-100 border-2 border-slate-200 hover:border-emerald-500 rounded-2xl cursor-pointer transition-all shadow-sm group"
              >
                <span className="text-4xl mb-2 group-hover:scale-125 transition-transform">{c.emoji}</span>
                <span className="font-bold text-slate-700 group-hover:text-emerald-700 text-xs">{c.label.split(' ')[0]}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Waiting screen */}
      {isAnswering && hasSubmitted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4 flex-1 flex flex-col justify-center items-center"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">ล็อคตัวเลือกเรียบร้อย! 🔒</h3>
            <p className="text-sm text-slate-500 mt-1">
              คุณออก: <strong className="text-emerald-600 font-bold">{answers[playerId]}</strong>
            </p>
          </div>

          <div className="text-xs bg-slate-100 text-slate-600 px-4 py-2 rounded-full border border-slate-200">
            👥 รอเพื่อนๆ อีก {allPlayers.length - Object.keys(answers).length} คน...
          </div>
        </motion.div>
      )}

      {/* Reveal Screen */}
      {isRevealing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
            <Swords className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">เปิดมือพร้อมกัน! 💥</h3>
            <p className="text-xs text-slate-500 mt-1">ดูว่าใครชนะ ใครแพ้ ใครเสมอ</p>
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
                <span className="font-black text-emerald-600 text-base">
                  {answers[p.playerId] || 'ไม่ออก'}
                </span>
              </div>
            ))}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl shadow-lg cursor-pointer"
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
