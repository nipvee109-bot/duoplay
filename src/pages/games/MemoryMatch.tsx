import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Brain, Trophy, Sparkles, CheckCircle2 } from 'lucide-react';
import {
  getSafeMaxRounds,
  isAllPlayersSubmitted,
  normalizeQuestion,
  buildPublicQuestion,
  UniversalQuizActionPayload,
} from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

const EMOJIS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮'];

function generateMemorySequence(length: number = 4) {
  const sequence: string[] = [];
  const shuffled = [...EMOJIS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < length; i++) {
    sequence.push(shuffled[i % shuffled.length]);
  }
  return sequence;
}

export function MemoryMatch() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [phase, setPhase] = useState<'memorize' | 'recall'>('memorize');
  const [countdown, setCountdown] = useState(4);
  const [userSequence, setUserSequence] = useState<string[]>([]);
  const maxRounds = getSafeMaxRounds(room, 5);

  // Private Authoritative State on Host
  const privateSecretAnswerRef = useRef<string>('');
  const processedActionsRef = useRef<Set<string>>(new Set());
  const scoreResolvedRoundRef = useRef<number>(0);
  const hostInitRef = useRef(false);

  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hasSubmitted = playerId ? Boolean(answers[playerId]) : false;

  const targetSequence = room?.currentQuestion?.options || ['🐶', '🐱', '🐭', '🐰'];
  const revealedAnswer = isRevealing ? (room?.revealedAnswer || privateSecretAnswerRef.current || targetSequence.join(' ')) : '';

  // Host Authoritative Resolver
  const resolveRoundAuthoritative = useCallback(() => {
    if (!isHost || !room) return;
    if (scoreResolvedRoundRef.current === currentRoundNum) return;
    scoreResolvedRoundRef.current = currentRoundNum;

    const secretAns = privateSecretAnswerRef.current || targetSequence.join(' ');
    const currentScores = { ...(room.scores || {}) };
    let anyScoreChanged = false;

    console.log(`[UQ_RESOLVE]
gameId=memory-match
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

      try {
        const parsed = JSON.parse(rawAns);
        if (parsed && typeof parsed === 'object') {
          choice = parsed.selectedAnswer !== undefined ? String(parsed.selectedAnswer) : rawAns;
          actionId = parsed.actionId || '';
          qId = parsed.questionId || '';
          submissionRound = parsed.round || currentRoundNum;
        }
      } catch {}

      if (actionId && processedActionsRef.current.has(actionId)) continue;
      if (actionId) processedActionsRef.current.add(actionId);

      if (submissionRound !== currentRoundNum || (qId && room.currentQuestion?.id && qId !== room.currentQuestion.id)) {
        continue;
      }

      if (choice.trim() === secretAns.trim()) {
        currentScores[pId] = (currentScores[pId] || 0) + 100;
        anyScoreChanged = true;

        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${choice} actualAnswer=${secretAns} isCorrect=true scoreDelta=100 authority=HOST_AUTHORITATIVE_RESOLVER`);
      } else {
        console.log(`[UQ_VALIDATION] playerId=${pId} selectedAnswer=${choice} actualAnswer=${secretAns} isCorrect=false scoreDelta=0 authority=HOST_AUTHORITATIVE_RESOLVER`);
      }
    }

    if (anyScoreChanged) {
      updateScores(currentScores);
    }
    revealAnswers(secretAns);
  }, [isHost, room, currentRoundNum, targetSequence, updateScores, revealAnswers]);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const seq = generateMemorySequence(3 + Math.min(nextRoundNum, 3));
      privateSecretAnswerRef.current = seq.join(' ');
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      return buildPublicQuestion({
        id: `mm-${nextRoundNum}`,
        text: `รอบที่ ${nextRoundNum}: จำลำดับอิโมจิให้แม่น!`,
        options: seq,
        timeLimit: 12,
        startedAt: now,
        endsAt: now + 12000,
      });
    },
  });

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const seq = generateMemorySequence(4);
      privateSecretAnswerRef.current = seq.join(' ');
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      const publicQ = buildPublicQuestion({
        id: `mm-${(room.currentRound || 0) + 1}`,
        text: 'รอบที่ 1: จำลำดับอิโมจิให้แม่น!',
        options: seq,
        timeLimit: 12,
        startedAt: now,
        endsAt: now + 12000,
      });

      console.log(`[UQ_PRIVATE_ANSWER]
gameId=memory-match
questionId=${publicQ.id}
correctAnswer=${privateSecretAnswerRef.current}
owner=HOST
path=rooms/${room.roomId}/private/host
accessibleBeforeReveal=false`);

      nextRound(publicQ);
    }
  }, [room?.gamePhase, isHost]);

  // Memorize countdown
  useEffect(() => {
    if (isAnswering) {
      setPhase('memorize');
      setCountdown(4);
      setUserSequence([]);

      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setPhase('recall');
            sound.playBeep(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [room?.currentRound, isAnswering]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      resolveRoundAuthoritative();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  const handlePickEmoji = (emoji: string) => {
    if (phase !== 'recall' || hasSubmitted || isRevealing) return;
    sound.playClick();

    const next = [...userSequence, emoji];
    setUserSequence(next);

    if (next.length >= targetSequence.length) {
      sound.playSuccess();
      const now = Date.now();
      const actionId = `uq_memory-match_${currentRoundNum}_${playerId}_${now}`;
      const payload: UniversalQuizActionPayload = {
        actionId,
        gameId: 'memory-match',
        playerId: playerId || '',
        round: currentRoundNum,
        questionId: room?.currentQuestion?.id || `q-${currentRoundNum}`,
        selectedAnswer: next.join(' '),
        timestamp: now,
      };

      console.log(`[UQ_SUBMIT]
gameId=memory-match
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${next.join(' ')}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

      submitAnswer(JSON.stringify(payload));
    }
  };

  const handleResetSequence = () => {
    if (hasSubmitted || isRevealing) return;
    setUserSequence([]);
  };

  const getCleanAnswer = (rawAns: string | undefined) => {
    if (!rawAns) return '-';
    try {
      const parsed = JSON.parse(rawAns);
      if (parsed && typeof parsed === 'object' && parsed.selectedAnswer !== undefined) {
        return String(parsed.selectedAnswer);
      }
    } catch {}
    return rawAns;
  };

  if (!room || !playerId) return null;

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-md mx-auto w-full select-none">
      {/* Header */}
      <div className="w-full flex justify-between items-center bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xs mb-4">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-pink-100 text-pink-600 flex items-center justify-center font-black">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">จำให้แม่น (Memory Match)</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {currentRoundNum}/{maxRounds}</p>
          </div>
        </div>

        <div className="bg-pink-50 text-pink-700 px-3 py-1.5 rounded-xl border border-pink-200 font-bold text-xs">
          {phase === 'memorize' ? `👀 จดจำ (${countdown}s)` : hasSubmitted ? '✓ ตอบแล้ว' : '🤔 กดเรียงลำดับ'}
        </div>
      </div>

      {/* Memory Arena */}
      {isAnswering && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
        >
          {phase === 'memorize' ? (
            <div className="space-y-6 w-full">
              <div>
                <span className="text-xs font-black bg-amber-100 text-amber-700 px-3 py-1 rounded-full uppercase tracking-wider">
                  Memorize Phase
                </span>
                <h2 className="text-2xl font-black text-slate-800 mt-2">จำลำดับอิโมจิต่อไปนี้! ({countdown}s)</h2>
              </div>

              <div className="flex gap-3 justify-center items-center py-4">
                {targetSequence.map((emoji, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="w-16 h-16 bg-pink-50 border-2 border-pink-200 rounded-2xl flex items-center justify-center text-4xl shadow-md"
                  >
                    {emoji}
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 w-full">
              <div>
                <span className="text-xs font-black bg-pink-100 text-pink-700 px-3 py-1 rounded-full uppercase tracking-wider">
                  Recall Phase
                </span>
                <h2 className="text-2xl font-black text-slate-800 mt-2">กดเรียงลำดับตามที่จำได้!</h2>
              </div>

              {/* Player selected slots */}
              <div className="flex gap-2.5 justify-center items-center min-h-[64px] bg-slate-50 p-2 rounded-2xl border border-slate-200">
                {targetSequence.map((_, idx) => (
                  <div
                    key={idx}
                    className="w-12 h-12 bg-white border-2 border-slate-200 rounded-xl flex items-center justify-center text-2xl shadow-inner font-bold text-slate-400"
                  >
                    {userSequence[idx] || (idx + 1)}
                  </div>
                ))}
              </div>

              {!hasSubmitted ? (
                <>
                  <div className="grid grid-cols-4 gap-2 w-full">
                    {Array.from(new Set([...targetSequence, ...EMOJIS.slice(0, 6)])).map((emoji, idx) => (
                      <motion.button
                        key={idx}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handlePickEmoji(emoji)}
                        className="p-3 bg-white hover:bg-pink-50 border-2 border-slate-200 hover:border-pink-400 rounded-xl text-3xl flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        {emoji}
                      </motion.button>
                    ))}
                  </div>

                  {userSequence.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetSequence}
                      className="text-xs text-rose-500 hover:underline font-bold cursor-pointer"
                    >
                      ↺ ล้างคำตอบแล้วกดใหม่
                    </button>
                  )}
                </>
              ) : (
                <div className="text-xs bg-slate-100 text-slate-600 px-4 py-3 rounded-2xl border border-slate-200 w-full">
                  คำตอบของคุณ: <strong className="text-pink-600 font-bold">{getCleanAnswer(answers[playerId])}</strong> (รอเพื่อนๆ...)
                </div>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Reveal Screen */}
      {isRevealing && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <h3 className="text-xl font-black text-slate-800">เฉลยลำดับที่ถูกต้อง 🧠</h3>
            <div className="flex gap-2 justify-center items-center mt-3">
              {revealedAnswer.split(' ').map((e, idx) => (
                <span key={idx} className="text-3xl bg-pink-50 p-2 rounded-xl border border-pink-200 shadow-xs">
                  {e}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {allPlayers.map((p) => {
              const cleanAns = getCleanAnswer(answers[p.playerId]);
              const isCorrect = Boolean(revealedAnswer && cleanAns === revealedAnswer);
              return (
                <div
                  key={p.playerId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl border ${
                    isCorrect ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-50 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800 text-sm truncate max-w-[120px]">{p.name}</span>
                  </div>
                  <span className={`font-black text-sm ${isCorrect ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {cleanAns} {isCorrect && '✓ ถูกเป๊ะ'}
                  </span>
                </div>
              );
            })}
          </div>

          {isHost && (
            <Button
              size="lg"
              className="w-full font-black py-6 text-base bg-pink-600 hover:bg-pink-700 text-white rounded-2xl shadow-lg cursor-pointer"
              onClick={safeNext}
              disabled={isTransitioning}
            >
              {currentRoundNum >= maxRounds ? 'ดูผลลัพธ์ 🏆' : 'รอบถัดไป ➔'}
            </Button>
          )}
        </motion.div>
      )}
    </div>
  );
}
