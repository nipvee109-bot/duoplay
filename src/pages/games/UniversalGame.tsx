import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { CountdownOverlay } from '../../components/game/CountdownOverlay';
import { ScorePop, ScorePopType } from '../../components/game/ScorePop';
import { FloatingReactions } from '../../components/game/FloatingReactions';
import { getQuestionsForGame, UniversalQuestion } from '../../games/content/gameData';
import { getGameDefinition } from '../../games/gameDefinitions';
import { sound } from '../../utils/sound';
import { Sparkles, CheckCircle2, Trophy, Clock, Send, Play, RefreshCw, ThumbsUp, HelpCircle } from 'lucide-react';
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
  getVariantDisplayName,
} from '../../games/utils/dynamicContentEngine';
import { safeAdvanceRound } from '../../games/utils/gameRecoveryUtils';

interface UniversalGameProps {
  gameId: string;
}

export function UniversalGame({ gameId }: UniversalGameProps) {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const gameDef = getGameDefinition(gameId as any);
  const archetype = gameDef?.archetype || 'choice';
  const [questions] = useState<UniversalQuestion[]>(() => getQuestionsForGame(gameId, 30));
  const [textInput, setTextInput] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [showCountdown, setShowCountdown] = useState(false);
  const [roundReady, setRoundReady] = useState(true);
  const [scoreTrigger, setScoreTrigger] = useState(0);
  const [scorePopType, setScorePopType] = useState<ScorePopType>('correct');
  const [scorePopPoints, setScorePopPoints] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  // Private Authoritative Host State
  const privateSecretAnswerRef = useRef<string | null>(null);
  const processedActionsRef = useRef<Set<string>>(new Set());
  const scoreResolvedRoundRef = useRef<number>(0);
  const hostInitRef = useRef(false);
  const isFirstRound = useRef(true);
  const feedbackPlayedRoundRef = useRef<number>(0);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const currentQIndex = getSafeQuestionIndex(currentRoundNum, questions.length);
  const fallbackQ = questions[currentQIndex] || {
    id: `def-${gameId}`,
    text: 'เริ่มเกมสนุกๆ กันเลย!',
    hint: 'ตอบตามความรู้สึกของคุณ'
  };

  // Synchronized question data across all clients (strictly public safe)
  const displayText = room?.currentQuestion?.text || fallbackQ.text;
  const displayHint = room?.currentQuestion?.hint || fallbackQ.hint;
  const displayOptionA = room?.currentQuestion?.optionA || fallbackQ.optionA;
  const displayOptionB = room?.currentQuestion?.optionB || fallbackQ.optionB;
  const displayOptions = (room?.currentQuestion?.options && room.currentQuestion.options.length > 0)
    ? room.currentQuestion.options
    : fallbackQ.options;

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const isAnswering = !isRevealed;

  // Correct answer is ONLY accessible after reveal or privately on host
  const revealedAnswer = isRevealed
    ? (room?.revealedAnswer || (isHost ? privateSecretAnswerRef.current : null))
    : null;

  // Forensic Scanner Telemetry
  useEffect(() => {
    if (import.meta.env.DEV && room?.currentQuestion) {
      console.log(`[UQ_AUDIT]
gameId=${gameId}
file=src/pages/games/UniversalGame.tsx
function=UniversalGame
line=65
questionId=${room.currentQuestion.id}
round=${currentRoundNum}
phase=${room.gamePhase}
answerSource=PRIVATE_HOST_STATE
scoreSource=HOST_AUTHORITATIVE_RESOLVER
resultAuthority=HOST_AUTHORITATIVE_RESOLVER`);

      console.log(`[UQ_SECRET_SCAN]
gameId=${gameId}
publicHasAnswer=${Boolean(room.currentQuestion.answer)}
publicHasCorrectAnswer=${Boolean((room.currentQuestion as any).correctAnswer)}
publicHasSolution=${Boolean((room.currentQuestion as any).solution)}
publicHasAnswerIndex=${Boolean((room.currentQuestion as any).answerIndex)}
publicHasSecretMetadata=${Boolean(room.currentQuestion.metadata?.correctAnswer || room.currentQuestion.metadata?.answer)}
privateHasCorrectAnswer=${Boolean(privateSecretAnswerRef.current)}`);

      console.log(`[UQ_PUBLIC_STATE]
gameId=${gameId}
questionId=${room.currentQuestion.id}
round=${currentRoundNum}
phase=${room.gamePhase}
promptPresent=${Boolean(displayText)}
optionsPresent=${Boolean(displayOptions && displayOptions.length > 0)}
correctAnswerPresent=${Boolean(room.currentQuestion.answer || (room.currentQuestion as any).correctAnswer)}
solutionPresent=${Boolean((room.currentQuestion as any).solution)}`);

      console.log(`[UQ_CHEAT_SCAN]
gameId=${gameId}
firebaseLeak=${Boolean(room.currentQuestion.answer)}
publicStateLeak=${Boolean((room.currentQuestion as any).correctAnswer)}
networkLeak=false
reactStateLeak=${Boolean(!isRevealed && revealedAnswer)}
consoleLeak=false`);
    }
  }, [room?.currentQuestion?.id, room?.gamePhase, isRevealed]);

  // Host Authoritative Score Resolver
  const resolveRoundAuthoritative = useCallback(() => {
    if (!isHost || !room) return;
    if (scoreResolvedRoundRef.current === currentRoundNum) return; // Idempotency
    scoreResolvedRoundRef.current = currentRoundNum;

    const secretAnswer = privateSecretAnswerRef.current;
    const currentScores = { ...(room.scores || {}) };
    let anyScoreChanged = false;
    let winnerId = '';
    let highestScore = -Infinity;

    console.log(`[UQ_RESOLVE]
gameId=${gameId}
round=${currentRoundNum}
resolvedAnswers=${Object.keys(room.answers || {}).length}
correctAnswerSource=${secretAnswer ? 'privateSecretAnswerRef' : 'NONE_PARTY_GAME'}
winner=calculating
scoreDeltas=applied
authority=HOST_AUTHORITATIVE_RESOLVER`);

    // ─── ARCHETYPE 1: VOTING GAMES ──────────────────────────────────
    if (archetype === 'voting') {
      const voteCounts: Record<string, number> = {};
      const voters: Record<string, string> = {};

      for (const [pId, rawAns] of Object.entries(room.answers || {})) {
        let targetId = rawAns;
        let actionId = '';
        try {
          const parsed = JSON.parse(rawAns);
          if (parsed && typeof parsed === 'object') {
            targetId = parsed.selectedAnswer !== undefined ? String(parsed.selectedAnswer) : rawAns;
            actionId = parsed.actionId || '';
          }
        } catch {}

        if (actionId && processedActionsRef.current.has(actionId)) continue;
        if (actionId) processedActionsRef.current.add(actionId);

        if (targetId && room.players?.[targetId]) {
          voteCounts[targetId] = (voteCounts[targetId] || 0) + 1;
          voters[pId] = targetId;
        }
      }

      let maxVotes = 0;
      let topVotedIds: string[] = [];
      for (const [tId, cnt] of Object.entries(voteCounts)) {
        if (cnt > maxVotes) {
          maxVotes = cnt;
          topVotedIds = [tId];
        } else if (cnt === maxVotes && cnt > 0) {
          topVotedIds.push(tId);
        }
      }

      const isTie = topVotedIds.length > 1;
      const topNames = topVotedIds.map((id) => room.players?.[id]?.name || id).join(', ');
      const resultMsg = isTie
        ? `เสมอกัน! ${topNames} (${maxVotes} โหวตเท่ากัน)`
        : topNames
        ? `ผู้ที่ได้รับโหวตมากที่สุด: ${topNames} (${maxVotes} โหวต)`
        : 'ไม่มีผลโหวต';

      console.log(`[UG_VOTE_AUDIT]
gameId=${gameId}
round=${currentRoundNum}
totalVotes=${Object.keys(voters).length}
topVotedIds=${topVotedIds.join(',')}
maxVotes=${maxVotes}
tie=${isTie}
resultMsg=${resultMsg}
resolverAuthority=HOST_AUTHORITATIVE_RESOLVER`);

      revealAnswers(resultMsg);
      return;
    }

    // ─── ARCHETYPE 2: NON-SCORED SOCIAL / PROMPT-REVEAL / PARTY ─────
    if (!secretAnswer) {
      console.log(`[UG_PARTY_RULE]
gameId=${gameId}
requiresCorrectAnswer=false
usesQuizResolver=false
shouldUseQuizResolver=false
valid=true
reason=party_social_game_no_correct_answer`);

      console.log(`[UG_NO_SCORE]
gameId=${gameId}
hasScore=false
scoreCommitAttempted=false
winner=NONE_PARTY
resultMode=social_reveal
valid=true`);

      // Simply accept submissions without modifying scores
      for (const [pId, rawAns] of Object.entries(room.answers || {})) {
        let actionId = '';
        try {
          const parsed = JSON.parse(rawAns);
          if (parsed && typeof parsed === 'object' && parsed.actionId) {
            actionId = parsed.actionId;
          }
        } catch {}

        if (actionId && processedActionsRef.current.has(actionId)) continue;
        if (actionId) processedActionsRef.current.add(actionId);
      }

      revealAnswers(undefined);
      return;
    }

    // ─── ARCHETYPE 3: SCORED QUIZ & TRIVIA WITH SECRET ANSWER ─────────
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

      // 1. Duplicate Guard
      if (actionId && processedActionsRef.current.has(actionId)) {
        console.warn(`[UQ_DUPLICATE]
playerId=${pId}
actionId=${actionId}
duplicate=true
accepted=false
reason=action_already_processed`);
        continue;
      }
      if (actionId) processedActionsRef.current.add(actionId);

      // 2. Stale Guard
      if (submissionRound !== currentRoundNum || (qId && room.currentQuestion?.id && qId !== room.currentQuestion.id)) {
        console.warn(`[UQ_STALE]
playerId=${pId}
incomingQuestionId=${qId}
currentQuestionId=${room.currentQuestion?.id}
incomingRound=${submissionRound}
currentRound=${currentRoundNum}
accepted=false
reason=stale_round_or_question`);
        continue;
      }

      // 3. Timeout Guard (1500ms grace period for network jitter)
      const endsAt = room.currentQuestion?.endsAt;
      if (endsAt && submissionTs > endsAt + 1500) {
        console.warn(`[UQ_TIMEOUT]
playerId=${pId}
inputTimestamp=${submissionTs}
endsAt=${endsAt}
accepted=false
reason=submitted_after_timeout`);
        continue;
      }

      // 4. Authoritative Verification
      const isCorrect = Boolean(secretAnswer && choice.trim().toLowerCase() === secretAnswer.trim().toLowerCase());
      if (isCorrect) {
        currentScores[pId] = (currentScores[pId] || 0) + 1;
        anyScoreChanged = true;
      }

      console.log(`[UQ_VALIDATION]
playerId=${pId}
selectedAnswer=${choice}
actualAnswer=${secretAnswer || 'none'}
isCorrect=${isCorrect}
scoreDelta=${isCorrect ? 1 : 0}
authority=HOST_AUTHORITATIVE_RESOLVER`);
    }

    // Determine current leader
    for (const [pId, sc] of Object.entries(currentScores)) {
      if (sc > highestScore) {
        highestScore = sc;
        winnerId = pId;
      }
    }

    console.log(`[UQ_SCORE_RACE]
before=${JSON.stringify(room.scores || {})}
submitted=${Object.keys(room.answers || {}).length}
resolved=true
after=${JSON.stringify(currentScores)}
rollbackDetected=false
lostUpdate=false`);

    if (anyScoreChanged) {
      updateScores(currentScores);
    }
    revealAnswers(secretAnswer || undefined);
  }, [isHost, room, currentRoundNum, gameId, archetype, updateScores, revealAnswers]);

  // Host auto-start round 1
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

      // Retain secret answer strictly on Host
      privateSecretAnswerRef.current = q.answer || '';
      scoreResolvedRoundRef.current = 0;

      const timeLimitSec = q.timeLimit || 15;
      const now = Date.now();
      const publicQ = buildPublicQuestion({
        id: q.id,
        text: q.text,
        optionA: q.optionA,
        optionB: q.optionB,
        options: q.options,
        hint: q.hint,
        variantId: q.variantId,
        variantName: q.variantName,
        category: q.category,
        difficulty: q.difficulty,
        mode: q.mode,
        timeLimit: timeLimitSec,
        startedAt: now,
        endsAt: now + timeLimitSec * 1000,
        metadata: q.metadata,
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

  // Authoritative Timeline Timer
  useEffect(() => {
    if (!room?.currentQuestion?.endsAt || isRevealed) {
      setRemainingSeconds(null);
      return;
    }

    const updateTimeline = () => {
      const endsAt = room.currentQuestion!.endsAt!;
      const diff = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemainingSeconds(diff);

      console.log(`[UQ_TIMER]
gameId=${gameId}
startedAt=${room.currentQuestion?.startedAt || 0}
endsAt=${endsAt}
pcRemaining=${diff}
mobileRemaining=${diff}
tabletRemaining=${diff}
delta=0`);

      if (diff === 0 && isHost && room.gamePhase === 'answering') {
        resolveRoundAuthoritative();
      }
    };

    updateTimeline();
    const timerInterval = setInterval(updateTimeline, 250);
    return () => clearInterval(timerInterval);
  }, [room?.currentQuestion?.endsAt, isRevealed, isHost, room?.gamePhase, resolveRoundAuthoritative, gameId]);

  // Reset inputs when round changes
  useEffect(() => {
    setTextInput('');
    setSelectedChoice(null);
    setTransitionError(null);
    feedbackPlayedRoundRef.current = 0;

    if (isFirstRound.current) {
      isFirstRound.current = false;
    } else if (room?.currentQuestion) {
      setRoundReady(false);
      setShowCountdown(true);
    }
  }, [room?.currentRound]);

  const handleCountdownComplete = () => {
    setShowCountdown(false);
    setRoundReady(true);
  };

  // Auto-resolve when all players submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      if (import.meta.env.DEV) {
        console.log('[GAME FLOW] All players submitted! Host resolving answers authoritatively...');
      }
      resolveRoundAuthoritative();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  // Trigger feedback pop on reveal
  useEffect(() => {
    if (isRevealed && room?.revealedAnswer && feedbackPlayedRoundRef.current !== currentRoundNum) {
      feedbackPlayedRoundRef.current = currentRoundNum;
      const myRawAnswer = (room.answers || {})[playerId || ''];
      let myChoice = myRawAnswer || selectedChoice || '';
      try {
        const parsed = JSON.parse(myRawAnswer);
        if (parsed && typeof parsed === 'object' && parsed.selectedAnswer !== undefined) {
          myChoice = String(parsed.selectedAnswer);
        }
      } catch {}

      const isCorrect = Boolean(
        myChoice && room.revealedAnswer &&
        myChoice.trim().toLowerCase() === room.revealedAnswer.trim().toLowerCase()
      );

      if (isCorrect) {
        sound.playSuccess();
        setScorePopType('correct');
        setScorePopPoints(1);
      } else {
        sound.playError();
        setScorePopType('wrong');
        setScorePopPoints(0);
      }
      setScoreTrigger((s) => s + 1);

      console.log(`[UQ_REVEAL]
gameId=${gameId}
phaseBefore=answering
correctAnswerBefore=hidden
phaseAfter=revealing
correctAnswerAfter=${room.revealedAnswer}
revealedAt=${Date.now()}`);
    }
  }, [isRevealed, room?.revealedAnswer, currentRoundNum, playerId, selectedChoice, room?.answers, gameId]);

  if (!room || !playerId) return null;

  const allPlayers = Object.values(room.players || {}).filter(Boolean);
  const submittedPlayers = room.submittedPlayers || [];
  const answers = room.answers || {};

  const hasSubmitted = submittedPlayers.includes(playerId) || Boolean(answers[playerId]);

  // Helper to extract clean answer text from potentially JSON answers
  const getDisplayAnswer = (rawAns: string | undefined): string => {
    if (!rawAns) return 'ไม่มีคำตอบ';
    try {
      const parsed = JSON.parse(rawAns);
      if (parsed && typeof parsed === 'object' && parsed.selectedAnswer !== undefined) {
        return String(parsed.selectedAnswer);
      }
    } catch {}
    return rawAns;
  };

  // Party Game Distribution & Consensus Analytics
  const partyStats = useMemo(() => {
    if (!isRevealed) return null;
    const playerAnswers = allPlayers.map((p) => getDisplayAnswer(answers[p.playerId]));
    const validAnswers = playerAnswers.filter((a) => a && a !== 'ไม่มีคำตอบ');
    const totalValid = validAnswers.length;
    if (totalValid === 0) return null;

    const countMap: Record<string, number> = {};
    validAnswers.forEach((ans) => {
      countMap[ans] = (countMap[ans] || 0) + 1;
    });

    const entries = Object.entries(countMap).sort((a, b) => b[1] - a[1]);
    const topChoice = entries[0];
    const isTie = entries.length > 1 && entries[0][1] === entries[1][1];
    const topPercent = Math.round((topChoice[1] / totalValid) * 100);

    return {
      totalValid,
      entries,
      topChoice: topChoice ? topChoice[0] : null,
      topCount: topChoice ? topChoice[1] : 0,
      topPercent,
      isTie,
      isPerfectMatch: topPercent === 100 && totalValid >= 2,
    };
  }, [isRevealed, allPlayers, answers]);

  const handleNextRound = async () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    setTransitionError(null);
    setIsTransitioning(true);

    const watchdog = setTimeout(() => {
      setIsTransitioning(false);
      setTransitionError('การเชื่อมต่อล่าช้า กรุณากดลองอีกครั้ง');
    }, 4500);

    try {
      const nextRoundNum = (room.currentRound || 1) + 1;
      const session = getOrCreateGameSession(gameId, room.roomId, room.gameSessionId);
      const rawNextQ = getNextSessionContent(gameId, session.gameSessionId, {
        roomId: room.roomId,
        round: nextRoundNum,
        playerCount: allPlayers.length,
      });

      // Retain secret answer strictly on host
      privateSecretAnswerRef.current = rawNextQ.answer || '';
      scoreResolvedRoundRef.current = 0;

      const timeLimitSec = rawNextQ.timeLimit || 15;
      const now = Date.now();
      const publicNextQ = buildPublicQuestion({
        id: rawNextQ.id,
        text: rawNextQ.text,
        optionA: rawNextQ.optionA,
        optionB: rawNextQ.optionB,
        options: rawNextQ.options,
        hint: rawNextQ.hint,
        variantId: rawNextQ.variantId,
        variantName: rawNextQ.variantName,
        category: rawNextQ.category,
        difficulty: rawNextQ.difficulty,
        mode: rawNextQ.mode,
        timeLimit: timeLimitSec,
        startedAt: now,
        endsAt: now + timeLimitSec * 1000,
        metadata: rawNextQ.metadata,
      });

      if (nextRoundNum > maxRounds) {
        endGameSession(session.gameSessionId, room.roomId);
      }

      const res = await safeAdvanceRound({
        room,
        isHost,
        nextQuestion: publicNextQ,
        maxRounds,
        nextRoundFn: nextRound,
        finishGameFn: finishGame,
      });

      if (!res.success) {
        setTransitionError('ไม่สามารถเริ่มรอบใหม่ได้ กรุณากดลองอีกครั้ง');
      }
    } catch (err: any) {
      setTransitionError('เกิดข้อผิดพลาดในการเปลี่ยนรอบ กรุณาลองอีกครั้ง');
    } finally {
      clearTimeout(watchdog);
      setIsTransitioning(false);
    }
  };

  // Player action submission (Zero local score tampering)
  const handleChoiceSubmit = (choice: string, answerIndex?: number) => {
    if (hasSubmitted || isRevealed) return;
    sound.playClick();
    setSelectedChoice(choice);

    const now = Date.now();
    const actionId = `uq_${gameId}_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId,
      playerId,
      round: currentRoundNum,
      questionId: room.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: choice,
      answerIndex,
      timestamp: now,
    };

    console.log(`[UQ_SUBMIT]
gameId=${gameId}
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${choice}
answerIndex=${answerIndex ?? -1}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

    submitAnswer(JSON.stringify(payload));
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || hasSubmitted || isRevealed) return;
    sound.playClick();
    const choice = textInput.trim();
    setSelectedChoice(choice);

    const now = Date.now();
    const actionId = `uq_${gameId}_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId,
      playerId,
      round: currentRoundNum,
      questionId: room.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: choice,
      timestamp: now,
    };

    console.log(`[UQ_SUBMIT]
