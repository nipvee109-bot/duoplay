import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { getThisOrThatQuestions } from '../../games/questions';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { Sparkles, Heart, CheckCircle2 } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function ThisOrThat() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);

  const [myAnswer, setMyAnswer] = useState<string | null>(null);
  const hostInitRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room, isHost, nextRound, finishGame, maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('this-or-that', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('this-or-that', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('this-or-that', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('this-or-that', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setMyAnswer(null);
  }, [room?.currentRound]);

  // Auto-reveal when all players submit
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const currentQ = room.currentQuestion || { id: 'tot-1', text: 'ตัวเลือก A หรือ ตัวเลือก B', optionA: 'ตัวเลือก A', optionB: 'ตัวเลือก B' };
  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submitted = room.submittedPlayers || [];
  const playersMap = room.players || {};
  const answers = room.answers || {};

  const hasSubmitted = submitted.includes(playerId);
  
  const answerVals = Object.values(answers).filter(Boolean);
  const isMatch = isRevealed && answerVals.length > 1 && answerVals.every((a) => a === answerVals[0]);

  const handleSelect = (option: 'A' | 'B') => {
    if (!hasSubmitted && !isRevealed) {
      sound.playClick();
      setMyAnswer(option);
      submitAnswer(option);
    }
  };



  const renderOption = (option: 'A' | 'B', text: string) => {
    const isSelected = myAnswer === option || answers[playerId] === option;
    const votes = isRevealed
      ? Object.entries(answers)
          .filter(([_, a]) => a === option)
          .map(([pId]) => playersMap[pId]?.name)
          .filter(Boolean)
      : [];

    return (
      <Card
        className={`flex-1 flex flex-col items-center justify-center p-8 cursor-pointer transition-all border-2 rounded-3xl ${
          isSelected && !isRevealed
            ? 'ring-4 ring-indigo-500 border-indigo-500 bg-indigo-50/50'
            : 'bg-white border-slate-100'
        } ${hasSubmitted && !isSelected && !isRevealed ? 'opacity-50' : 'hover:border-indigo-300'}`}
        onClick={() => handleSelect(option)}
      >
        <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-3.5 py-1 rounded-full uppercase mb-4">
          ตัวเลือก {option}
        </span>
        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 text-center leading-relaxed">{text}</h3>

        <AnimatePresence>
          {isRevealed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-6 flex flex-wrap justify-center gap-2"
            >
              {votes.map((name, i) => (
                <span key={i} className="px-3.5 py-1.5 bg-indigo-100 text-indigo-800 rounded-full text-xs font-black shadow-2xs">
                  {name}
                </span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    );
  };

  // Multi-tier robust option label resolution
  const parseOptionFromText = (text: string, index: 0 | 1): string => {
    if (text.includes(' vs ')) {
      const parts = text.split(' vs ');
      return parts[index]?.trim() || '';
    }
    if (text.includes(' หรือ ')) {
      const parts = text.split(' หรือ ');
      return parts[index]?.replace(/\?$/, '').trim() || '';
    }
    return '';
  };

  const optionAText =
    currentQ.optionA ||
    (currentQ.options && currentQ.options[0]) ||
    parseOptionFromText(currentQ.text || '', 0) ||
    'ตัวเลือก A';

  const optionBText =
    currentQ.optionB ||
    (currentQ.options && currentQ.options[1]) ||
    parseOptionFromText(currentQ.text || '', 1) ||
    'ตัวเลือก B';

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-8 gap-6">
      <div className="flex flex-wrap justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100 gap-2">
        <span className="font-black text-slate-800 text-sm">
          This or That • รอบที่ {room.currentRound || 1} / {maxRounds}
        </span>
        <div className="flex items-center gap-2">
          {room.currentQuestion?.variantName && (
            <span className="text-xs font-black text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-100">
              {room.currentQuestion.variantName}
            </span>
          )}
          {room.currentQuestion?.category && (
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
              หมวด: {room.currentQuestion.category}
            </span>
          )}
        </div>
      </div>

      {isRevealed && (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className={`text-center py-5 rounded-3xl font-black text-xl border shadow-sm ${
            isMatch ? 'bg-emerald-50 text-emerald-800 border-emerald-200 animate-bounce' : 'bg-amber-50 text-amber-800 border-amber-200'
          }`}
        >
          <h2>{isMatch ? 'คิดเหมือนกันเป๊ะ! ❤️' : 'คิดต่างกัน เติมเต็มกันและกัน 😂'}</h2>
        </motion.div>
      )}

      {currentQ && (
        <div className="flex flex-col md:flex-row gap-6 flex-1">
          {renderOption('A', optionAText)}
          {renderOption('B', optionBText)}
        </div>
      )}

      {!isRevealed && hasSubmitted && (
        <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
          <p className="text-slate-700 font-bold text-base">
            เลือกแล้ว! รอผู้เล่นอื่นตอบ... ({submitted.length}/{Object.keys(playersMap).length} คน)
          </p>
          <Button className="mt-2" variant="secondary" onClick={() => { sound.playReveal(); revealAnswers(); }}>
            เปิดคำตอบทุกคน 🔍
          </Button>
        </div>
      )}

      {isRevealed && (
        <div className="space-y-4">
          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNextRound} disabled={isTransitioning}>
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบต่อไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
          <ScoreBoard players={Object.values(playersMap).filter(Boolean)} />
        </div>
      )}
    </div>
  );
}
