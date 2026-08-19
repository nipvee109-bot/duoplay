import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { getGuessMyAnswerQuestions } from '../../games/questions';
import { sound } from '../../utils/sound';
import { Sparkles, CheckCircle2, Play, RefreshCw } from 'lucide-react';
import { getSafeMaxRounds, getSafeQuestionIndex, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { safeAdvanceRound } from '../../games/utils/gameRecoveryUtils';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function GuessMyAnswer() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [answerInput, setAnswerInput] = useState('');
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const hostInitRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  // Auto trigger first round if host starts and no question yet
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      startNewRound();
    }
  }, [room?.gamePhase, isHost]);

  // Auto reveal when everyone answered
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, revealAnswers, room?.gamePhase]);

  useEffect(() => {
    setAnswerInput('');
    setHasAnswered(false);
  }, [room?.currentRound]);

  if (!room || !playerId) return null;

  const startNewRound = async () => {
    if (!isHost || isTransitioning) return; // Host-only authority
    setIsTransitioning(true);
    setTransitionError(null);

    try {
      const nextRoundNum = (room.currentRound || 0) + 1;
      const session = getOrCreateGameSession('guess-my-answer', room.roomId, room.gameSessionId);
      const q = getNextSessionContent('guess-my-answer', session.gameSessionId, {
        roomId: room.roomId,
        round: nextRoundNum,
      });

      setAnswerInput('');
      const res = await safeAdvanceRound({
        room,
        isHost,
        nextQuestion: q,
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
      setIsTransitioning(false);
    }
  };

  const handleAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasAnswered && answerInput.trim()) {
      submitAnswer(answerInput.trim());
      setHasAnswered(true);
    }
  };

  const handleScoreUpdate = (pId: string) => {
    if (!isHost) return;
    const newScores = { ...(room.scores || {}) };
    newScores[pId] = (newScores[pId] || 0) + 1;
    updateScores(newScores);
  };

  const allPlayers = Object.values(room.players || {}).filter(Boolean);
  const isAnswering = room.gamePhase === 'answering' || !room.revealed;
  const isRevealing = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submittedPlayers = room.submittedPlayers || [];
  const answers = room.answers || {};

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-2xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <h2 className="text-xl font-bold text-slate-800">ทายใจ (Guess My Answer)</h2>
        <p className="text-sm text-slate-500 font-medium">
          รอบที่ {room.currentRound || 1} / {maxRounds}
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={room.currentQuestion?.id || 'starting'}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full bg-white rounded-3xl shadow-sm border border-slate-100 p-8 flex flex-col items-center justify-center min-h-[180px] mb-8 text-center"
        >
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
            <span className="text-xs font-bold text-indigo-500 bg-indigo-50 px-3 py-1 rounded-full uppercase tracking-wider">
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
          <h3 className="text-2xl md:text-3xl font-bold text-slate-800 leading-tight">
            {room.currentQuestion?.text || 'กำลังเตรียมคำถาม...'}
          </h3>
        </motion.div>
      </AnimatePresence>

      {/* Starting phase fallback if host hasn't triggered */}
      {!room.currentQuestion && (
        <div className="w-full text-center py-8 bg-white rounded-3xl border border-slate-100 p-6">
          <p className="text-slate-500 mb-4">กำลังเริ่มคำถามแรก...</p>
          {isHost ? (
            <Button size="lg" onClick={startNewRound} className="w-full">
              <Play className="w-5 h-5 mr-2 fill-current" /> เริ่มคำถามแรก
            </Button>
          ) : (
            <p className="text-sm text-indigo-500">รอหัวหน้าห้องเปิดคำถาม...</p>
          )}
        </div>
      )}

      {isAnswering && !hasAnswered && !submittedPlayers.includes(playerId) && room.currentQuestion && (
        <form onSubmit={handleAnswer} className="w-full flex flex-col gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <label className="text-slate-700 font-bold text-base">พิมพ์คำตอบของคุณ:</label>
          <input
            type="text"
            className="w-full p-4 text-lg border-2 border-slate-200 rounded-2xl focus:border-indigo-500 focus:ring-0 outline-hidden transition-colors"
            placeholder="เช่น ซื้อบ้าน, ไปเที่ยวญี่ปุ่น, ซื้อแมว..."
            value={answerInput}
            onChange={(e) => setAnswerInput(e.target.value)}
            autoFocus
          />
          <Button type="submit" size="lg" className="w-full py-6 text-lg mt-2 font-black bg-indigo-600 hover:bg-indigo-700 text-white" disabled={!answerInput.trim()}>
            ส่งคำตอบ <Sparkles className="ml-2 w-5 h-5" />
          </Button>
        </form>
      )}

      {isAnswering && (hasAnswered || submittedPlayers.includes(playerId)) && (
        <div className="text-center p-8 bg-white rounded-3xl w-full border border-slate-100 shadow-sm space-y-4">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2 animate-bounce">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <p className="text-slate-800 font-bold text-xl mb-1">ส่งคำตอบของคุณแล้ว!</p>
          <p className="text-slate-500 text-sm">
            คำตอบของคุณคือ: <strong className="text-indigo-600 font-bold">"{answers[playerId] || 'ส่งแล้ว'}"</strong>
          </p>
          <p className="text-slate-400 text-xs mb-4">
            กำลังรอผู้เล่นอื่นตอบ ({submittedPlayers.length}/{allPlayers.length} คน)...
          </p>

          <Button variant="secondary" className="w-full font-bold" onClick={() => { sound.playReveal(); revealAnswers(); }}>
            เปิดเฉลยคำตอบทุกคน 🔍
          </Button>
        </div>
      )}

      {isRevealing && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full flex flex-col gap-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <h4 className="font-bold text-slate-800 mb-6 text-center text-lg">คำตอบของทุกคน 💭</h4>
            <div className="flex flex-col gap-3">
              {allPlayers.map((p) => (
                <div
                  key={p.playerId}
                  className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} size="sm" />
                    <span className="font-bold text-slate-800">{p.name}</span>
                  </div>
                  <div className="bg-indigo-50 border border-indigo-100 text-indigo-700 px-4 py-2 rounded-xl font-bold text-right">
                    {answers[p.playerId] || 'ไม่มีคำตอบ'}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h4 className="font-bold text-slate-800 text-center">ใครทายใจเพื่อนถูกบ้าง? (+1 คะแนน)</h4>
            <div className="grid grid-cols-2 gap-3 mb-2">
              {allPlayers.map((p) => (
                <Button
                  key={p.playerId}
                  variant="secondary"
                  onClick={() => handleScoreUpdate(p.playerId)}
                  className="flex justify-between py-4"
                >
                  <span className="truncate">{p.name}</span>
                  <span className="text-emerald-500 font-bold ml-2">+1</span>
                </Button>
              ))}
            </div>

            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={startNewRound}
              disabled={!isHost || isTransitioning}>
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลคะแนน 🏆' : 'รอบถัดไป ➔')}
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
