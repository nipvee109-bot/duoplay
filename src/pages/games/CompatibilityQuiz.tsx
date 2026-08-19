import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { getCompatibilityQuestions } from '../../games/questions';
import { sound } from '../../utils/sound';
import { HeartHandshake, Heart, Sparkles, CheckCircle2 } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function CompatibilityQuiz() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [selectedOption, setSelectedOption] = useState<'A' | 'B' | null>(null);

  const maxRounds = getSafeMaxRounds(room, 10);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('compatibility-quiz', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('compatibility-quiz', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    }
  });

  useEffect(() => {
    if (isHost && room && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('compatibility-quiz', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('compatibility-quiz', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setSelectedOption(null);
  }, [room?.currentRound]);

  // Auto-reveal when all players have chosen
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const isAnswering = room.gamePhase === 'answering' || !room.revealed;
  const isRevealing = Boolean(room.revealed || room.gamePhase === 'revealing');
  const allPlayers = Object.values(room.players || {}).filter(Boolean);
  const submittedPlayers = room.submittedPlayers || [];
  const hasSubmitted = submittedPlayers.includes(playerId);
  const answers = room.answers || {};

  const questionText = room.currentQuestion?.text || 'คำถามเคมีความเข้ากัน';
  const optionAText = room.currentQuestion?.optionA || 'ตัวเลือก A';
  const optionBText = room.currentQuestion?.optionB || 'ตัวเลือก B';

  const handleSelect = (choice: 'A' | 'B') => {
    if (hasSubmitted || isRevealing) return;
    setSelectedOption(choice);
    submitAnswer(choice);
    sound.playClick();
  };

  const handleNext = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    safeNext();
  };

  // Check if everyone chose the same option
  const answerVals = Object.values(answers).filter(Boolean);
  const isMatch = isRevealing && answerVals.length > 1 && answerVals.every((a) => a === answerVals[0]);

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <HeartHandshake className="w-6 h-6 text-pink-500 fill-pink-500" />
          เคมีความเข้ากัน (Compatibility Quiz)
        </h2>
        <p className="text-sm text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds}</p>
      </div>

      {/* Question card */}
      <div className="w-full bg-white rounded-3xl p-8 shadow-sm border border-slate-100 text-center mb-6">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-pink-600 bg-pink-50 px-3.5 py-1 rounded-full uppercase">
            รอบที่ {room.currentRound || 1} / {maxRounds}
          </span>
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
        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 my-4 leading-relaxed">
          {questionText}
        </h3>
      </div>

      {!isRevealing && !hasSubmitted && (
        <div className="w-full flex flex-col gap-4">
          <button
            type="button"
            onClick={() => handleSelect('A')}
            className="p-6 bg-white hover:border-pink-400 hover:bg-pink-50/50 border-2 border-slate-200 text-slate-800 rounded-3xl font-bold text-lg shadow-sm transition-all text-left flex items-center gap-4 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 font-black flex items-center justify-center text-lg shrink-0">
              A
            </span>
            <span>{optionAText}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect('B')}
            className="p-6 bg-white hover:border-pink-400 hover:bg-pink-50/50 border-2 border-slate-200 text-slate-800 rounded-3xl font-bold text-lg shadow-sm transition-all text-left flex items-center gap-4 cursor-pointer"
          >
            <span className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 font-black flex items-center justify-center text-lg shrink-0">
              B
            </span>
            <span>{optionBText}</span>
          </button>
        </div>
      )}

      {!isRevealing && hasSubmitted && (
        <div className="w-full bg-white p-8 rounded-3xl text-center border border-slate-100 shadow-sm space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
          <h4 className="text-xl font-bold text-slate-800">ส่งคำตอบของคุณแล้ว</h4>
          <p className="text-slate-500 text-sm">
            คุณเลือก: <strong className="text-pink-600 font-black">ตัวเลือก {answers[playerId]}</strong>
          </p>
          <p className="text-slate-400 text-xs mt-1">
            กำลังรอผู้เล่นอื่นตอบ ({submittedPlayers.length}/{allPlayers.length} คน)...
          </p>

          {isHost ? (
            <Button variant="secondary" size="lg" className="w-full font-bold mt-4" onClick={() => { sound.playReveal(); revealAnswers(); }}>
              เปิดเฉลยคำตอบทุกคน 🔍
            </Button>
          ) : (
            <p className="text-xs text-slate-400 font-medium py-2">
              ⏳ รอหัวหน้าห้องเปิดเฉลย...
            </p>
          )}
        </div>
      )}

      {isRevealing && (
        <div className="w-full space-y-6">
          <div
            className={`p-6 rounded-3xl text-center font-black text-xl border shadow-sm ${
              isMatch
                ? 'bg-pink-50 text-pink-700 border-pink-200 animate-bounce'
                : 'bg-slate-50 text-slate-700 border-slate-200'
            }`}
          >
            {isMatch ? '💖 ใจตรงกันเป๊ะ! รับแต้มเคมีความรัก +1' : 'ความคิดหลากหลาย เติมเต็มกันและกัน! 🤝'}
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-700 mb-3 text-sm">คำตอบของผู้เล่นทุกคน:</h4>
            {allPlayers.map((p) => {
              const ans = answers[p.playerId];
              const text = ans === 'A' ? optionAText : ans === 'B' ? optionBText : 'ไม่มีคำตอบ';
              return (
                <div key={p.playerId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <span className="font-black text-pink-600 bg-pink-50 px-3.5 py-1.5 rounded-xl text-sm border border-pink-100 truncate max-w-[200px]">
                    {ans}: {text}
                  </span>
                </div>
              );
            })}
          </div>

          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-pink-600 hover:bg-pink-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNext} disabled={isTransitioning}>
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
        </div>
      )}
    </div>
  );
}
