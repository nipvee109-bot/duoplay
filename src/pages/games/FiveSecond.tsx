import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { getFiveSecondChallenges } from '../../games/questions';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { Timer as TimerIcon, Zap, Check, X } from 'lucide-react';
import { getSafeMaxRounds, getSafeQuestionIndex, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function FiveSecond() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);

  const [timeLeft, setTimeLeft] = useState(5);
  const [timerStarted, setTimerStarted] = useState(false);

  const maxRounds = getSafeMaxRounds(room, 10);
  const playerIds = Object.keys(room?.players || {});
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('five-second', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('five-second', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
      const nextTargetId = playerIds[(nextRoundNum - 1) % Math.max(1, playerIds.length)] || playerId;
      return normalizeQuestion({
        ...q,
        optionA: nextTargetId,
      });
    }
  });

  const currentTargetId = room?.currentQuestion?.optionA || playerIds[0] || '';
  const isTarget = playerId === currentTargetId;
  const targetPlayer = room?.players[currentTargetId];
  const targetName = targetPlayer?.name || 'ผู้เล่น';

  const isAnswering = room?.gamePhase === 'answering' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('five-second', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('five-second', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      const firstTargetId = playerIds[0] || playerId;
      nextRound(normalizeQuestion({
        ...q,
        optionA: firstTargetId,
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Synchronize round reset
  useEffect(() => {
    setTimeLeft(5);
    setTimerStarted(false);
  }, [room?.currentRound]);

  // 5-second countdown timer
  useEffect(() => {
    let interval: any;
    if (timerStarted && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            sound.playBeep(true);
            setTimerStarted(false);
            if (isHost) revealAnswers();
            return 0;
          }
          sound.playBeep(false);
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerStarted, timeLeft, isHost]);

  if (!room || !playerId) return null;

  const startNewRound = () => {
    if (!isHost || isTransitioning) return;
    setTimeLeft(5);
    setTimerStarted(false);
    safeNext();
  };

  const handleStartCountdown = () => {
    setTimeLeft(5);
    setTimerStarted(true);
    sound.playBeep(false);
  };

  const handleJudge = (success: boolean) => {
    if (!isHost || isTransitioning) return;
    if (success) {
      sound.playSuccess();
      const newScores = { ...(room.scores || {}) };
      newScores[currentTargetId] = (newScores[currentTargetId] || 0) + 1;
      updateScores(newScores);
    } else {
      sound.playClick();
    }
    startNewRound();
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-6 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <TimerIcon className="w-5 h-5 text-indigo-500" /> 5 Second Challenge
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            รอบที่ {room.currentRound || 1} / {maxRounds} • ผู้ตอบ: <span className="font-bold text-indigo-600">{targetName}</span>
          </p>
        </div>
      </div>

      <Card className="p-8 text-center bg-white border border-slate-100 shadow-sm rounded-3xl mb-6">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-amber-600 bg-amber-50 px-3 py-1 rounded-full uppercase">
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
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 my-2 leading-relaxed">
          {room.currentQuestion?.text || 'ท้าทาย 5 วินาที!'}
        </h2>
      </Card>

        {/* Countdown Clock Display */}
        <div className="my-6">
          <motion.div
            key={timeLeft}
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className={`w-28 h-28 mx-auto rounded-full flex items-center justify-center text-5xl font-black shadow-lg ${
              timeLeft === 0
                ? 'bg-rose-500 text-white'
                : timerStarted
                ? 'bg-indigo-600 text-white animate-pulse'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {timeLeft}
          </motion.div>
        </div>

        {/* Start button */}
        {!timerStarted && timeLeft > 0 && !isRevealing && (
          <div>
            <Button size="lg" className="w-full py-6 text-xl font-black bg-indigo-600 hover:bg-indigo-700 text-white" onClick={handleStartCountdown}>
              <Zap className="w-6 h-6 mr-2 fill-current" /> {isTarget ? 'ฉันพร้อมแล้ว! เริ่มจับเวลา 5 วิ' : 'เริ่มจับเวลา 5 วินาที!'}
            </Button>
          </div>
        )}

        {/* Judging Buttons */}
        {(isRevealing || timeLeft === 0) && (
          <div className="space-y-4 pt-2">
            <h4 className="font-bold text-slate-700 text-lg">
              {targetName} ตอบทันครบตามโจทย์ไหม?
            </h4>
            {isHost ? (
              <div className="flex gap-4 max-w-sm mx-auto">
                <Button
                  variant="secondary"
                  onClick={() => handleJudge(false)}
                  disabled={isTransitioning}
                  className="flex-1 py-4 font-bold text-rose-600 border-rose-200 hover:bg-rose-50 cursor-pointer disabled:opacity-60"
                >
                  <X className="w-5 h-5 mr-1" /> ไม่ทัน / ไม่ครบ
                </Button>
                <Button
                  onClick={() => handleJudge(true)}
                  disabled={isTransitioning}
                  className="flex-1 py-4 font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-md cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-5 h-5 mr-1" /> ทัน! (+1 แต้ม)
                </Button>
              </div>
            ) : (
              <p className="text-sm text-slate-400 font-medium py-2">
                ⏳ รอหัวหน้าห้องตัดสินและเริ่มรอบถัดไป...
              </p>
            )}
          </div>
        )}

      {/* Scoreboard */}
      <div className="w-full mt-4">
        <ScoreBoard players={Object.values(room.players || {}).filter(Boolean)} />
      </div>
    </div>
  );
}
