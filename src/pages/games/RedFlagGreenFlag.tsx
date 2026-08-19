import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { getRedFlagQuestions } from '../../games/questions';
import { sound } from '../../utils/sound';
import { Flag, CheckCircle2 } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function RedFlagGreenFlag() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [myVote, setMyVote] = useState<'RED' | 'GREEN' | null>(null);

  const maxRounds = getSafeMaxRounds(room, 10);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('red-flag-green-flag', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('red-flag-green-flag', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    }
  });

  useEffect(() => {
    if (isHost && room && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('red-flag-green-flag', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('red-flag-green-flag', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setMyVote(null);
  }, [room?.currentRound]);

  // Auto-reveal when all players have submitted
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

  const situationText = room.currentQuestion?.text || 'สถานการณ์ความสัมพันธ์';

  const handleVote = (type: 'RED' | 'GREEN') => {
    if (hasSubmitted || isRevealing) return;
    setMyVote(type);
    submitAnswer(type);
    sound.playClick();
  };

  const handleNext = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    safeNext();
  };

  const redCount = Object.values(answers).filter((a) => a === 'RED').length;
  const greenCount = Object.values(answers).filter((a) => a === 'GREEN').length;

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Flag className="w-6 h-6 text-rose-500 fill-rose-500" />
          Red Flag or Green Flag?
        </h2>
      </div>

      {/* Situation Card */}
      <div className="w-full bg-white rounded-3xl p-8 shadow-sm border border-slate-100 text-center mb-6">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3.5 py-1 rounded-full uppercase">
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
          "{situationText}"
        </h3>
      </div>

      {!isRevealing && !hasSubmitted && (
        <div className="w-full grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleVote('RED')}
            className="p-6 bg-rose-500 hover:bg-rose-600 active:scale-98 text-white rounded-3xl font-black text-xl shadow-lg transition-all flex flex-col items-center justify-center gap-2 cursor-pointer"
          >
            <span className="text-4xl">🚩</span>
            <span>RED FLAG</span>
            <span className="text-xs font-normal opacity-80">สัญญาณอันตราย!</span>
          </button>

          <button
            type="button"
            onClick={() => handleVote('GREEN')}
            className="p-6 bg-emerald-500 hover:bg-emerald-600 active:scale-98 text-white rounded-3xl font-black text-xl shadow-lg transition-all flex flex-col items-center justify-center gap-2 cursor-pointer"
          >
            <span className="text-4xl">🟢</span>
            <span>GREEN FLAG</span>
            <span className="text-xs font-normal opacity-80">น่ารัก ผ่านฉลุย!</span>
          </button>
        </div>
      )}

      {!isRevealing && hasSubmitted && (
        <div className="w-full bg-white p-8 rounded-3xl text-center border border-slate-100 shadow-sm space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto animate-bounce" />
          <h4 className="text-xl font-bold text-slate-800">โหวตของคุณถูกบันทึกแล้ว</h4>
          <p className="text-slate-500 text-sm">
            คุณโหวต: <strong className={answers[playerId] === 'RED' ? 'text-rose-600' : 'text-emerald-600'}>
              {answers[playerId] === 'RED' ? '🚩 RED FLAG' : '🟢 GREEN FLAG'}
            </strong>
          </p>
          <p className="text-slate-400 text-xs mt-1">
            กำลังรอผู้เล่นอื่นโหวต ({submittedPlayers.length}/{allPlayers.length} คน)...
          </p>

          <Button variant="secondary" size="lg" className="w-full font-bold mt-4" onClick={() => { sound.playReveal(); revealAnswers(); }}>
            เปิดผลโหวตทุกคน 📊
          </Button>
        </div>
      )}

      {isRevealing && (
        <div className="w-full space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 bg-rose-50 border border-rose-200 rounded-3xl text-center">
              <span className="text-3xl block mb-1">🚩</span>
              <strong className="text-3xl font-black text-rose-600 block">{redCount}</strong>
              <span className="text-xs font-bold text-rose-700">โหวต RED FLAG</span>
            </div>
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-3xl text-center">
              <span className="text-3xl block mb-1">🟢</span>
              <strong className="text-3xl font-black text-emerald-600 block">{greenCount}</strong>
              <span className="text-xs font-bold text-emerald-700">โหวต GREEN FLAG</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-700 mb-3 text-sm">การโหวตของผู้เล่นทุกคน:</h4>
            {allPlayers.map((p) => {
              const vote = answers[p.playerId];
              return (
                <div key={p.playerId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <span className={`font-black text-sm px-3.5 py-1.5 rounded-xl border ${
                    vote === 'RED' ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                  }`}>
                    {vote === 'RED' ? '🚩 RED FLAG' : '🟢 GREEN FLAG'}
                  </span>
                </div>
              );
            })}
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
