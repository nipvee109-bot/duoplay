import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { getNeverHaveIEverStatements } from '../../games/questions';
import { sound } from '../../utils/sound';
import { HandMetal, CheckCircle2 } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function NeverHaveIEver() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);

  const [hasAnswered, setHasAnswered] = useState(false);
  const hostInitRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('never-have-i-ever', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('never-have-i-ever', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('never-have-i-ever', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('never-have-i-ever', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setHasAnswered(false);
  }, [room?.currentRound]);

  // Auto-reveal when all players have submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const currentRoundNum = Math.max(1, room.currentRound || 1);
  const currentQ = room.currentQuestion || normalizeQuestion({ id: `nhie-${currentRoundNum}`, text: 'ฉันไม่เคย...' });
  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submitted = room.submittedPlayers || [];
  const playersMap = room.players || {};
  const answers = room.answers || {};

  const handleAnswer = (answer: string) => {
    if (!hasAnswered && !isRevealed) {
      sound.playClick();
      submitAnswer(answer);
      setHasAnswered(true);
    }
  };



  const currentStatement = currentQ?.text || 'ฉันไม่เคย...';

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-6 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <HandMetal className="w-5 h-5 text-amber-500" /> Never Have I Ever
          </h2>
          <p className="text-xs text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds}</p>
        </div>
      </div>

      <div className="w-full bg-white rounded-3xl p-8 shadow-sm border border-slate-100 text-center mb-6">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3.5 py-1 rounded-full uppercase">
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
          "{currentStatement}"
        </h3>
      </div>

      {!isRevealed ? (
        <div className="w-full flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Button
              size="lg"
              onClick={() => handleAnswer('เคย')}
              disabled={hasAnswered || submitted.includes(playerId)}
              className="py-8 text-xl font-black bg-rose-500 hover:bg-rose-600 text-white rounded-3xl shadow-md cursor-pointer"
            >
              🙋‍♂️ เคย
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => handleAnswer('ไม่เคย')}
              disabled={hasAnswered || submitted.includes(playerId)}
              className="py-8 text-xl font-black bg-emerald-500 hover:bg-emerald-600 text-white border-none rounded-3xl shadow-md cursor-pointer"
            >
              🙅‍♀️ ไม่เคย
            </Button>
          </div>

          {(hasAnswered || submitted.includes(playerId)) && (
            <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-sm mt-4 space-y-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
              <p className="text-slate-600 font-bold">
                ตอบเรียบร้อย! รอเพื่อนตอบ... ({submitted.length}/{Object.keys(playersMap).length} คน)
              </p>
              <Button className="mt-2" variant="secondary" onClick={() => { sound.playReveal(); revealAnswers(); }}>
                เปิดเฉลยคำตอบทุกคน 🔍
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="w-full space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
            <h4 className="font-bold text-slate-700 text-sm mb-3">คำตอบของผู้เล่นทุกคน:</h4>
            {Object.entries(playersMap).map(([pId, p]) => {
              const ans = answers[pId];
              const isEver = ans === 'เคย';

              return (
                <div key={pId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <span
                    className={`font-black text-sm px-4 py-1.5 rounded-xl ${
                      isEver
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {ans || 'ไม่ได้ตอบ'}
                  </span>
                </div>
              );
            })}
          </div>

          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNextRound} disabled={isTransitioning}>
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบต่อไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
        </div>
      )}
    </div>
  );
}
