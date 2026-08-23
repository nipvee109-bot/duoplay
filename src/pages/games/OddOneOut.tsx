import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScorePop } from '../../components/game/ScorePop';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Crosshair, Clock, CheckCircle2, XCircle, Trophy, Sparkles } from 'lucide-react';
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

  // Private Authoritative State on Host
  const privateOddIndexRef = useRef<number>(4);
  const privateOddItemRef = useRef<string>('');
  const privateExplanationRef = useRef<string>('');
  const processedActionsRef = useRef<Set<string>>(new Set());
  const scoreResolvedRoundRef = useRef<number>(0);
  const hostInitRef = useRef(false);
  const feedbackPlayedRoundRef = useRef<number>(0);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);

  const metadata = room?.currentQuestion?.metadata || {};
  const items: string[] = metadata.items || room?.currentQuestion?.options || ['🐶', '🐱', '🐭', '🐹', '🚗', '🐰', '🦊', '🐻', '🐼'];
  const category = metadata.category || room?.currentQuestion?.category || 'สังเกตความแตกต่าง';

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const isSubmitted = (room?.submittedPlayers || []).includes(playerId || '') || Boolean(room?.answers?.[playerId || '']);

  // Target index only visible on reveal
  const revealedAnswer = isRevealed
    ? (room?.revealedAnswer || (isHost ? privateOddItemRef.current : ''))
    : '';
  const revealedOddIndex = isRevealed
    ? (isHost ? privateOddIndexRef.current : items.indexOf(room?.revealedAnswer || ''))
    : -1;
  const oddItem = isRevealed
    ? (room?.revealedAnswer || privateOddItemRef.current || items[0])
    : '';
  const explanation = isRevealed
    ? (privateExplanationRef.current || `${oddItem} คือชิ้นที่ไม่เข้าพวก`)
    : '';

  // Host Authoritative Resolver
  const resolveRoundAuthoritative = useCallback(() => {
    if (!isHost || !room) return;
    if (scoreResolvedRoundRef.current === currentRoundNum) return;
    scoreResolvedRoundRef.current = currentRoundNum;

    const targetIdx = privateOddIndexRef.current;
    const targetItem = privateOddItemRef.current || items[targetIdx] || '';
    const currentScores = { ...(room.scores || {}) };
    let anyScoreChanged = false;

    console.log(`[UQ_RESOLVE]
gameId=odd-one-out
round=${currentRoundNum}
resolvedAnswers=${Object.keys(room.answers || {}).length}
correctAnswerSource=privateOddIndexRef
winner=calculating
scoreDeltas=applied
authority=HOST_AUTHORITATIVE_RESOLVER`);

    for (const [pId, rawAns] of Object.entries(room.answers || {})) {
      let chosenIdx = -1;
      let actionId = '';
      let qId = '';
      let submissionRound = currentRoundNum;
      let submissionTs = Date.now();

      try {
        const parsed = JSON.parse(rawAns);
        if (parsed && typeof parsed === 'object') {
          chosenIdx = parsed.answerIndex !== undefined ? Number(parsed.answerIndex) : Number(parsed.selectedAnswer);
          actionId = parsed.actionId || '';
          qId = parsed.questionId || '';
          submissionRound = parsed.round || currentRoundNum;
          submissionTs = parsed.timestamp || Date.now();
        } else {
          chosenIdx = Number(rawAns);
        }
      } catch {
        chosenIdx = Number(rawAns);
      }

      if (actionId && processedActionsRef.current.has(actionId)) continue;
      if (actionId) processedActionsRef.current.add(actionId);

      if (submissionRound !== currentRoundNum || (qId && room.currentQuestion?.id && qId !== room.currentQuestion.id)) {
        continue;
      }

      if (chosenIdx === targetIdx) {
        const startedAt = room.currentQuestion?.startedAt || submissionTs;
        const responseTimeMs = Math.max(0, submissionTs - startedAt);
        const score = 500 + Math.max(0, Math.round(((10000 - responseTimeMs) / 10000) * 500));
        currentScores[pId] = (currentScores[pId] || 0) + score;
        anyScoreChanged = true;

        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${chosenIdx} actualAnswer=${targetIdx} isCorrect=true scoreDelta=${score} authority=HOST_AUTHORITATIVE_RESOLVER`);
      } else {
        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${chosenIdx} actualAnswer=${targetIdx} isCorrect=false scoreDelta=0 authority=HOST_AUTHORITATIVE_RESOLVER`);
      }
    }

    if (anyScoreChanged) {
      updateScores(currentScores);
    }
    revealAnswers(targetItem);
  }, [isHost, room, currentRoundNum, items, updateScores, revealAnswers]);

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

      const rawMeta = q.metadata || {};
      const qItems = rawMeta.items || q.options || ['🐶', '🐱', '🐭', '🐹', '🚗', '🐰', '🦊', '🐻', '🐼'];
      const qOddIdx = rawMeta.oddIndex ?? (qItems.indexOf(q.answer || '') !== -1 ? qItems.indexOf(q.answer || '') : 4);

      privateOddIndexRef.current = qOddIdx;
      privateOddItemRef.current = qItems[qOddIdx] || q.answer || '';
      privateExplanationRef.current = rawMeta.explanation || `${privateOddItemRef.current} คือชิ้นที่ไม่เข้าพวก`;
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      return buildPublicQuestion({
        ...q,
        timeLimit: 10,
        startedAt: now,
        endsAt: now + 10000,
        metadata: {
          items: qItems,
          category: rawMeta.category || q.category || 'สังเกตความแตกต่าง',
        },
      });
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

      const rawMeta = q.metadata || {};
      const qItems = rawMeta.items || q.options || ['🐶', '🐱', '🐭', '🐹', '🚗', '🐰', '🦊', '🐻', '🐼'];
      const qOddIdx = rawMeta.oddIndex ?? (qItems.indexOf(q.answer || '') !== -1 ? qItems.indexOf(q.answer || '') : 4);

      privateOddIndexRef.current = qOddIdx;
      privateOddItemRef.current = qItems[qOddIdx] || q.answer || '';
      privateExplanationRef.current = rawMeta.explanation || `${privateOddItemRef.current} คือชิ้นที่ไม่เข้าพวก`;
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      const publicQ = buildPublicQuestion({
        ...q,
        timeLimit: 10,
        startedAt: now,
        endsAt: now + 10000,
        metadata: {
          items: qItems,
          category: rawMeta.category || q.category || 'สังเกตความแตกต่าง',
        },
      });

      console.log(`[UQ_PRIVATE_ANSWER]
gameId=odd-one-out
questionId=${publicQ.id}
correctAnswer=${privateOddItemRef.current}
owner=HOST
path=rooms/${room.roomId}/private/host
accessibleBeforeReveal=false`);

      nextRound(publicQ);
    }
  }, [room?.gamePhase, isHost]);

  // Reset round state
  useEffect(() => {
    setSelectedCellIndex(null);
    setTimer(10);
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

  // Auto-resolve when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      resolveRoundAuthoritative();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  // Feedback on Reveal
  useEffect(() => {
    if (isRevealed && room?.revealedAnswer && feedbackPlayedRoundRef.current !== currentRoundNum) {
      feedbackPlayedRoundRef.current = currentRoundNum;
      const rawAns = room.answers?.[playerId || ''];
      let myIdx = selectedCellIndex;
      try {
        const parsed = JSON.parse(rawAns);
        if (parsed && typeof parsed === 'object' && parsed.answerIndex !== undefined) {
          myIdx = Number(parsed.answerIndex);
        }
      } catch {}

      const isCorrect = Boolean(myIdx !== null && myIdx >= 0 && items[myIdx] === room.revealedAnswer);
      if (isCorrect) {
        sound.playCorrect();
        hapticService.success();
        setScorePopType('correct');
        setScorePopPoints(500);
      } else {
        sound.playWrong();
        hapticService.error();
        setScorePopType('wrong');
        setScorePopPoints(0);
      }
      setScoreTrigger((prev) => prev + 1);
    }
  }, [isRevealed, room?.revealedAnswer, currentRoundNum, playerId, selectedCellIndex, room?.answers, items]);

  const handleSelectCell = (index: number) => {
    if (isSubmitted || isRevealed || timer === 0) return;
    setSelectedCellIndex(index);
    sound.playClick();

    const now = Date.now();
    const actionId = `uq_odd-one-out_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId: 'odd-one-out',
      playerId: playerId || '',
      round: currentRoundNum,
      questionId: room?.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: String(index),
      answerIndex: index,
      timestamp: now,
    };

    console.log(`[UQ_SUBMIT]
gameId=odd-one-out
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${index}
answerIndex=${index}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

    submitAnswer(JSON.stringify(payload));
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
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

      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto space-y-4">
        <div className="text-center">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight">
            แตะตัวเลือกที่ <span className="text-rose-600 underline">"ไม่เข้าพวก"</span>!
          </h2>
          <p className="text-xs font-bold text-slate-400 mt-1">({category})</p>
        </div>

        <div className="w-full max-w-sm aspect-square grid grid-cols-3 gap-3 p-3 bg-slate-100 rounded-3xl border-2 border-slate-200 shadow-inner">
          {items.slice(0, 9).map((item, idx) => {
            const isSelected = selectedCellIndex === idx;
            const isTarget = isRevealed && (idx === revealedOddIndex || item === revealedAnswer);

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

        {selectedCellIndex !== null && !isRevealed && (
          <p className="text-center text-xs font-bold text-indigo-600 animate-pulse">
            เลือกแล้ว! กำลังรอเพื่อนๆ ในห้อง...
          </p>
        )}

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
