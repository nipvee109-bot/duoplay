import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { sound } from '../../utils/sound';
import { Smile, CheckCircle2, HelpCircle } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function EmojiDecode() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  const maxRounds = getSafeMaxRounds(room, 10);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('emoji-decode', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('emoji-decode', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    }
  });

  useEffect(() => {
    if (isHost && room && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('emoji-decode', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('emoji-decode', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setSelectedChoice(null);
  }, [room?.currentRound]);

  // Auto-reveal when all players submit
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const isAnswering = room.gamePhase === 'answering' || !room.revealed;
  const isRevealing = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submittedPlayers = room.submittedPlayers || [];
  const hasSubmitted = submittedPlayers.includes(playerId);
  const allPlayers = Object.values(room.players || {}).filter(Boolean);

  const emojisDisplay = room.currentQuestion?.text || '🐘🍌';
  const hintDisplay = room.currentQuestion?.hint || '';
  const answerDisplay = room.currentQuestion?.answer || 'ช้างกินกล้วย';

  const handleSelect = (choice: string) => {
    if (hasSubmitted || isRevealing) return;
    setSelectedChoice(choice);
    submitAnswer(choice);
    sound.playClick();

    // Award score if choice matches
    if (choice === answerDisplay) {
      sound.playSuccess();
      const newScores = { ...(room.scores || {}) };
      newScores[playerId] = (newScores[playerId] || 0) + 1;
      updateScores(newScores);
    }
  };

  const handleNext = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    safeNext();
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Smile className="w-6 h-6 text-indigo-500" />
          ทายสำนวนจากอิโมจิ (Emoji Decode)
        </h2>
        <p className="text-sm text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds}</p>
      </div>

      {/* Question Card */}
      <Card className="w-full p-8 text-center bg-white border border-slate-100 shadow-sm rounded-3xl mb-6">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase">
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
        <div className="text-5xl md:text-6xl my-4 select-none tracking-widest">{emojisDisplay}</div>
        {hintDisplay && <p className="text-slate-400 text-sm mt-2 font-medium">💡 คำใบ้: {hintDisplay}</p>}
      </Card>

      {/* Choices grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-6">
        {(room?.currentQuestion?.options || ['เล่นเกม', 'ทอยเต๋า', 'ยิงธนู', 'ปาร์ตี้']).map((option: string) => {
          const isSelected = selectedChoice === option || room.answers?.[playerId] === option;
          const isCorrect = isRevealing && option === answerDisplay;
          const isWrong = isRevealing && isSelected && option !== answerDisplay;

          return (
            <button
              key={option}
              type="button"
              onClick={() => handleSelect(option)}
              disabled={hasSubmitted || isRevealing}
              className={`p-4 rounded-2xl border-2 text-left font-bold transition-all text-base cursor-pointer shadow-xs ${
                isCorrect
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                  : isWrong
                  ? 'bg-rose-50 border-rose-500 text-rose-800'
                  : isSelected
                  ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900 ring-2 ring-indigo-500/20'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
              }`}
            >
              {option}
            </button>
          );
        })}
      </div>

      {!isRevealing && hasSubmitted && (
        <div className="w-full bg-white p-6 rounded-3xl border border-slate-100 shadow-sm text-center mb-6 space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
          <h4 className="font-bold text-slate-800">ส่งคำตอบเรียบร้อยแล้ว</h4>
          <p className="text-slate-400 text-xs">
            กำลังรอผู้เล่นอื่นตอบ ({submittedPlayers.length}/{allPlayers.length} คน)...
          </p>

          {isHost ? (
            <Button variant="secondary" size="lg" className="w-full font-bold mt-2" onClick={() => { sound.playReveal(); revealAnswers(); }}>
              เปิดเฉลยคำตอบ 🔍
            </Button>
          ) : (
            <p className="text-xs text-slate-400 font-medium py-2">
              ⏳ รอหัวหน้าห้องเปิดเฉลย...
            </p>
          )}
        </div>
      )}

      {isRevealing && (
        <div className="w-full space-y-4">
          <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl text-center font-black border border-emerald-200 text-lg">
            🎉 เฉลย: {answerDisplay}
          </div>

          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNext} disabled={isTransitioning}>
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
