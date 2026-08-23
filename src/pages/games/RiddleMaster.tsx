import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScorePop } from '../../components/game/ScorePop';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { HelpCircle, Clock, Lightbulb, CheckCircle2, XCircle, Trophy, Sparkles } from 'lucide-react';
import {
  getSafeMaxRounds,
  buildPublicQuestion,
  isAllPlayersSubmitted,
  UniversalQuizActionPayload,
} from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function RiddleMaster() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [timer, setTimer] = useState(20);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [scorePopPoints, setScorePopPoints] = useState(0);
  const [scorePopType, setScorePopType] = useState<'correct' | 'wrong' | 'bonus'>('correct');
  const [scoreTrigger, setScoreTrigger] = useState(0);

  // Private Authoritative State on Host
  const privateSecretAnswerRef = useRef<string>('');
  const privateExplanationRef = useRef<string>('');
  const processedActionsRef = useRef<Set<string>>(new Set());
  const scoreResolvedRoundRef = useRef<number>(0);
  const hostInitRef = useRef(false);
  const feedbackPlayedRoundRef = useRef<number>(0);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const riddleText = room?.currentQuestion?.text || 'อะไรเอ่ย?';
  const options = room?.currentQuestion?.options || ['ตัวเลือก A', 'ตัวเลือก B', 'ตัวเลือก C', 'ตัวเลือก D'];
  const metadata = room?.currentQuestion?.metadata || {};
  const hint1 = metadata.hint1 || room?.currentQuestion?.hint || 'สังเกตลักษณะการใช้งาน';
  const hint2 = metadata.hint2 || 'คำใบ้เพิ่มเติมสำหรับการทาย';

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const isSubmitted = (room?.submittedPlayers || []).includes(playerId || '') || Boolean(room?.answers?.[playerId || '']);

  const revealedAnswer = isRevealed
    ? (room?.revealedAnswer || privateSecretAnswerRef.current || '')
    : '';
  const explanation = isRevealed
    ? (privateExplanationRef.current || metadata.explanation || 'คำตอบที่ถูกต้องตามปริศนา')
    : '';

  // Host Authoritative Score Resolver
  const resolveRoundAuthoritative = useCallback(() => {
    if (!isHost || !room) return;
    if (scoreResolvedRoundRef.current === currentRoundNum) return;
    scoreResolvedRoundRef.current = currentRoundNum;

    const secretAns = privateSecretAnswerRef.current;
    const currentScores = { ...(room.scores || {}) };
    let anyScoreChanged = false;

    console.log(`[UQ_RESOLVE]
gameId=riddle-master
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

      if (actionId && processedActionsRef.current.has(actionId)) continue;
      if (actionId) processedActionsRef.current.add(actionId);

      if (submissionRound !== currentRoundNum || (qId && room.currentQuestion?.id && qId !== room.currentQuestion.id)) {
        continue;
      }

      if (secretAns && choice.trim().toLowerCase() === secretAns.trim().toLowerCase()) {
        const startedAt = room.currentQuestion?.startedAt || submissionTs;
        const responseTimeMs = Math.max(0, submissionTs - startedAt);
        const timeRemaining = Math.max(0, Math.ceil((20000 - responseTimeMs) / 1000));
        const hintTierBonus = timeRemaining >= 12 ? 1000 : timeRemaining >= 6 ? 700 : 400;
        const speedBonus = timeRemaining * 10;
        const baseScore = hintTierBonus + speedBonus;

        currentScores[pId] = (currentScores[pId] || 0) + baseScore;
        anyScoreChanged = true;

        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${choice} actualAnswer=${secretAns} isCorrect=true scoreDelta=${baseScore} authority=HOST_AUTHORITATIVE_RESOLVER`);
      } else {
        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${choice} actualAnswer=${secretAns} isCorrect=false scoreDelta=0 authority=HOST_AUTHORITATIVE_RESOLVER`);
      }
    }

    if (anyScoreChanged) {
      updateScores(currentScores);
    }
    revealAnswers(secretAns);
  }, [isHost, room, currentRoundNum, updateScores, revealAnswers]);

  const { handleNextRound, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('riddle-master', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('riddle-master', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });

      privateSecretAnswerRef.current = q.answer || '';
      privateExplanationRef.current = q.metadata?.explanation || '';
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      return buildPublicQuestion({
        ...q,
        timeLimit: 20,
        startedAt: now,
        endsAt: now + 20000,
      });
    },
  });

  // Host auto-init round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('riddle-master', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('riddle-master', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });

      privateSecretAnswerRef.current = q.answer || '';
      privateExplanationRef.current = q.metadata?.explanation || '';
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      const publicQ = buildPublicQuestion({
        ...q,
        timeLimit: 20,
        startedAt: now,
        endsAt: now + 20000,
      });

      console.log(`[UQ_PRIVATE_ANSWER]
gameId=riddle-master
questionId=${publicQ.id}
correctAnswer=${privateSecretAnswerRef.current}
owner=HOST
path=rooms/${room.roomId}/private/host
accessibleBeforeReveal=false`);

      nextRound(publicQ);
    }
  }, [room?.gamePhase, isHost]);

  // Reset round state
  useEffect(() => {
    setSelectedChoice(null);
    setTimer(20);
    feedbackPlayedRoundRef.current = 0;
  }, [room?.currentRound]);

  // Authoritative Timeline Timer
  useEffect(() => {
    if (!room?.currentQuestion?.endsAt || isRevealed) return;

    const updateTimer = () => {
      const endsAt = room.currentQuestion!.endsAt!;
      const diff = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setTimer(diff);

      if (diff <= 0 && isHost && room.gamePhase === 'answering') {
        resolveRoundAuthoritative();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [room?.currentQuestion?.endsAt, isRevealed, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      resolveRoundAuthoritative();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  // Feedback on reveal
  useEffect(() => {
    if (isRevealed && room?.revealedAnswer && feedbackPlayedRoundRef.current !== currentRoundNum) {
      feedbackPlayedRoundRef.current = currentRoundNum;
      const rawAns = room.answers?.[playerId || ''];
      let myChoice = rawAns || selectedChoice || '';
      try {
        const parsed = JSON.parse(rawAns);
        if (parsed && typeof parsed === 'object' && parsed.selectedAnswer !== undefined) {
          myChoice = String(parsed.selectedAnswer);
        }
      } catch {}

      const isCorrect = Boolean(
        myChoice && room.revealedAnswer &&
        myChoice.trim().toLowerCase() === room.revealedAnswer.trim().toLowerCase()
      );

      if (isCorrect) {
        sound.playCorrect();
        hapticService.success();
        setScorePopType('correct');
        setScorePopPoints(1000);
      } else {
        sound.playWrong();
        hapticService.error();
        setScorePopType('wrong');
        setScorePopPoints(0);
      }
      setScoreTrigger((prev) => prev + 1);
    }
  }, [isRevealed, room?.revealedAnswer, currentRoundNum, playerId, selectedChoice, room?.answers]);

  const handleSelectChoice = (choice: string) => {
    if (isSubmitted || isRevealed || timer === 0) return;
    setSelectedChoice(choice);
    sound.playClick();

    const now = Date.now();
    const actionId = `uq_riddle-master_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId: 'riddle-master',
      playerId: playerId || '',
      round: currentRoundNum,
      questionId: room?.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: choice,
      timestamp: now,
    };

    console.log(`[UQ_SUBMIT]
gameId=riddle-master
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${choice}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

    submitAnswer(JSON.stringify(payload));
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-black rounded-full border border-indigo-200 shadow-xs flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" /> รอบที่ {currentRoundNum} / {maxRounds}
          </span>
        </div>
        <div className={`text-xs font-black px-3 py-1 rounded-full border shadow-xs flex items-center gap-1.5 transition-colors ${
          timer <= 5 ? 'bg-rose-100 text-rose-700 border-rose-200 animate-pulse' : 'bg-white text-slate-600 border-slate-200'
        }`}>
          <Clock className="w-3.5 h-3.5" /> {timer}s
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto space-y-4">
        {/* Riddle Question Card */}
        <div className="w-full bg-linear-to-br from-indigo-900 via-indigo-800 to-indigo-700 text-white rounded-3xl p-6 shadow-xl border border-indigo-700 text-center relative overflow-hidden">
          <div className="inline-flex p-2 bg-white/10 rounded-xl text-xs font-black mb-3">
            ❓ ปริศนาอะไรเอ่ย?
          </div>
          <h2 className="text-2xl sm:text-3xl font-black leading-snug tracking-tight">
            {riddleText}
          </h2>
        </div>

        {/* Progressive Hints Section */}
        <div className="w-full space-y-2">
          <div className={`p-3.5 rounded-2xl border transition-all text-xs font-bold flex items-center gap-2.5 ${
            timer <= 12 || isRevealed
              ? 'bg-amber-50 border-amber-200 text-amber-900 shadow-xs'
              : 'bg-slate-100 border-slate-200 text-slate-400 opacity-60'
          }`}>
            <Lightbulb className={`w-4 h-4 shrink-0 ${timer <= 12 || isRevealed ? 'text-amber-500 fill-amber-400' : 'text-slate-400'}`} />
            <span>
              {timer <= 12 || isRevealed ? `คำใบ้ที่ 1: ${hint1}` : 'คำใบ้ที่ 1 (จะปลดล็อกเมื่อเหลือ 12 วินาที)'}
            </span>
          </div>

          <div className={`p-3.5 rounded-2xl border transition-all text-xs font-bold flex items-center gap-2.5 ${
            timer <= 6 || isRevealed
              ? 'bg-indigo-50 border-indigo-200 text-indigo-900 shadow-xs'
              : 'bg-slate-100 border-slate-200 text-slate-400 opacity-60'
          }`}>
            <Sparkles className={`w-4 h-4 shrink-0 ${timer <= 6 || isRevealed ? 'text-indigo-500 fill-indigo-400' : 'text-slate-400'}`} />
            <span>
              {timer <= 6 || isRevealed ? `คำใบ้ที่ 2: ${hint2}` : 'คำใบ้ที่ 2 (จะปลดล็อกเมื่อเหลือ 6 วินาที)'}
            </span>
          </div>
        </div>

        {/* Choices Grid */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
          {options.map((opt, idx) => {
            const isSelected = selectedChoice === opt;
            const isCorrectChoice = opt === revealedAnswer;

            let buttonStyle = 'bg-white border-slate-200 hover:border-indigo-300 text-slate-800';
            if (isRevealed) {
              if (isCorrectChoice) {
                buttonStyle = 'bg-emerald-500 border-emerald-600 text-white shadow-md';
              } else if (isSelected) {
                buttonStyle = 'bg-rose-500 border-rose-600 text-white';
              } else {
                buttonStyle = 'bg-slate-100 border-slate-200 text-slate-400 opacity-60';
              }
            } else if (isSelected) {
              buttonStyle = 'bg-indigo-600 border-indigo-700 text-white shadow-md';
            }

            return (
              <button
                key={idx}
                disabled={Boolean(selectedChoice) || isRevealed || timer === 0}
                onClick={() => handleSelectChoice(opt)}
                className={`p-4 rounded-2xl border-2 font-bold text-sm sm:text-base text-left transition-all flex items-center justify-between shadow-xs ${buttonStyle}`}
              >
                <span>{opt}</span>
                {isRevealed && isCorrectChoice && <CheckCircle2 className="w-5 h-5 text-white shrink-0" />}
                {isRevealed && isSelected && !isCorrectChoice && <XCircle className="w-5 h-5 text-white shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Reveal Explanation & Host Next Round */}
        {isRevealed && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full bg-white rounded-3xl p-5 border border-slate-200 shadow-lg text-center"
          >
            <div className="text-xs font-black text-slate-400 uppercase mb-1">เฉลยและคำอธิบาย:</div>
            <div className="text-xl font-black text-emerald-600 mb-1">{revealedAnswer}</div>
            <p className="text-xs font-medium text-slate-600 mb-4">{explanation}</p>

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
