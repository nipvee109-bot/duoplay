import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { getWouldYouRatherQuestions } from '../../games/questions';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { sound } from '../../utils/sound';
import { Scale, CheckCircle2 } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function WouldYouRather() {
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
      const session = getOrCreateGameSession('would-you-rather', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('would-you-rather', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('would-you-rather', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('would-you-rather', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setMyAnswer(null);
  }, [room?.currentRound]);

  // Auto-reveal when all players have submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const currentQ = room.currentQuestion || { id: 'wyr-1', text: 'คุณยอมเลือกอันไหน?', optionA: 'ตัวเลือก A', optionB: 'ตัวเลือก B' };
  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submitted = room.submittedPlayers || [];
  const playersMap = room.players || {};
  const answers = room.answers || {};

  const hasSubmitted = submitted.includes(playerId);

  const handleSelect = (option: 'A' | 'B') => {
    if (!hasSubmitted && !isRevealed) {
      sound.playClick();
      setMyAnswer(option);
      submitAnswer(option);
    }
  };



  const renderOption = (option: 'A' | 'B', text: string) => {
    const isSelected = myAnswer === option || answers[playerId] === option;
    const votes = Object.values(answers).filter((a) => a === option).length;
    const totalVotes = Object.values(answers).length;
    const percent = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

    return (
      <Card
        className={`flex-1 flex flex-col justify-between p-8 cursor-pointer transition-all border-2 rounded-3xl ${
          isSelected && !isRevealed
            ? 'ring-4 ring-indigo-500 border-indigo-500 bg-indigo-50/50'
            : 'bg-white border-slate-100 hover:border-indigo-300'
        } ${hasSubmitted && !isSelected && !isRevealed ? 'opacity-50' : ''}`}
        onClick={() => handleSelect(option)}
      >
        <div>
          <span className="text-xs font-black bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full uppercase">
            ตัวเลือก {option}
          </span>
          <h3 className="text-2xl font-black text-slate-800 mt-4 leading-relaxed">{text}</h3>
        </div>

        <AnimatePresence>
          {isRevealed && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-8">
              <div className="flex justify-between items-center mb-2">
                <span className="text-2xl font-black text-indigo-600">{percent}%</span>
                <span className="text-xs font-bold text-slate-500">{votes} คนเลือก</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percent}%` }}
                  transition={{ duration: 0.6 }}
                  className="bg-indigo-600 h-full rounded-full"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    );
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-8 gap-6">
      <div className="flex flex-wrap justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100 gap-2">
        <span className="font-black text-slate-800 text-sm">
          Would You Rather • รอบที่ {room.currentRound || 1} / {maxRounds}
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

      {currentQ && (
        <div className="flex flex-col md:flex-row gap-6 flex-1">
          {renderOption('A', currentQ.optionA || 'ตัวเลือก A')}
          {renderOption('B', currentQ.optionB || 'ตัวเลือก B')}
        </div>
      )}

      {!isRevealed && hasSubmitted && (
        <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
          <p className="text-slate-700 font-bold text-base">
            เลือกแล้ว! รอผู้เล่นอื่นตอบ... ({submitted.length}/{Object.keys(playersMap).length} คน)
          </p>
          <Button className="mt-2" variant="secondary" onClick={() => { sound.playReveal(); revealAnswers(); }}>
            เปิดผลโหวตทุกคน 🔍
          </Button>
        </div>
      )}

      {isRevealed && (
        isHost ? (
          <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNextRound} disabled={isTransitioning}>
            {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบต่อไป ➔')}
          </Button>
        ) : (
          <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
        )
      )}
    </div>
  );
}
