import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { getMostLikelyToQuestions } from '../../games/questions';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Trophy, CheckCircle2 } from 'lucide-react';
import { getSafeQuestionIndex, getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function MostLikelyTo() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);

  const [myVote, setMyVote] = useState<string | null>(null);
  const hostInitRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room, isHost, nextRound, finishGame, maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('most-likely-to', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('most-likely-to', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('most-likely-to', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('most-likely-to', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setMyVote(null);
  }, [room?.currentRound]);

  // Auto-reveal when all players have voted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const currentRoundNum = Math.max(1, room.currentRound || 1);
  const currentQ = room.currentQuestion || normalizeQuestion({ id: `mlt-${currentRoundNum}`, text: 'ใครมีโอกาส...' });
  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submitted = room.submittedPlayers || [];
  const playersMap = room.players || {};
  const answers = room.answers || {};

  const hasSubmitted = submitted.includes(playerId);

  const handleVote = (votePlayerId: string) => {
    if (!hasSubmitted && !isRevealed) {
      sound.playClick();
      setMyVote(votePlayerId);
      submitAnswer(votePlayerId);
    }
  };

  const getVoteCount = (pId: string) => {
    return Object.values(answers).filter((a) => a === pId).length;
  };

  const maxVotes = Math.max(0, ...Object.keys(playersMap).map(getVoteCount));



  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto p-4 md:p-8 gap-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <span className="font-black text-slate-800 text-sm">
          Most Likely To • รอบที่ {room.currentRound || 1} / {maxRounds}
        </span>
      </div>

      {currentQ && (
        <Card className="w-full p-8 text-center bg-white border border-slate-100 shadow-sm rounded-3xl">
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
        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 my-2 leading-relaxed">
          {currentQ.text}
        </h3>
      </Card>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 flex-1">
        {Object.values(playersMap).map((player) => {
          const isSelected = myVote === player.playerId || answers[playerId] === player.playerId;
          const voteCount = getVoteCount(player.playerId);
          const isWinner = isRevealed && voteCount === maxVotes && maxVotes > 0;

          return (
            <Card
              key={player.playerId}
              className={`p-6 flex flex-col items-center justify-center cursor-pointer transition-all border-2 rounded-3xl ${
                isSelected && !isRevealed
                  ? 'ring-4 ring-indigo-500 border-indigo-500 bg-indigo-50/50'
                  : 'bg-white border-slate-100 hover:border-indigo-300'
              } ${isWinner ? 'border-amber-400 bg-amber-50/40 ring-4 ring-amber-400/20' : ''}`}
              onClick={() => handleVote(player.playerId)}
            >
              <Avatar name={player.name} size="lg" className="mb-3" />
              <span className="font-bold text-slate-800 text-center truncate max-w-full">{player.name}</span>

              {isRevealed && (
                <div className="mt-3 flex flex-col items-center">
                  <span className="text-2xl font-black text-indigo-600">{voteCount} โหวต</span>
                  {isWinner && (
                    <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full mt-1 flex items-center gap-1">
                      <Trophy className="w-3 h-3" /> คะแนนสูงสุด
                    </span>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {!isRevealed && hasSubmitted && (
        <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
          <p className="text-slate-600 font-bold">
            โหวตเรียบร้อย! รอผู้เล่นอื่น... ({submitted.length}/{Object.keys(playersMap).length} คน)
          </p>
          <Button className="mt-2" variant="secondary" onClick={() => { sound.playReveal(); revealAnswers(); }}>
            เปิดผลโหวตทุกคน 📊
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
