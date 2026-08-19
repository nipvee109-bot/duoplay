import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScorePop } from '../../components/game/ScorePop';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Crosshair, Clock, CheckCircle2, XCircle, Trophy, Sparkles } from 'lucide-react';
import { getSafeMaxRounds, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function OddOneOut() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [timer, setTimer] = useState(10);
  const [selectedCellIndex, setSelectedCellIndex] = useState<number | null>(null);
  const [scorePopPoints, setScorePopPoints] = useState(0);
  const [scorePopType, setScorePopType] = useState<'correct' | 'wrong' | 'bonus'>('correct');
  const [scoreTrigger, setScoreTrigger] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hostInitRef = useRef(false);
  const scoreCalculatedRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('odd-one-out', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('odd-one-out', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
      return buildSafeQuestion(q);
    },
  });

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('odd-one-out', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('odd-one-out', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(buildSafeQuestion(q));
    }
  }, [room?.gamePhase, isHost]);

  // Reset round state on round change
  useEffect(() => {
    setSelectedCellIndex(null);
    setTimer(10);
    scoreCalculatedRef.current = false;

    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [room?.currentRound]);

  const metadata = room?.currentQuestion?.metadata || {};
  const items: string[] = metadata.items || room?.currentQuestion?.options || ['🐶', '🐱', '🐭', '🐹', '🚗', '🐰', '🦊', '🐻', '🐼'];
  const targetOddIndex: number = metadata.oddIndex ?? (items.indexOf(room?.currentQuestion?.answer || '') !== -1 ? items.indexOf(room?.currentQuestion?.answer || '') : 4);
  const oddItem = items[targetOddIndex] || items[0];
  const category = metadata.category || room?.currentQuestion?.category || 'สังเกตความแตกต่าง';
  const explanation = metadata.explanation || (room?.currentQuestion as any)?.explanation || `${oddItem} คือชิ้นที่ไม่เข้าพวก`;

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const isSubmitted = (room?.submittedPlayers || []).includes(playerId || '');
  const allSubmitted = (room?.submittedPlayers || []).length >= Object.keys(room?.players || {}).length;

  // Auto-reveal when all submitted or timer expires
  useEffect(() => {
    if ((allSubmitted || timer === 0) && !isRevealed && isHost && room?.gamePhase !== 'revealing') {
      revealAnswers();
    }
  }, [allSubmitted, timer, isRevealed, isHost]);

  const handleSelectCell = (index: number) => {
    if (isSubmitted || isRevealed || timer === 0) return;
    setSelectedCellIndex(index);
    sound.playClick();

    const isCorrect = index === targetOddIndex;
    let score = 0;
    if (isCorrect) {
      sound.playCorrect();
      hapticService.success();
      // Base 500 + Speed Bonus up to 500
      score = 500 + Math.round((timer / 10) * 500);
      setScorePopType('correct');
      setScorePopPoints(score);
      setScoreTrigger((prev) => prev + 1);
    } else {
      sound.playWrong();
      hapticService.error();
      setScorePopType('wrong');
      setScorePopPoints(0);
      setScoreTrigger((prev) => prev + 1);
    }

    submitAnswer(JSON.stringify({ index, isCorrect, score, timeRemaining: timer }));
  };

  // Authoritative scoring on host
  useEffect(() => {
    if (isRevealed && !scoreCalculatedRef.current && isHost && room?.answers) {
      scoreCalculatedRef.current = true;
      const currentScores = room.scores || {};
      const newScores = { ...currentScores };

      for (const [pId, rawAns] of Object.entries(room.answers)) {
        try {
          const parsed = JSON.parse(rawAns);
          if (parsed.isCorrect && parsed.score) {
            newScores[pId] = (newScores[pId] || 0) + parsed.score;
          }
        } catch {}
      }

      updateScores(newScores);
    }
  }, [isRevealed, isHost, room?.answers]);

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full border border-emerald-200 shadow-xs flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5" /> รอบที่ {currentRoundNum} / {maxRounds}
          </span>
        </div>
        <div className={`text-xs font-black px-3 py-1 rounded-full border shadow-xs flex items-center gap-1.5 transition-colors ${
          timer <= 3 ? 'bg-rose-100 text-rose-700 border-rose-200 animate-pulse' : 'bg-white text-slate-600 border-slate-200'
        }`}>
          <Clock className="w-3.5 h-3.5" /> {timer}s
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto space-y-4">
        {/* Title Banner */}
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
            แตะตัวเลือกที่ <span className="text-rose-600 underline">"ไม่เข้าพวก"</span>!
          </h2>
          <p className="text-xs font-bold text-slate-400 mt-1">({category})</p>
        </div>

        {/* 3x3 Visual Grid */}
        <div className="w-full max-w-sm aspect-square grid grid-cols-3 gap-3 p-3 bg-slate-100 rounded-3xl border-2 border-slate-200 shadow-inner">
          {items.slice(0, 9).map((item, idx) => {
            const isSelected = selectedCellIndex === idx;
            const isTarget = idx === targetOddIndex;

            let cellStyle = 'bg-white border-slate-200 hover:border-emerald-300 hover:scale-[1.02] shadow-xs';
            if (isRevealed) {
              if (isTarget) {
                cellStyle = 'bg-emerald-500 border-emerald-600 text-white shadow-lg ring-4 ring-emerald-200 scale-105';
              } else if (isSelected) {
                cellStyle = 'bg-rose-500 border-rose-600 text-white opacity-80';
              } else {
                cellStyle = 'bg-slate-200 border-slate-300 opacity-40';
              }
            } else if (isSelected) {
              cellStyle = 'bg-indigo-600 border-indigo-700 text-white shadow-md ring-2 ring-indigo-200';
            }

            return (
              <motion.button
                key={idx}
                whileTap={{ scale: 0.92 }}
                disabled={Boolean(selectedCellIndex !== null) || isRevealed || timer === 0}
                onClick={() => handleSelectCell(idx)}
                className={`rounded-2xl border-2 text-4xl sm:text-5xl flex items-center justify-center transition-all cursor-pointer ${cellStyle}`}
              >
                <span>{item}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Feedback / Waiting text */}
        {selectedCellIndex !== null && !isRevealed && (
          <p className="text-center text-xs font-bold text-indigo-600 animate-pulse">
            เลือกแล้ว! กำลังรอเพื่อนๆ ในห้อง...
          </p>
        )}

        {/* Reveal Explanation Card */}
        {isRevealed && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-white rounded-3xl p-5 border border-slate-200 shadow-lg text-center"
          >
            <div className="text-xs font-black text-slate-400 uppercase mb-1">เฉลยและเหตุผล:</div>
            <div className="text-3xl font-black mb-1">{oddItem}</div>
            <p className="text-xs font-bold text-slate-700 mb-4">{explanation}</p>

            {isHost && (
              <Button
                onClick={handleNextRound}
                disabled={isTransitioning}
                className="w-full py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg"
              >
                {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'ไปข้อถัดไป ➔'}
              </Button>
            )}
          </motion.div>
        )}
      </div>

      <ScorePop
        trigger={scoreTrigger}
        points={scorePopPoints}
        type={scorePopType}
      />
    </div>
  );
}
