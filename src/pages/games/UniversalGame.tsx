import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Card } from '../../components/ui/Card';
import { CountdownOverlay } from '../../components/game/CountdownOverlay';
import { ScorePop, ScorePopType } from '../../components/game/ScorePop';
import { getQuestionsForGame, UniversalQuestion } from '../../games/content/gameData';
import { getGameDefinition } from '../../games/gameDefinitions';
import { sound } from '../../utils/sound';
import { Sparkles, CheckCircle2, Trophy, Clock, Send, Play, RefreshCw, ThumbsUp } from 'lucide-react';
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
  const hostInitRef = React.useRef(false);
  const isFirstRound = React.useRef(true);

  const maxRounds = getSafeMaxRounds(room, 10);
  const currentRoundNum = Math.max(1, room?.currentRound || 1);
  const currentQIndex = getSafeQuestionIndex(currentRoundNum, questions.length);
  const currentQ = questions[currentQIndex] || {
    id: `def-${gameId}`,
    text: 'เริ่มเกมสนุกๆ กันเลย!',
    hint: 'ตอบตามความรู้สึกของคุณ'
  };

  // Synchronized question data across all clients
  const displayText = room?.currentQuestion?.text || currentQ.text;
  const displayHint = room?.currentQuestion?.hint || currentQ.hint;
  const displayOptionA = room?.currentQuestion?.optionA || currentQ.optionA;
  const displayOptionB = room?.currentQuestion?.optionB || currentQ.optionB;
  const displayOptions = (room?.currentQuestion?.options && room.currentQuestion.options.length > 0)
    ? room.currentQuestion.options
    : currentQ.options;
  const correctAnswer = room?.currentQuestion?.answer || currentQ.answer;

  // Auto-start round 1 on host if room has no question or is starting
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
      const safeQ = buildSafeQuestion({
        id: q.id,
        text: q.text,
        optionA: q.optionA,
        optionB: q.optionB,
        options: q.options,
        hint: q.hint,
        answer: q.answer,
        variantId: q.variantId,
        variantName: q.variantName,
        category: q.category,
        difficulty: q.difficulty,
        mode: q.mode,
        timeLimit: q.timeLimit,
        metadata: q.metadata,
      });
      if (import.meta.env.DEV) {
        console.log('[GAME FLOW] Host initializing Round 1 question for session:', session.gameSessionId, safeQ);
      }
      nextRound(safeQ);
    }
  }, [room?.gamePhase, isHost]);

  // Reset inputs when round changes — show countdown for rounds 2+
  useEffect(() => {
    setTextInput('');
    setSelectedChoice(null);
    setTransitionError(null);
    if (isFirstRound.current) {
      isFirstRound.current = false;
    } else if (room?.currentQuestion) {
      // Show brief countdown for subsequent rounds
      setRoundReady(false);
      setShowCountdown(true);
    }
    if (import.meta.env.DEV && room) {
      console.log('[GAME FLOW] Round changed or initialized:', {
        gameId,
        round: room.currentRound,
        phase: room.gamePhase,
        question: displayText,
      });
    }
  }, [room?.currentRound]);

  const handleCountdownComplete = () => {
    setShowCountdown(false);
    setRoundReady(true);
  };

  // Auto-reveal when all players submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      if (import.meta.env.DEV) {
        console.log('[GAME FLOW] All players submitted! Auto-revealing answers...');
      }
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const isAnswering = !isRevealed;

  const allPlayers = Object.values(room.players || {}).filter(Boolean);
  const submittedPlayers = room.submittedPlayers || [];
  const answers = room.answers || {};

  const hasSubmitted = submittedPlayers.includes(playerId);
  const archetype = gameDef?.archetype || 'prompt-reveal';

  const handleNextRound = async () => {
    if (!isHost || isTransitioning) return; // Host-only authority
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

      const safeQ = buildSafeQuestion({
        id: rawNextQ.id,
        text: rawNextQ.text,
        optionA: rawNextQ.optionA,
        optionB: rawNextQ.optionB,
        options: rawNextQ.options,
        hint: rawNextQ.hint,
        answer: rawNextQ.answer,
        variantId: rawNextQ.variantId,
        variantName: rawNextQ.variantName,
        category: rawNextQ.category,
        difficulty: rawNextQ.difficulty,
        mode: rawNextQ.mode,
        timeLimit: rawNextQ.timeLimit,
        metadata: rawNextQ.metadata,
      });

      if (nextRoundNum > maxRounds) {
        endGameSession(session.gameSessionId, room.roomId);
      }

      const res = await safeAdvanceRound({
        room,
        isHost,
        nextQuestion: safeQ,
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

  const handleChoiceSubmit = (choice: string) => {
    if (hasSubmitted || isRevealed) return;
    sound.playClick();
    setSelectedChoice(choice);
    submitAnswer(choice);

    // If quiz with correct answer, award score + show feedback
    if (correctAnswer && choice === correctAnswer) {
      sound.playSuccess();
      const newScores = { ...(room.scores || {}) };
      newScores[playerId] = (newScores[playerId] || 0) + 1;
      updateScores(newScores);
      setScorePopType('correct');
      setScorePopPoints(1);
    } else if (correctAnswer) {
      sound.playError();
      setScorePopType('wrong');
      setScorePopPoints(0);
    } else {
      // No correct answer — just a social/choice game
      setScorePopType('correct');
      setScorePopPoints(0);
    }
    setScoreTrigger((s) => s + 1);
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || hasSubmitted) return;
    sound.playClick();
    submitAnswer(textInput.trim());
  };

  const handleVotePlayer = (targetId: string) => {
    if (hasSubmitted || isRevealed) return;
    sound.playClick();
    setSelectedChoice(targetId);
    submitAnswer(targetId);
  };

  const handleScorePlayer = (targetId: string) => {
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

      {/* Title Bar */}
      <div className="w-full text-center mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-indigo-500" />
          {gameDef?.name || gameId}
        </h2>
        <p className="text-xs text-slate-500 font-semibold mt-0.5">
          รอบที่ {room.currentRound || 1} / {maxRounds} • {gameDef?.tags?.join(' • ') || 'Party'}
        </p>
      </div>

      {/* Main Question Card with Gameplay Variety 2.0 Badges */}
      <Card className="w-full p-6 sm:p-8 text-center bg-white border border-slate-100 shadow-md rounded-3xl mb-6">
        {/* Dynamic Variety Badges (Synchronized from Firebase) */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full uppercase border border-indigo-100/60 shadow-2xs">
            รอบที่ {room.currentRound || 1} / {maxRounds}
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
                onClick={() => handleChoiceSubmit('A')}
                className="p-6 rounded-3xl border-2 bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 transition-all text-left font-bold text-lg cursor-pointer shadow-sm"
              >
                <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg mr-2 inline-block">A</span>
                {displayOptionA}
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => handleChoiceSubmit('B')}
                className="p-6 rounded-3xl border-2 bg-white border-slate-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50 transition-all text-left font-bold text-lg cursor-pointer shadow-sm"
              >
                <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg mr-2 inline-block">B</span>
                {displayOptionB}
              </motion.button>
            </div>
          )}

          {/* Mode 2: Quiz / Multi-Choice Options (Math Game, Trivia, Color Clash, etc.) */}
          {(archetype === 'quiz' || archetype === 'speed' || (displayOptions && displayOptions.length > 0)) && displayOptions && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mb-6">
              {displayOptions.map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleChoiceSubmit(opt)}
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
              คำตอบของคุณ: <strong className="text-indigo-600 font-bold">"{answers[playerId] || selectedChoice || 'ส่งแล้ว'}"</strong>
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
                  revealAnswers();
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
          {correctAnswer && (
            <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl text-center font-bold border border-emerald-200">
              🎉 เฉลยที่ถูกต้อง: <strong className="text-emerald-900">{correctAnswer}</strong>
            </div>
          )}

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-md space-y-2.5">
            <h4 className="font-bold text-slate-700 mb-3 flex items-center gap-1.5 text-sm">
              <ThumbsUp className="w-4 h-4 text-indigo-500" /> คำตอบของผู้เล่นทุกคน:
            </h4>

            {allPlayers.map((p) => (
              <div key={p.playerId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                <div className="flex items-center gap-3">
                  <Avatar name={p.name} size="sm" />
                  <span className="font-bold text-slate-800">{p.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-indigo-700 bg-indigo-50 px-4 py-1.5 rounded-xl text-sm border border-indigo-100">
                    {answers[p.playerId] || 'ไม่มีคำตอบ'}
                  </span>
                  {isHost && (
                    <button
                      onClick={() => handleScorePlayer(p.playerId)}
                      className="text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-200 transition-colors cursor-pointer"
                    >
                      +1 แต้ม
                    </button>
                  )}
                </div>
              </div>
            ))}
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
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบถัดไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">
              ⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...
            </p>
          )}
        </div>
      )}
    </div>
  );
}
