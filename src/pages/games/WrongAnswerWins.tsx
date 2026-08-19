import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import { Sparkles, Send, Vote, CheckCircle2, Trophy, Clock, Heart, ThumbsUp } from 'lucide-react';
import { getSafeMaxRounds, buildSafeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

type Phase = 'answering' | 'voting' | 'revealed';

export function WrongAnswerWins() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [phase, setPhase] = useState<Phase>('answering');
  const [textInput, setTextInput] = useState('');
  const [selectedVote, setSelectedVote] = useState<string | null>(null);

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
      const session = getOrCreateGameSession('wrong-answer-wins', room?.roomId, room?.gameSessionId);
      const q = getNextSessionContent('wrong-answer-wins', session.gameSessionId, {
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
      const session = startNewGameSession('wrong-answer-wins', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('wrong-answer-wins', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(buildSafeQuestion(q));
    }
  }, [room?.gamePhase, isHost]);

  // Reset round state on round change
  useEffect(() => {
    setPhase('answering');
    setTextInput('');
    setSelectedVote(null);
    scoreCalculatedRef.current = false;
  }, [room?.currentRound]);

  const playerList = Object.keys(room?.players || {});
  const submittedCount = (room?.submittedPlayers || []).length;
  const allAnswered = submittedCount >= playerList.length;
  const isSubmitted = (room?.submittedPlayers || []).includes(playerId || '');

  // Move to voting once all answered
  useEffect(() => {
    if (allAnswered && phase === 'answering') {
      setPhase('voting');
      sound.playClick();
    }
  }, [allAnswered, phase]);

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || isSubmitted) return;
    sound.playClick();
    hapticService.success();
    submitAnswer(textInput.trim());
  };

  const handleVote = (targetPlayerId: string) => {
    if (selectedVote || targetPlayerId === playerId) return;
    setSelectedVote(targetPlayerId);
    sound.playClick();
    hapticService.light();
    
    // In voting phase, we store vote using JSON payload or second-stage submit
    submitAnswer(JSON.stringify({ text: (room?.answers || {})[playerId || ''], vote: targetPlayerId }));
  };

  const isRevealed = Boolean(room?.revealed || room?.gamePhase === 'revealing');

  // Check if all players voted
  const votedCount = Object.values(room?.answers || {}).filter((a) => {
    try {
      const p = JSON.parse(a);
      return Boolean(p.vote);
    } catch {
      return false;
    }
  }).length;

  const allVoted = votedCount >= playerList.length;

  // Auto-reveal once all voted
  useEffect(() => {
    if (allVoted && !isRevealed && isHost && room?.gamePhase !== 'revealing') {
      revealAnswers();
    }
  }, [allVoted, isRevealed, isHost]);

  // Authoritative scoring on host
  useEffect(() => {
    if (isRevealed && !scoreCalculatedRef.current && isHost && room?.answers) {
      scoreCalculatedRef.current = true;
      const votes: Record<string, number> = {};

      for (const [, rawAns] of Object.entries(room.answers)) {
        try {
          const parsed = JSON.parse(rawAns);
          if (parsed.vote) {
            votes[parsed.vote] = (votes[parsed.vote] || 0) + 1;
          }
        } catch {}
      }

      const currentScores = room.scores || {};
      const newScores = { ...currentScores };

      for (const [target, count] of Object.entries(votes)) {
        newScores[target] = (newScores[target] || 0) + (count * 400);
      }

      updateScores(newScores);
    }
  }, [isRevealed, isHost, room?.answers]);

  // Parse submitted answers for voting (anonymous)
  const answersList = Object.entries(room?.answers || {}).map(([pId, rawAns]) => {
    let text = rawAns;
    let vote = '';
    try {
      const parsed = JSON.parse(rawAns);
      text = parsed.text || rawAns;
      vote = parsed.vote || '';
    } catch {}

    return {
      authorId: pId,
      authorName: room?.players?.[pId]?.name || 'ผู้เล่น',
      text,
      vote,
    };
  });

  const questionText = room?.currentQuestion?.text || 'ห้ามตอบจริง! ตอบให้ฮาที่สุด';

  return (
    <div className="flex-1 flex flex-col items-center justify-between p-4 max-w-xl mx-auto w-full select-none">
      {/* Top Header */}
      <div className="w-full flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-black rounded-full border border-indigo-200 shadow-xs flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" /> รอบที่ {currentRoundNum} / {maxRounds}
          </span>
        </div>
        <div className="text-xs font-bold text-slate-500 flex items-center gap-1 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-xs">
          <Clock className="w-3.5 h-3.5 text-slate-400" /> Wrong Answer Wins
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 w-full flex flex-col items-center justify-center my-auto">
        {!isRevealed ? (
          <div className="w-full space-y-4">
            {/* Question Card */}
            <div className="bg-gradient-to-br from-indigo-900 to-indigo-700 text-white rounded-3xl p-6 shadow-xl border border-indigo-800 text-center">
              <div className="inline-flex p-2 bg-white/10 rounded-xl text-xs font-black mb-3">
                😂 ตอบให้ฮาที่สุด ห้ามตอบจริง!
              </div>
              <h2 className="text-2xl sm:text-3xl font-black leading-snug tracking-tight">
                {questionText}
              </h2>
            </div>

            {/* Stage 1: Typing Answer */}
            {phase === 'answering' && (
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg">
                {!isSubmitted ? (
                  <form onSubmit={handleSubmitText} className="space-y-4">
                    <label className="block text-xs font-bold text-slate-500">คำตอบสุดกวนของคุณ:</label>
                    <Input
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="พิมพ์คำตอบสุดฮาที่นี่..."
                      maxLength={60}
                      autoFocus
                      className="text-base font-bold text-slate-800 py-3"
                    />
                    <Button
                      type="submit"
                      disabled={!textInput.trim()}
                      className="w-full py-4 font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-md text-base"
                    >
                      <Send className="w-4 h-4 mr-2" /> ส่งคำตอบ ➔
                    </Button>
                  </form>
                ) : (
                  <div className="text-center py-6">
                    <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <h3 className="text-lg font-black text-slate-800 mb-1">ส่งคำตอบเรียบร้อย!</h3>
                    <p className="text-xs text-slate-400">กำลังรอคำตอบสุดกวนจากเพื่อนๆ ในห้อง...</p>
                  </div>
                )}
              </div>
            )}

            {/* Stage 2: Voting for Funniest Answer */}
            {phase === 'voting' && (
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-lg">
                <div className="text-center mb-4">
                  <h3 className="text-xl font-black text-slate-800">โหวตคำตอบที่ฮาที่สุด! 🗳️</h3>
                  <p className="text-xs font-bold text-slate-400">เลือกคำตอบที่คุณชอบมากที่สุด (ห้ามโหวตคำตอบตัวเอง)</p>
                </div>

                <div className="space-y-2 mb-4">
                  {answersList.map((ans) => {
                    const isSelf = ans.authorId === playerId;
                    const isChosen = selectedVote === ans.authorId;

                    return (
                      <button
                        key={ans.authorId}
                        disabled={isSelf || Boolean(selectedVote)}
                        onClick={() => handleVote(ans.authorId)}
                        className={`w-full p-4 rounded-2xl border text-left transition-all ${
                          isChosen
                            ? 'bg-amber-500 border-amber-600 text-white shadow-md'
                            : isSelf
                            ? 'bg-slate-50 border-slate-100 opacity-60 cursor-not-allowed text-slate-500'
                            : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50/40 text-slate-800'
                        }`}
                      >
                        <div className="text-base font-bold mb-1">"{ans.text}"</div>
                        {isSelf && <div className="text-[11px] font-bold text-slate-400">(คำตอบของคุณ)</div>}
                      </button>
                    );
                  })}
                </div>

                {selectedVote && (
                  <p className="text-center text-xs font-bold text-amber-600 animate-pulse">
                    โหวตแล้ว! กำลังรอเพื่อนๆ โหวตให้ครบ...
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Stage 3: Reveal Authors & Score Breakdown */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full bg-white rounded-3xl p-6 border border-slate-200 shadow-xl text-center"
          >
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-8 h-8" />
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-1">เฉลยผลโหวตคำตอบสุดฮา!</h3>
            
            <div className="space-y-3 my-5">
              {answersList.map((ans) => {
                // Count votes for this answer
                const votesCount = answersList.filter((a) => a.vote === ans.authorId).length;

                return (
                  <div
                    key={ans.authorId}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left flex items-center justify-between"
                  >
                    <div>
                      <div className="text-base font-black text-slate-800">"{ans.text}"</div>
                      <div className="text-xs font-bold text-indigo-600 mt-1">
                        โดย: {ans.authorName}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 font-black text-sm text-amber-600 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200">
                        <ThumbsUp className="w-3.5 h-3.5" /> {votesCount} โหวต
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Host Advance Button */}
            {isHost && (
              <Button
                onClick={handleNextRound}
                disabled={isTransitioning}
                className="w-full py-4 text-base font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg mt-2"
              >
                {currentRoundNum >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'ไปรอบถัดไป ➔'}
              </Button>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
