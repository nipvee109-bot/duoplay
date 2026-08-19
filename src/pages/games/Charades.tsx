import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Timer } from '../../components/ui/Timer';
import { Avatar } from '../../components/ui/Avatar';
import { getCharadesWords } from '../../games/questions';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { Hand, Sparkles } from 'lucide-react';
import { getSafeMaxRounds, getSafeQuestionIndex, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function Charades() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const maxRounds = getSafeMaxRounds(room, 10);
  const hostInitRef = useRef(false);

  // Derive playerIds early for use in buildNextQuestion
  const playerIds = room ? Object.keys(room.players || {}) : [];

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room, isHost, nextRound, finishGame, maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('charades', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('charades', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
      const actorId = playerIds[(nextRoundNum - 1) % Math.max(1, playerIds.length)] || playerId;
      return normalizeQuestion({
        ...q,
        optionA: actorId,
      });
    }
  });

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('charades', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('charades', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      const actorId = playerIds[0] || playerId;
      nextRound(normalizeQuestion({
        ...q,
        optionA: actorId,
      }));
    }
  }, [room?.gamePhase, isHost]);

  if (!room || !playerId) return null;

  const startNewRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    safeNext();
  };

  const actorId = room.currentQuestion?.optionA || playerIds[0];
  const isActor = playerId === actorId;
  const actorName = room.players[actorId || '']?.name || 'ใครบางคน';
  const isAnswering = room.gamePhase === 'answering' || !room.revealed;
  const isRevealing = Boolean(room.revealed || room.gamePhase === 'revealing');
  const word = room.currentQuestion?.text || 'คำปริศนา';

  const handleCorrect = () => {
    sound.playSuccess();
    const newScores = { ...(room.scores || {}) };
    if (actorId) newScores[actorId] = (newScores[actorId] || 0) + 2;
    Object.keys(room.players || {}).forEach((pId) => {
      if (pId !== actorId) {
        newScores[pId] = (newScores[pId] || 0) + 1;
      }
    });

    updateScores(newScores);
    revealAnswers();
  };

  const handleSkip = () => {
    sound.playClick();
    revealAnswers();
  };

  const handleTimerExpire = () => {
    sound.playBeep(true);
    revealAnswers();
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-2xl mx-auto w-full">
      <div className="w-full mb-6 flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Hand className="w-5 h-5 text-indigo-500" /> ใบ้คำ (Charades)
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            รอบที่ {room.currentRound || 1} / {maxRounds} • คนใบ้: <span className="font-bold text-indigo-600">{actorName}</span>
          </p>
        </div>
        {isAnswering && <Timer duration={60} isRunning={isAnswering} onExpire={handleTimerExpire} />}
      </div>

      {!room.currentQuestion && (
        <div className="w-full bg-white p-8 rounded-3xl text-center border border-slate-100 shadow-sm">
          <p className="text-slate-500 mb-4">กำลังเตรียมคำศัพท์...</p>
          {isHost && (
            <Button size="lg" onClick={startNewRound} className="w-full">
              เริ่มเกม 🎭
            </Button>
          )}
        </div>
      )}

      {room.currentQuestion && (
        <div className="w-full bg-white rounded-3xl shadow-sm border border-slate-100 p-8 flex flex-col items-center justify-center min-h-[260px] mb-8 relative overflow-hidden">
          {isAnswering && (
            <>
              {isActor ? (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center w-full">
                  <span className="text-xs font-bold text-indigo-500 bg-indigo-50 px-3 py-1 rounded-full uppercase mb-3 inline-block">
                    คำที่คุณต้องใบ้
                  </span>
                  <h3 className="text-4xl md:text-5xl font-black text-indigo-600 my-6">{word}</h3>
                  <p className="text-slate-500 mb-8 font-medium text-sm">ใบ้ท่าทางให้เพื่อนทาย ห้ามส่งเสียงพูดเด็ดขาด!</p>

                  <div className="flex gap-4 justify-center w-full max-w-md mx-auto">
                    <Button variant="secondary" onClick={handleSkip} className="flex-1 py-5 text-base font-bold">
                      ⏩ ข้าม
                    </Button>
                    <Button variant="primary" onClick={handleCorrect} className="flex-1 bg-emerald-500 hover:bg-emerald-600 py-5 text-base font-bold text-white">
                      ✓ ทายถูก! (+2 แต้ม)
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <div className="text-center w-full">
                  <Avatar name={actorName} size="lg" className="mx-auto mb-4" />
                  <h3 className="text-2xl font-black text-slate-800 mb-2">
                    <span className="text-indigo-600">{actorName}</span> กำลังแสดงท่าทางใบ้คำ
                  </h3>
                  <p className="text-slate-500 text-sm mb-6">ทายคำตอบด้วยเสียงกับเพื่อนๆ รอบวง!</p>

                  <Button variant="outline" size="sm" onClick={handleCorrect} className="text-xs">
                    เพื่อนในวงทายถูกแล้ว! แตะที่นี่
                  </Button>
                </div>
              )}
            </>
          )}

          {isRevealing && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center w-full space-y-4">
              <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
                <span className="text-xs font-black bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full uppercase">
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
              <h3 className="text-4xl font-black text-indigo-600 my-3">{word}</h3>

              {isHost ? (
                <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={startNewRound} disabled={isTransitioning}>
                  {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
                </Button>
              ) : (
                <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
              )}
            </motion.div>
          )}
        </div>
      )}

      <div className="w-full">
        <ScoreBoard players={Object.values(room.players || {}).filter(Boolean)} />
      </div>
    </div>
  );
}
