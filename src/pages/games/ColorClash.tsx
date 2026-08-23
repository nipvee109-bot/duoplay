import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Palette, Trophy, Clock } from 'lucide-react';
import {
  getSafeMaxRounds,
  isAllPlayersSubmitted,
  normalizeQuestion,
  buildPublicQuestion,
  UniversalQuizActionPayload,
} from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

const COLOR_NAMES = ['แดง', 'น้ำเงิน', 'เขียว', 'เหลือง', 'ม่วง', 'ส้ม'];
const COLOR_CODES: Record<string, string> = {
  แดง: '#ef4444',
  น้ำเงิน: '#3b82f6',
  เขียว: '#10b981',
  เหลือง: '#eab308',
  ม่วง: '#a855f7',
  ส้ม: '#f97316',
};

function generateStroopChallenge() {
  const word = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
  let inkColor = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
  while (inkColor === word) {
    inkColor = COLOR_NAMES[Math.floor(Math.random() * COLOR_NAMES.length)];
  }

  const distractors = COLOR_NAMES.filter((c) => c !== inkColor).sort(() => Math.random() - 0.5).slice(0, 3);
  const options = [inkColor, ...distractors].sort(() => Math.random() - 0.5);

  return {
    word,
    inkColor,
    inkHex: COLOR_CODES[inkColor],
    options,
  };
}