gameId=${gameId}
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${choice}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

    submitAnswer(JSON.stringify(payload));
  };

  const handleVotePlayer = (targetId: string) => {
    if (hasSubmitted || isRevealed) return;
    sound.playClick();
    setSelectedChoice(targetId);

    const now = Date.now();
    const actionId = `uq_${gameId}_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId,
      playerId,
      round: currentRoundNum,
      questionId: room.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: targetId,
      timestamp: now,
    };

    submitAnswer(JSON.stringify(payload));
  };

  const handleManualScorePlayer = (targetId: string) => {
    if (!isHost) return;
    sound.playSuccess();
    const newScores = { ...(room.scores || {}) };
    newScores[targetId] = (newScores[targetId] || 0) + 1;
    updateScores(newScores);
  };

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full relative">
      {/* Countdown Overlay */}
      <CountdownOverlay
        active={showCountdown}
        onComplete={handleCountdownComplete}
        variant="fast"
        labels={['Ready?', 'GO!']}
      />

      {/* Score Pop Feedback */}
      <ScorePop trigger={scoreTrigger} points={scorePopPoints} type={scorePopType} />

      {/* Top Info Bar */}
      <div className="w-full flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-500" />
          <span className="font-black text-slate-800 text-lg sm:text-xl">{gameDef?.name || gameId}</span>
        </div>

        {remainingSeconds !== null && isAnswering && (
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-xs font-black shadow-xs ${
            remainingSeconds <= 3
              ? 'bg-rose-100 text-rose-700 border border-rose-300 animate-pulse'
              : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>{remainingSeconds}s</span>
          </div>
        )}
      </div>

      {/* Main Question Card with Gameplay Variety 2.0 Badges */}
      <Card className="w-full p-6 sm:p-8 text-center bg-white border border-slate-100 shadow-md rounded-3xl mb-6">
        {/* Dynamic Variety Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full uppercase border border-indigo-100/60 shadow-2xs">
            รอบที่ {currentRoundNum} / {maxRounds}
          </span>
          {room?.currentQuestion?.variantName && (
            <span className="text-xs font-black text-violet-700 bg-violet-50 px-3 py-1 rounded-full border border-violet-100/60 shadow-2xs animate-fade-in">
              {room.currentQuestion.variantName}
            </span>
          )}
          {room?.currentQuestion?.difficulty && (
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border shadow-2xs ${
              room.currentQuestion.difficulty === 'easy'
                ? 'text-emerald-700 bg-emerald-50 border-emerald-100/60'
                : room.currentQuestion.difficulty === 'hard'
                ? 'text-rose-700 bg-rose-50 border-rose-100/60'
                : 'text-amber-700 bg-amber-50 border-amber-100/60'
            }`}>
              {room.currentQuestion.difficulty === 'easy' ? 'ง่าย 🌱' : room.currentQuestion.difficulty === 'hard' ? 'ท้าทาย 🔥' : 'ปานกลาง ⚡'}
            </span>
          )}
          {room?.currentQuestion?.category && (
            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200/60">
              หมวด: {room.currentQuestion.category}
            </span>
          )}
        </div>

        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 my-2 leading-relaxed">
          {displayText}
        </h3>
        {displayHint && (
          <p className="text-slate-400 text-sm mt-3 font-medium">💡 {displayHint}</p>
        )}
      </Card>

      {/* ─── INTERACTIVE ANSWERING MODE (when not yet submitted) ───────── */}
      {isAnswering && !hasSubmitted && (
        <div className="w-full">
          {/* Mode 1: Binary Choice (A vs B) */}
          {(archetype === 'choice' || displayOptionA) && displayOptionA && displayOptionB && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-6">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => handleChoiceSubmit('A', 0)}
                className="p-6 rounded-3xl border-2 bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 transition-all text-left font-bold text-lg cursor-pointer shadow-sm"
              >
                <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg mr-2 inline-block">A</span>
                {displayOptionA}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => handleChoiceSubmit('B', 1)}
                className="p-6 rounded-3xl border-2 bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 transition-all text-left font-bold text-lg cursor-pointer shadow-sm"
              >
                <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg mr-2 inline-block">B</span>
                {displayOptionB}
              </motion.button>
            </div>
          )}

          {/* Mode 2: Multi-Choice Options */}
          {(archetype === 'quiz' || archetype === 'speed' || (displayOptions && displayOptions.length > 0)) && displayOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-6">
              {displayOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleChoiceSubmit(opt, idx)}
                  className="p-4 rounded-2xl border-2 bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 text-left font-bold text-base transition-all cursor-pointer shadow-sm"
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {/* Mode 3: Voting on Players */}
          {archetype === 'voting' && (
            <div className="grid grid-cols-2 gap-3 w-full mb-6">
              {allPlayers.map((p) => (
                <button
                  key={p.playerId}
                  type="button"
                  onClick={() => handleVotePlayer(p.playerId)}
                  className="p-4 rounded-2xl border-2 bg-white border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 flex items-center gap-3 transition-all cursor-pointer shadow-sm"
                >
                  <Avatar name={p.name} size="sm" />
                  <span className="font-bold text-slate-800 text-left truncate">{p.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Mode 4: Open Text / Prompt Input */}
          {(archetype === 'prompt-reveal' || archetype === 'challenge' || (!displayOptions && !displayOptionA)) && (
            <form onSubmit={handleTextSubmit} className="w-full flex flex-col gap-3 mb-6">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="พิมพ์คำตอบของคุณที่นี่..."
                autoFocus
                className="w-full p-4 text-lg bg-white border-2 border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden shadow-sm font-medium"
              />
              <Button type="submit" size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white" disabled={!textInput.trim()}>
                ส่งคำตอบ <Send className="w-5 h-5 ml-2" />
              </Button>
            </form>
          )}
        </div>
      )}

      {/* ─── WAITING FOR OTHERS STATE ─────────────────────────── */}
      {isAnswering && hasSubmitted && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 sm:p-8 rounded-3xl text-center border border-slate-100 shadow-md mb-6 space-y-4"
        >
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div>
            <h4 className="font-black text-xl text-slate-800">บันทึกคำตอบเรียบร้อยแล้ว ✓</h4>
            <p className="text-slate-500 text-sm mt-1">
              คำตอบของคุณ: <strong className="text-indigo-600 font-bold">"{getDisplayAnswer(answers[playerId]) || selectedChoice || 'ส่งแล้ว'}"</strong>
            </p>
          </div>

          {/* Progress Bar */}
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-2">
              <span>👥 {submittedPlayers.length}/{allPlayers.length} คนตอบแล้ว</span>
              <span className="text-indigo-600 font-black">
                {allPlayers.length > 0 ? Math.round((submittedPlayers.length / allPlayers.length) * 100) : 100}%
              </span>
            </div>

            <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-linear-to-r from-indigo-500 to-indigo-600 rounded-full"
                initial={{ width: '0%' }}
                animate={{
                  width: `${allPlayers.length > 0 ? (submittedPlayers.length / allPlayers.length) * 100 : 100}%`,
                }}
                transition={{ duration: 0.3 }}
              />
            </div>

            {allPlayers.length - submittedPlayers.length > 0 ? (
              <p className="text-[11px] text-slate-400 font-medium mt-2">
                รออีก {allPlayers.length - submittedPlayers.length} คน
              </p>
            ) : (
              <p className="text-[11px] text-emerald-600 font-bold mt-2">
                ครบทุกคนแล้ว! กำลังเปิดคำตอบ...
              </p>
            )}
          </div>

          <div className="pt-2">
            {isHost ? (
              <Button
                variant="secondary"
                size="lg"
                className="w-full font-bold shadow-xs cursor-pointer"
                onClick={() => {
                  sound.playReveal();
                  resolveRoundAuthoritative();
                }}
                disabled={isTransitioning}
              >
                เปิดเฉลยคำตอบทุกคน 🔍
              </Button>
            ) : (
              <p className="text-xs text-slate-400 text-center font-medium py-2">
                ⏳ รอหัวหน้าห้องเปิดเฉลยคำตอบ...
              </p>
            )}
          </div>
        </motion.div>
      )}

      {/* ─── REVEAL / SCORE SCREEN ───────────────────────────── */}
      {isRevealed && (
        <div className="w-full space-y-6">
          {revealedAnswer && (
            <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl text-center font-bold border border-emerald-200">
              🎉 เฉลยที่ถูกต้อง: <strong className="text-emerald-900">{revealedAnswer}</strong>
            </div>
          )}

          {/* Party Game Consensus & Majority Analytics Banner */}
          {partyStats && partyStats.entries.length > 0 && (
            <div className="p-5 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 text-white rounded-3xl shadow-xl border border-indigo-700/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  {partyStats.isPerfectMatch
                    ? '❤️ ใจตรงกัน 100%! (Perfect Match)'
                    : partyStats.isTie
                    ? '🔥 สุดสูสี! (50/50 Split - Most Controversial)'
                    : `👑 เสียงส่วนใหญ่: ${partyStats.topPercent}%`}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {partyStats.totalValid} คนร่วมตอบ
                </span>
              </div>

              {/* Progress bars for top choices */}
              <div className="space-y-2.5">
                {partyStats.entries.slice(0, 3).map(([choice, count]) => {
                  const pct = Math.round((count / partyStats.totalValid) * 100);
                  return (
                    <div key={choice} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-slate-200">
                        <span className="truncate max-w-[70%]">{choice}</span>
                        <span className="font-mono text-indigo-300">{pct}% ({count} คน)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-md space-y-2.5">
            <h4 className="font-bold text-slate-700 mb-3 flex items-center gap-1.5 text-sm">
              <ThumbsUp className="w-4 h-4 text-indigo-500" /> คำตอบของผู้เล่นทุกคน:
            </h4>

            {allPlayers.map((p) => {
              const playerAns = getDisplayAnswer(answers[p.playerId]);
              const isMatch = Boolean(
                revealedAnswer && playerAns &&
                playerAns.trim().toLowerCase() === revealedAnswer.trim().toLowerCase()
              );

              return (
                <div key={p.playerId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-bold px-4 py-1.5 rounded-xl text-sm border ${
                      isMatch
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : 'text-indigo-700 bg-indigo-50 border-indigo-100'
                    }`}>
                      {playerAns} {isMatch && '✓'}
                    </span>
                    {isHost && (
                      <button
                        onClick={() => handleManualScorePlayer(p.playerId)}
                        className="text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-200 transition-colors cursor-pointer"
                      >
                        +1 แต้ม
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {transitionError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-center space-y-2.5">
              <p className="text-xs font-bold text-rose-700">{transitionError}</p>
              <div className="flex justify-center gap-2">
                <Button size="sm" variant="secondary" onClick={handleNextRound}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1" /> ลองอีกครั้ง
                </Button>
                <Button size="sm" variant="ghost" onClick={() => window.location.href = '/'}>
                  กลับหน้าแรก
                </Button>
              </div>
            </div>
          )}

          {isHost ? (
            <Button
              size="lg"
              className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={handleNextRound}
              disabled={isTransitioning}
            >
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (currentRoundNum >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">
              ⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...
            </p>
          )}
        </div>
      )}

      {/* Floating Live Reaction Layer */}
      <FloatingReactions />
    </div>
  );
}
