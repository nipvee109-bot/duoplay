import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Send, Clock, Sparkles, RotateCcw } from 'lucide-react';
import { getSafeMaxRounds, normalizeQuestion } from '../../games/utils/gameFlowUtils';

const STARTER_WORDS = [
  'กล้วย', 'มะม่วง', 'แตงโม', 'ส้มตำ', 'ข้าวผัด', 'ชานม', 'กาแฟ', 'ชาเขียว',
  'แมว', 'สุนัข', 'ช้าง', 'ทะเล', 'ภูเขา', 'น้ำตก', 'ดอกไม้', 'ต้นไม้'
];

export function WordChain() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [inputWord, setInputWord] = useState('');
  const [timeLeft, setTimeLeft] = useState(15);

  const maxRounds = getSafeMaxRounds(room, 15);
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const currentWord = room?.currentQuestion?.text || STARTER_WORDS[0];
  const answers = room?.answers || {};
  const history = Object.values(answers);

  // Initialize first word
  useEffect(() => {
    if (isHost && (room?.gamePhase === 'starting' || !room?.currentQuestion)) {
      const starter = STARTER_WORDS[Math.floor(Math.random() * STARTER_WORDS.length)];
      nextRound(normalizeQuestion({ id: 'word-1', text: starter }));
    }
  }, [room?.gamePhase, isHost]);

  // 15-second countdown timer
  useEffect(() => {
    if (room?.gamePhase === 'answering' || !room?.revealed) {
      setTimeLeft(15);
      const interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          if (prev <= 4) sound.playBeep(false);
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [room?.currentRound, room?.gamePhase]);

  if (!room || !playerId) return null;

  const handleSubmitWord = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanWord = inputWord.trim();
    if (!cleanWord) return;

    sound.playSuccess();
    submitAnswer(cleanWord);
    setInputWord('');

    // Award +1 point to player
    const newScores = { ...(room.scores || {}) };
    newScores[playerId] = (newScores[playerId] || 0) + 1;
    updateScores(newScores);

    if (room.currentRound >= maxRounds) {
      finishGame();
    } else {
      nextRound(normalizeQuestion({ id: `word-${(room.currentRound || 0) + 1}`, text: cleanWord }));
    }
  };

  const handleSkipOrFinish = () => {
    sound.playClick();
    if (room.currentRound >= maxRounds) {
      finishGame();
    } else {
      const randomStarter = STARTER_WORDS[Math.floor(Math.random() * STARTER_WORDS.length)];
      nextRound(normalizeQuestion({ id: `word-${(room.currentRound || 0) + 1}`, text: randomStarter, category: 'คำศัพท์' }));
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-500" />
          ต่อคำศัพท์ (Word Chain)
        </h2>
        <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds} • พิมพ์คำคล้องจองต่อกัน</p>
      </div>

      {/* Main current word display */}
      <div className="w-full bg-white rounded-3xl p-8 shadow-sm border border-slate-100 text-center mb-6">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full uppercase">
              รอบที่ {room.currentRound || 1} / {maxRounds}
            </span>
            {room.currentQuestion?.variantName && (
              <span className="text-xs font-black text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-100">
                {room.currentQuestion.variantName}
              </span>
            )}
          </div>
          <div className={`flex items-center font-black text-sm px-3.5 py-1 rounded-full ${
            timeLeft <= 3 ? 'bg-rose-50 text-rose-600 animate-pulse' : 'bg-indigo-50 text-indigo-700'
          }`}>
            <Clock className="w-4 h-4 mr-1" /> {timeLeft}s
          </div>
        </div>

        <motion.h3
          key={currentWord}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-4xl sm:text-5xl font-black text-indigo-600 tracking-wide my-4"
        >
          {currentWord}
        </motion.h3>
        <p className="text-slate-400 text-xs">ต่อคำด้วยเสียงสระหรือพยางค์ท้าย</p>
      </div>

      {/* Input word form */}
      {timeLeft > 0 ? (
        <form onSubmit={handleSubmitWord} className="w-full flex gap-3 mb-6">
          <input
            type="text"
            value={inputWord}
            onChange={(e) => setInputWord(e.target.value)}
            placeholder="พิมพ์คำต่อที่นี่..."
            autoFocus
            className="flex-1 px-5 py-4 text-lg bg-white border-2 border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden shadow-sm font-medium"
          />
          <Button type="submit" size="lg" className="px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white" disabled={!inputWord.trim()}>
            <Send className="w-5 h-5" />
          </Button>
        </form>
      ) : (
        <div className="w-full bg-rose-50 p-6 rounded-3xl border border-rose-200 text-center mb-6 space-y-3">
          <p className="text-rose-700 font-black text-lg">⏰ หมดเวลา 15 วินาทีแล้ว!</p>
          <Button size="lg" className="w-full py-4 text-base font-black bg-rose-600 hover:bg-rose-700 text-white shadow-md" onClick={handleSkipOrFinish}>
            {room.currentRound >= maxRounds ? 'ดูสรุปผลคะแนน 🏆' : 'สุ่มคำใหม่ & รอบถัดไป ➔'}
          </Button>
        </div>
      )}

      {/* History stream */}
      <div className="w-full bg-slate-50 rounded-3xl p-6 border border-slate-100 flex-1 mb-4">
        <h4 className="font-bold text-slate-700 text-sm mb-3">คำที่เล่นไปแล้วในรอบนี้ ({history.length} คำ):</h4>
        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
          {history.length === 0 ? (
            <span className="text-xs text-slate-400">ยังไม่มีคำต่อ พิมพ์คำแรกได้เลย!</span>
          ) : (
            history.map((w, idx) => (
              <span key={idx} className="bg-white border border-slate-200 px-3.5 py-1 rounded-full font-bold text-slate-700 text-xs shadow-2xs">
                {w}
              </span>
            ))
          )}
        </div>
      </div>

      <Button
        variant="outline"
        size="sm"
        className="w-full text-xs font-bold text-slate-500"
        onClick={() => finishGame()}
      >
        จบเกมตอนนี้และดูคะแนนรวม
      </Button>
    </div>
  );
}