export function ColorClash() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [selected, setSelected] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(6);
  const maxRounds = getSafeMaxRounds(room, 5);

  // Private Authoritative State on Host
  const privateSecretAnswerRef = useRef<string>('น้ำเงิน');
  const processedActionsRef = useRef<Set<string>>(new Set());
  const scoreResolvedRoundRef = useRef<number>(0);
  const hostInitRef = useRef(false);

  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);
  const hasSubmitted = playerId ? Boolean(answers[playerId]) : false;

  const displayWord = room?.currentQuestion?.text || 'แดง';
  const displayColor = room?.currentQuestion?.hint || '#3b82f6';
  const displayOptions = room?.currentQuestion?.options || ['แดง', 'น้ำเงิน', 'เขียว', 'เหลือง'];
  const revealedAnswer = isRevealing ? (room?.revealedAnswer || privateSecretAnswerRef.current || '') : '';

  // Host Authoritative Resolver
  const resolveRoundAuthoritative = useCallback(() => {
    if (!isHost || !room) return;
    if (scoreResolvedRoundRef.current === currentRoundNum) return;
    scoreResolvedRoundRef.current = currentRoundNum;

    const secretAns = privateSecretAnswerRef.current;
    const currentScores = { ...(room.scores || {}) };
    let anyScoreChanged = false;

    console.log(`[UQ_RESOLVE]
gameId=color-clash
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

      if (secretAns && choice.trim() === secretAns.trim()) {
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
  }, [isHost, room, currentRoundNum, updateScores, revealAnswers]);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const challenge = generateStroopChallenge();
      privateSecretAnswerRef.current = challenge.inkColor;
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      return buildPublicQuestion({
        id: `cc-${nextRoundNum}`,
        text: challenge.word,
        hint: challenge.inkHex,
        options: challenge.options,
        timeLimit: 6,
        startedAt: now,
        endsAt: now + 6000,
      });
    },
  });

  // Host initializes round 1
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const challenge = generateStroopChallenge();
      privateSecretAnswerRef.current = challenge.inkColor;
      scoreResolvedRoundRef.current = 0;

      const now = Date.now();
      const publicQ = buildPublicQuestion({
        id: `cc-${(room.currentRound || 0) + 1}`,
        text: challenge.word,
        hint: challenge.inkHex,
        options: challenge.options,
        timeLimit: 6,
        startedAt: now,
        endsAt: now + 6000,
      });

      console.log(`[UQ_PRIVATE_ANSWER]
gameId=color-clash
questionId=${publicQ.id}
correctAnswer=${privateSecretAnswerRef.current}
owner=HOST
path=rooms/${room.roomId}/private/host
accessibleBeforeReveal=false`);

      nextRound(publicQ);
    }
  }, [room?.gamePhase, isHost]);

  // Reset inputs per round
  useEffect(() => {
    setSelected(null);
    setTimeLeft(6);
  }, [room?.currentRound]);

  // Authoritative Timeline Timer
  useEffect(() => {
    if (!room?.currentQuestion?.endsAt || isRevealing) return;

    const updateTimer = () => {
      const endsAt = room.currentQuestion!.endsAt!;
      const diff = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setTimeLeft(diff);

      if (diff <= 0 && isHost && room.gamePhase === 'answering') {
        resolveRoundAuthoritative();
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 250);
    return () => clearInterval(interval);
  }, [room?.currentQuestion?.endsAt, isRevealing, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  // Auto-reveal when all submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      resolveRoundAuthoritative();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase, resolveRoundAuthoritative]);

  const handleSelect = (opt: string) => {
    if (!room || !playerId || hasSubmitted || isRevealing) return;
    sound.playClick();
    setSelected(opt);

    const now = Date.now();
    const actionId = `uq_color-clash_${currentRoundNum}_${playerId}_${now}`;
    const payload: UniversalQuizActionPayload = {
      actionId,
      gameId: 'color-clash',
      playerId: playerId || '',
      round: currentRoundNum,
      questionId: room?.currentQuestion?.id || `q-${currentRoundNum}`,
      selectedAnswer: opt,
      timestamp: now,
    };

    console.log(`[UQ_SUBMIT]
gameId=color-clash
playerId=${playerId}
questionId=${payload.questionId}
selectedAnswer=${opt}
actionId=${actionId}
containsCorrectAnswer=false
accepted=true`);

    submitAnswer(JSON.stringify(payload));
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
            <Palette className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">จิตวิทยาสีลวงตา</h3>
            <p className="text-xs text-slate-500 font-medium">รอบที่ {currentRoundNum}/{maxRounds}</p>
          </div>
        </div>

        <div className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border font-bold text-xs ${
          timeLeft <= 2 ? 'bg-rose-100 text-rose-700 border-rose-300 animate-pulse' : 'bg-slate-100 text-slate-700 border-slate-200'
        }`}>
          <Clock className="w-3.5 h-3.5" />
          <span>{timeLeft}s</span>
        </div>
      </div>

      {/* Stroop Arena */}
      {isAnswering && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full bg-white p-6 rounded-3xl border border-slate-200 shadow-xl text-center space-y-6 flex-1 flex flex-col justify-center items-center"
        >
          <div>
            <span className="text-xs font-black bg-pink-100 text-pink-700 px-3 py-1 rounded-full uppercase tracking-wider">
              Stroop Effect Challenge
            </span>
            <p className="text-xs text-slate-500 mt-2 font-medium">ตอบชื่อ <strong>"สีของหมึก"</strong> ห้ามอ่านคำ!</p>
            <div
              style={{ color: displayColor }}
              className="text-5xl sm:text-6xl font-black mt-3 py-5 tracking-wide select-none drop-shadow-sm"
            >
              {displayWord}
            </div>
          </div>

          {!hasSubmitted ? (
            <div className="grid grid-cols-2 gap-3 w-full">
              {displayOptions.map((opt, idx) => (
                <motion.button
                  key={idx}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleSelect(opt)}
                  className="py-5 font-black text-xl bg-white hover:bg-pink-50 border-2 border-slate-200 hover:border-pink-500 text-slate-800 rounded-2xl shadow-sm cursor-pointer transition-all"
                >
                  สี{opt}
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="text-xs bg-slate-100 text-slate-600 px-4 py-3 rounded-2xl border border-slate-200 w-full">
              คำตอบของคุณ: <strong className="text-pink-600 font-bold">สี{getCleanAnswer(answers[playerId]) || selected}</strong> (รอเพื่อนๆ...)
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
            <h3 className="text-xl font-black text-slate-800">เฉลยสีของหมึก! 🎨</h3>
            <p className="text-2xl font-black text-emerald-600 mt-1">
              สี{revealedAnswer}
            </p>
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
                    {cleanAns} {isCorrect && '✓ ถูกต้อง'}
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
