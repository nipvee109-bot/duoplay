import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  buildPublicQuestion,
  UniversalQuizActionPayload,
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
  const [streak, setStreak] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Private Authoritative State on Host
  const privateSecretAnswerRef = useRef<string | null>(null);
  const processedActionsRef = useRef<Set<string>>(new Set());
  const scoreResolvedRoundRef = useRef<number>(0);
  const hostInitRef = useRef(false);
  const roundStartTimeRef = useRef(0);
  const feedbackPlayedRoundRef = useRef<number>(0);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const displayText = room?.currentQuestion?.text || 'เตรียมพร้อม...';
  const displayOptions = room?.currentQuestion?.options || [];

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const revealedAnswer = isRevealed
    ? (room?.revealedAnswer || (isHost ? privateSecretAnswerRef.current : ''))
    : '';

  const hasSubmitted = (room?.submittedPlayers || []).includes(playerId || '') || Boolean(room?.answers?.[playerId || '']);

  // Authoritative Score Resolver on Host
  const resolveRoundAuthoritative = useCallback(() => {
    if (!isHost || !room) return;
    if (scoreResolvedRoundRef.current === currentRoundNum) return;
    scoreResolvedRoundRef.current = currentRoundNum;

    const secretAnswer = privateSecretAnswerRef.current || '';
    const currentScores = { ...(room.scores || {}) };
    let anyScoreChanged = false;

    console.log(`[UQ_RESOLVE]
gameId=${gameId}
round=${currentRoundNum}
resolvedAnswers=${Object.keys(room.answers || {}).length}
correctAnswerSource=privateSecretAnswerRef
winner=calculating
scoreDeltas=applied
authority=HOST_AUTHORITATIVE_RESOLVER`);

    for (const [pId, rawAns] of Object.entries(room.answers || {})) {
      let choice = rawAns;
      let actionId = '';
      let qId = '';
      let submissionRound = currentRoundNum;
      let submissionTs = Date.now();

      try {
        const parsed = JSON.parse(rawAns);
        if (parsed && typeof parsed === 'object') {
          choice = parsed.selectedAnswer !== undefined ? String(parsed.selectedAnswer) : rawAns;
          actionId = parsed.actionId || '';
          qId = parsed.questionId || '';
          submissionRound = parsed.round || currentRoundNum;
          submissionTs = parsed.timestamp || Date.now();
        }
      } catch {}

      // Duplicate Guard
      if (actionId && processedActionsRef.current.has(actionId)) {
        console.warn(`[UQ_DUPLICATE] playerId=${pId} actionId=${actionId} duplicate=true accepted=false`);
        continue;
      }
      if (actionId) processedActionsRef.current.add(actionId);

      // Stale Guard
      if (submissionRound !== currentRoundNum || (qId && room.currentQuestion?.id && qId !== room.currentQuestion.id)) {
        console.warn(`[UQ_STALE] playerId=${pId} incomingRound=${submissionRound} currentRound=${currentRoundNum} accepted=false`);
        continue;
      }

      // Verification
      const isCorrect = Boolean(secretAnswer && choice === secretAnswer);
      if (isCorrect) {
        const startedAt = room.currentQuestion?.startedAt || submissionTs;
        const responseTimeMs = Math.max(0, submissionTs - startedAt);
        const speedBonus = Math.max(0, Math.floor((5000 - responseTimeMs) / 100));
        const points = 100 + speedBonus;
        currentScores[pId] = (currentScores[pId] || 0) + points;
        anyScoreChanged = true;

        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${choice} actualAnswer=${secretAnswer} isCorrect=true scoreDelta=${points} authority=HOST_AUTHORITATIVE_RESOLVER`);
      } else {
        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${choice} actualAnswer=${secretAnswer} isCorrect=false scoreDelta=0 authority=HOST_AUTHORITATIVE_RESOLVER`);
      }
    }

    if (anyScoreChanged) {
      updateScores(currentScores);
    }
    revealAnswers(secretAnswer);
  }, [isHost, room, currentRoundNum, gameId, updateScores, revealAnswers]);

  // Host Auto-Init Round 1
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

      privateSecretAnswerRef.current = q.answer || '';
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      const publicQ = buildPublicQuestion({
        ...q,
        timeLimit: 5,
        startedAt: now,
        endsAt: now + 5000,
      });

      console.log(`[UQ_PRIVATE_ANSWER]
gameId=${gameId}
questionId=${publicQ.id}
correctAnswer=${privateSecretAnswerRef.current}
owner=HOST
path=rooms/${room.roomId}/private/host
accessibleBeforeReveal=false`);

      nextRound(publicQ);
    }
  }, [room?.gamePhase, isHost]);

  // Reset on round change
  useEffect(() => {
    if (!room || !room.currentQuestion) return;
    setSelectedAnswer(null);
    setAnswerResult(null);
    setRoundReady(false);
    setTimer(5);
    feedbackPlayedRoundRef.current = 0;
    setShowCountdown(true);
  }, [room?.currentRound]);

  const handleCountdownComplete = () => {
    setShowCountdown(false);
    setRoundReady(true);
    roundStartTimeRef.current = Date.now();
  };

  // Authoritative Timeline Timer
  useEffect(() => {
    if (!roundReady || !room?.currentQuestion?.endsAt || isRevealed || hasSubmitted) return;

    const updateTimer = () => {
      const endsAt = room.currentQuestion!.endsAt!;
      const diff = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setTimer(diff);

      if (diff <= 0) {
        if (!hasSubmitted) {
          const now = Date.now();
          const actionId = `uq_${gameId}_${currentRoundNum}_${playerId}_${now}`;
          const payload: UniversalQuizActionPayload = {
            actionId,
            gameId,
            playerId: playerId || '',
            round: currentRoundNum,
            questionId: room.currentQuestion?.id || '',
            selectedAnswer: '__TIMEOUT__',
            timestamp: now,
          };
          submitAnswer(JSON.stringify(payload));
          setAnswerResult('wrong');
          setStreak(0);
          sound.playError();
        }
        if (isHost && room.gamePhase === 'answering') {
          resolveRoundAuthoritative();
        }
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [roundReady, room?.currentQuestion?.endsAt, isRevealed, hasSubmitted, isHost, room?.gamePhase, resolveRoundAuthoritative, gameId, currentRoundNum, playerId, submitAnswer]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      resolveRoundAuthoritative();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  // Trigger local sound & pop on reveal
  useEffect(() => {
    if (isRevealed && room?.revealedAnswer && feedbackPlayedRoundRef.current !== currentRoundNum) {
      feedbackPlayedRoundRef.current = currentRoundNum;
      const rawAns = room.answers?.[playerId || ''];
      let myChoice = rawAns || selectedAnswer || '';
      try {
        const parsed = JSON.parse(rawAns);
        if (parsed && typeof parsed === 'object' && parsed.selectedAnswer !== undefined) {
          myChoice = String(parsed.selectedAnswer);
        }
      } catch {}

      const isCorrect = Boolean(myChoice && myChoice === room.revealedAnswer);
      if (isCorrect) {
        const newStreak = streak + 1;
        setStreak(newStreak);
        setScorePopType(newStreak >= 3 ? 'bonus' : 'correct');
        setScorePopPoints(100);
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
    }
  }, [isRevealed, room?.revealedAnswer, currentRoundNum, playerId, selectedAnswer, room?.answers, streak]);

  if (!room || !playerId) return null;

  const allPlayers = Object.values(room.players || {}).filter(Boolean);

  const getCleanAnswer = (rawAns: string | undefined) => {
    if (!rawAns) return '—';
    if (rawAns === '__TIMEOUT__') return '⏱ หมดเวลา';
    try {
      const parsed = JSON.parse(rawAns);
      if (parsed && typeof parsed === 'object' && parsed.selectedAnswer !== undefined) {
        return parsed.selectedAnswer === '__TIMEOUT__' ? '⏱ หมดเวลา' : String(parsed.selectedAnswer);
      }
    } catch {}
    return rawAns;
  };

  const handleAnswer = (answer: string) => {
    if (hasSubmitted || isRevealed || !roundReady) return;
    setSelectedAnswer(answer);

    const now = Date.now();
    const actionId = `uq_${gameId}_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId,
      playerId,
      round: currentRoundNum,
      questionId: room.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: answer,
      timestamp: now,
    };

    console.log(`[UQ_SUBMIT]
gameId=${gameId}
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${answer}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

    submitAnswer(JSON.stringify(payload));
  };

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

      privateSecretAnswerRef.current = rawNextQ.answer || '';
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      const publicNextQ = buildPublicQuestion({
        ...rawNextQ,
        timeLimit: 5,
        startedAt: now,
        endsAt: now + 5000,
      });

      if (nextRoundNum > maxRounds) {
        endGameSession(session.gameSessionId, room.roomId);
      }

      await safeAdvanceRound({
        room,
        isHost,
        nextQuestion: publicNextQ,
        maxRounds,
        nextRoundFn: nextRound,
        finishGameFn: finishGame,
      });
    } catch {
      // Retry safely
    } finally {
      clearTimeout(watchdog);
      setIsTransitioning(false);
    }
  };

  const timerColor = timer <= 1 ? 'text-rose-500' : timer <= 2 ? 'text-amber-500' : 'text-emerald-500';
  const timerBg = timer <= 1 ? 'bg-rose-500' : timer <= 2 ? 'bg-amber-500' : 'bg-emerald-500';
  const timerPercent = (timer / 5) * 100;

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full relative">
      <CountdownOverlay
        active={showCountdown}
        onComplete={handleCountdownComplete}
        variant="fast"
        labels={['Ready?', 'GO!']}
      />

      <ScorePop trigger={scoreTrigger} points={scorePopPoints} type={scorePopType} combo={streak >= 3 ? streak : undefined} />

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

      {hasSubmitted && !isRevealed && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`w-full p-5 rounded-2xl border-2 text-center mb-6 bg-slate-50 border-slate-200 text-slate-800`}
        >
          <div className="flex items-center justify-center gap-2 text-xl font-black">
            <CheckCircle2 className="w-6 h-6 text-emerald-500" /> บันทึกคำตอบแล้ว!
          </div>
          <p className="text-xs text-slate-500 mt-2">⏳ รอผู้เล่นคนอื่นและเปิดเฉลย...</p>
        </motion.div>
      )}

      {isRevealed && (
        <div className="w-full space-y-4">
          {revealedAnswer && (
            <div className="w-full p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 text-center">
              <p className="text-xs font-bold text-emerald-600 uppercase mb-1">คำตอบที่ถูกต้อง</p>
              <p className="text-xl font-black text-emerald-800">{revealedAnswer}</p>
            </div>
          )}

          <div className="w-full p-4 rounded-2xl bg-white border border-slate-100 shadow-sm">
            <p className="text-xs font-bold text-slate-500 mb-3">คำตอบของทุกคน:</p>
            <div className="space-y-2">
              {allPlayers.map((p) => {
                const cleanAns = getCleanAnswer(room.answers?.[p.playerId]);
                const pCorrect = Boolean(revealedAnswer && cleanAns === revealedAnswer);
                return (
                  <div
                    key={p.playerId}
                    className={`flex items-center justify-between p-2.5 rounded-xl ${
                      pCorrect ? 'bg-emerald-50' : 'bg-slate-50'
                    }`}
                  >
                    <span className="font-bold text-slate-700 text-sm">{p.name}</span>
                    <span className={`text-sm font-bold ${pCorrect ? 'text-emerald-600' : 'text-slate-400'}`}>
                      {cleanAns}
                      {pCorrect && ' ✓'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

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
