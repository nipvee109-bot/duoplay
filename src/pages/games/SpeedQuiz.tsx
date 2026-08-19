import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CountdownOverlay } from '../../components/game/CountdownOverlay';
import { ScorePop } from '../../components/game/ScorePop';
import { getGameDefinition } from '../../games/gameDefinitions';
import { sound } from '../../utils/sound';
import { Zap, Clock, Trophy, Play, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import {
  getSafeQuestionIndex,
  getSafeMaxRounds,
  isAllPlayersSubmitted,
  normalizeQuestion,
  buildSafeQuestion,
} from '../../games/utils/gameFlowUtils';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  endGameSession,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';
import { safeAdvanceRound } from '../../games/utils/gameRecoveryUtils';

interface SpeedQuizProps {
  gameId?: string;
}

export function SpeedQuiz({ gameId: propGameId }: SpeedQuizProps) {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const gameId = propGameId || room?.gameType || 'brain-rush';
  const gameDef = getGameDefinition(gameId as any);

  const [showCountdown, setShowCountdown] = useState(false);
  const [roundReady, setRoundReady] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answerResult, setAnswerResult] = useState<'correct' | 'wrong' | null>(null);
  const [scoreTrigger, setScoreTrigger] = useState(0);
  const [scorePopType, setScorePopType] = useState<'correct' | 'wrong' | 'bonus'>('correct');
  const [scorePopPoints, setScorePopPoints] = useState(0);
  const [timer, setTimer] = useState(5);
  const [timerActive, setTimerActive] = useState(false);
  const [streak, setStreak] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hostInitRef = useRef(false);
  const roundStartTimeRef = useRef(0);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const displayText = room?.currentQuestion?.text || 'เตรียมพร้อม...';
  const displayOptions = room?.currentQuestion?.options || [];
  const correctAnswer = room?.currentQuestion?.answer || '';

  const hasSubmitted = (room?.submittedPlayers || []).includes(playerId || '');
  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');

  // --- Host Auto-Init Round 1 ---
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession(gameId, room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent(gameId, session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
        playerCount: Object.keys(room.players || {}).length,
      });
      const safeQ = buildSafeQuestion(q);
      nextRound(safeQ);
    }
  }, [room?.gamePhase, isHost]);

  // --- Show countdown on round change ---
  useEffect(() => {
    if (!room || !room.currentQuestion) return;
    setSelectedAnswer(null);
    setAnswerResult(null);
    setRoundReady(false);
    setTimerActive(false);
    setTimer(5);
    setShowCountdown(true);
  }, [room?.currentRound]);

  // --- Countdown completion ---
  const handleCountdownComplete = () => {
    setShowCountdown(false);
    setRoundReady(true);
    setTimerActive(true);
    roundStartTimeRef.current = Date.now();
  };

  // --- Timer logic ---
  useEffect(() => {
    if (!timerActive || hasSubmitted || isRevealed) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setTimerActive(false);
          // Auto-submit timeout
          if (!hasSubmitted) {
            submitAnswer('__TIMEOUT__');
            setScorePopType('wrong');
            setScorePopPoints(0);
            setScoreTrigger((s) => s + 1);
            setAnswerResult('wrong');
            setStreak(0);
            sound.playError();
          }
          return 0;
        }
        if (prev <= 2) sound.playTimerWarning();
        else if (prev <= 3) sound.playTimerTick();
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerActive, hasSubmitted, isRevealed]);

  // --- Auto-reveal when all submitted ---
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const allPlayers = Object.values(room.players || {}).filter(Boolean);

  // --- Handle answer ---
  const handleAnswer = (answer: string) => {
    if (hasSubmitted || isRevealed || !roundReady) return;
    setSelectedAnswer(answer);

    const responseTimeMs = Date.now() - roundStartTimeRef.current;
    const isCorrect = answer === correctAnswer;

    if (isCorrect) {
      const speedBonus = Math.max(0, Math.floor((5000 - responseTimeMs) / 100));
      const points = 100 + speedBonus;
      const newStreak = streak + 1;
      setStreak(newStreak);

      const newScores = { ...(room.scores || {}) };
      newScores[playerId] = (newScores[playerId] || 0) + points;
      updateScores(newScores);

      setScorePopType(newStreak >= 3 ? 'bonus' : 'correct');
      setScorePopPoints(points);
      setAnswerResult('correct');
      sound.playSuccess();
    } else {
      setStreak(0);
      setScorePopType('wrong');
      setScorePopPoints(0);
      setAnswerResult('wrong');
      sound.playError();
    }

    setScoreTrigger((s) => s + 1);
    submitAnswer(answer);
  };

  // --- Handle next round ---
  const handleNextRound = async () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    setIsTransitioning(true);

    const watchdog = setTimeout(() => setIsTransitioning(false), 4500);

    try {
      const nextRoundNum = (room.currentRound || 1) + 1;
      const session = getOrCreateGameSession(gameId, room.roomId, room.gameSessionId);
      const rawNextQ = getNextSessionContent(gameId, session.gameSessionId, {
        roomId: room.roomId,
        round: nextRoundNum,
        playerCount: allPlayers.length,
      });
      const safeQ = buildSafeQuestion(rawNextQ);

      if (nextRoundNum > maxRounds) {
        endGameSession(session.gameSessionId, room.roomId);
      }

      await safeAdvanceRound({
        room,
        isHost,
        nextQuestion: safeQ,
        maxRounds,
        nextRoundFn: nextRound,
        finishGameFn: finishGame,
      });
    } catch {
      // Swallow — will retry
    } finally {
      clearTimeout(watchdog);
      setIsTransitioning(false);
    }
  };

  // --- Timer color ---
  const timerColor = timer <= 1 ? 'text-rose-500' : timer <= 2 ? 'text-amber-500' : 'text-emerald-500';
  const timerBg = timer <= 1 ? 'bg-rose-500' : timer <= 2 ? 'bg-amber-500' : 'bg-emerald-500';
  const timerPercent = (timer / 5) * 100;

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full relative">
      {/* Countdown Overlay */}
      <CountdownOverlay
        active={showCountdown}
        onComplete={handleCountdownComplete}
        variant="fast"
        labels={['Ready?', 'GO!']}
      />

      {/* Score Pop */}
      <ScorePop trigger={scoreTrigger} points={scorePopPoints} type={scorePopType} combo={streak >= 3 ? streak : undefined} />

      {/* Header */}
      <div className="w-full text-center mb-4">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Zap className="w-6 h-6 text-amber-500" />
          {gameDef?.name || 'Speed Quiz'}
        </h2>
        <div className="flex items-center justify-center gap-3 mt-1">
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100/60">
            รอบที่ {currentRoundNum} / {maxRounds}
          </span>
          {streak >= 2 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-xs font-black text-orange-700 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/60"
            >
              🔥 Streak × {streak}
            </motion.span>
          )}
        </div>
      </div>

      {/* Timer Bar */}
      {roundReady && !isRevealed && (
        <div className="w-full mb-4">
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${timerBg}`}
              initial={{ width: '100%' }}
              animate={{ width: `${timerPercent}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="flex justify-between mt-1">
            <span className={`text-sm font-black ${timerColor}`}>
              <Clock className="w-3.5 h-3.5 inline mr-1" />
              {timer}s
            </span>
            <span className="text-xs text-slate-400 font-medium">
              คะแนน: {room.scores?.[playerId] || 0}
            </span>
          </div>
        </div>
      )}

      {/* Question Card */}
      <Card className="w-full p-6 sm:p-8 text-center bg-white border border-slate-100 shadow-lg rounded-3xl mb-5">
        <AnimatePresence mode="wait">
          <motion.h3
            key={room.currentRound}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="text-2xl sm:text-3xl font-black text-slate-800 leading-relaxed"
          >
            {displayText}
          </motion.h3>
        </AnimatePresence>
      </Card>

      {/* Answer Buttons */}
      {roundReady && !isRevealed && !hasSubmitted && displayOptions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-6">
          {displayOptions.map((opt, idx) => (
            <motion.button
              key={idx}
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={() => handleAnswer(opt)}
              className="p-5 rounded-2xl border-2 bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 text-left font-bold text-lg transition-all cursor-pointer shadow-sm active:shadow-none"
            >
              <span className="text-xs font-black bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg mr-2.5 inline-block">
                {String.fromCharCode(65 + idx)}
              </span>
              {opt}
            </motion.button>
          ))}
        </div>
      )}

      {/* Answer Feedback (after submission, before reveal) */}
      {hasSubmitted && !isRevealed && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`w-full p-5 rounded-2xl border-2 text-center mb-6 ${
            answerResult === 'correct'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center justify-center gap-2 text-xl font-black">
            {answerResult === 'correct' ? (
              <><CheckCircle2 className="w-6 h-6" /> ถูกต้อง!</>
            ) : (
              <><XCircle className="w-6 h-6" /> ผิด</>
            )}
          </div>
          {answerResult === 'correct' && scorePopPoints > 0 && (
            <p className="text-sm font-bold mt-1 opacity-80">+{scorePopPoints} คะแนน</p>
          )}
          <p className="text-xs text-slate-500 mt-2">⏳ รอผู้เล่นคนอื่น...</p>
        </motion.div>
      )}

      {/* Revealed State */}
      {isRevealed && (
        <div className="w-full space-y-4">
          {/* Correct Answer Highlight */}
          <div className="w-full p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-center">
            <p className="text-xs font-bold text-emerald-600 uppercase mb-1">คำตอบที่ถูกต้อง</p>
            <p className="text-xl font-black text-emerald-800">{correctAnswer}</p>
          </div>

          {/* All player answers */}
          <div className="w-full p-4 rounded-2xl bg-white border border-slate-100 shadow-sm">
            <p className="text-xs font-bold text-slate-500 mb-3">คำตอบของทุกคน:</p>
            <div className="space-y-2">
              {allPlayers.map((p) => {
                const pAnswer = room.answers?.[p.playerId];
                const pCorrect = pAnswer === correctAnswer;
                return (
                  <div
                    key={p.playerId}
                    className={`flex items-center justify-between p-2.5 rounded-xl ${
                      pCorrect ? 'bg-emerald-50' : 'bg-slate-50'
                    }`}
                  >
                    <span className="font-bold text-slate-700 text-sm">{p.name}</span>
                    <span className={`text-sm font-bold ${pCorrect ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {pAnswer === '__TIMEOUT__' ? '⏱ หมดเวลา' : pAnswer || '—'}
                      {pCorrect && ' ✓'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Host: Next Round */}
          {isHost && (
            <Button
              size="lg"
              className="w-full py-5 text-lg font-black"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {currentRoundNum >= maxRounds ? (
                <><Trophy className="w-5 h-5 mr-2" /> ดูผลลัพธ์</>
              ) : (
                <><ArrowRight className="w-5 h-5 mr-2" /> รอบถัดไป</>
              )}
            </Button>
          )}

          {!isHost && (
            <p className="text-sm text-slate-500 text-center font-medium mt-3">
              ⏳ รอโฮสต์เริ่มรอบถัดไป...
            </p>
          )}
        </div>
      )}
    </div>
  );
}
