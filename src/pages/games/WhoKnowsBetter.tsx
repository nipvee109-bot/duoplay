import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { getWhoKnowsBetterQuestions } from '../../games/questions';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Avatar } from '../../components/ui/Avatar';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { Brain, Send, CheckCircle2 } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { safeAdvanceRound } from '../../games/utils/gameRecoveryUtils';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function WhoKnowsBetter() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [answer, setAnswer] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const hostInitRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('who-knows-better', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const firstTarget = Object.values(room.players || {})[0]?.name || 'คุณ';
      const q = getNextSessionContent('who-knows-better', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      const formattedQ = normalizeQuestion({
        ...q,
        text: (q.text || 'คำถามเกี่ยวกับ {name}').replace('{name}', firstTarget),
      });
      nextRound(formattedQ);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setAnswer('');
  }, [room?.currentRound]);

  // Auto-reveal when all players have submitted
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const playerIds = Object.keys(room.players || {});
  const currentRoundNum = Math.max(1, room.currentRound || 1);
  const targetPlayerId = playerIds[(currentRoundNum - 1) % Math.max(1, playerIds.length)] || playerIds[0];
  const isTarget = targetPlayerId === playerId;
  const targetPlayerName = room.players[targetPlayerId]?.name || 'เพื่อน';

  const currentQ = room.currentQuestion || { id: 'wkb-1', text: `คำถามเกี่ยวกับ ${targetPlayerName}` };
  const questionText = currentQ?.text || `คำถามเกี่ยวกับ ${targetPlayerName}`;

  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const submitted = room.submittedPlayers || [];
  const playersMap = room.players || {};
  const answers = room.answers || {};

  const hasSubmitted = submitted.includes(playerId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answer.trim() && !hasSubmitted) {
      sound.playClick();
      submitAnswer(answer.trim());
    }
  };

  const handleNextRound = async () => {
    if (!isHost || isTransitioning) return; // Host-only authority
    sound.playClick();
    setIsTransitioning(true);

    try {
      const nextRoundNum = (room.currentRound || 0) + 1;
      const nextTargetId = playerIds[(nextRoundNum - 1) % Math.max(1, playerIds.length)] || playerIds[0];
      const nextTargetName = room.players[nextTargetId]?.name || 'เพื่อน';
      const session = getOrCreateGameSession('who-knows-better', room.roomId, room.gameSessionId);
      const q = getNextSessionContent('who-knows-better', session.gameSessionId, {
        roomId: room.roomId,
        round: nextRoundNum,
      });
      const formattedQ = normalizeQuestion({
        ...q,
        text: (q.text || 'คำถามเกี่ยวกับ {name}').replace('{name}', nextTargetName),
      });
      await safeAdvanceRound({
        room,
        isHost,
        nextQuestion: formattedQ,
        maxRounds,
        nextRoundFn: nextRound,
        finishGameFn: finishGame,
      });
    } finally {
      setIsTransitioning(false);
    }
  };

  const handleAwardPoint = (pId: string) => {
    if (!isHost) return;
    sound.playSuccess();
    const newScores = { ...(room.scores || {}) };
    newScores[pId] = (newScores[pId] || 0) + 1;
    updateScores(newScores);
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-8 gap-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div>
          <span className="font-black text-slate-800 flex items-center gap-2 text-sm">
            <Brain className="w-4 h-4 text-indigo-500" />
            รอบที่ {room.currentRound || 1} / {maxRounds}
          </span>
          <span className="text-xs text-slate-500 font-medium">เป้าหมายรอบนี้: <strong className="text-indigo-600">{targetPlayerName}</strong></span>
        </div>
      </div>

      <Card className="p-8 text-center bg-indigo-50 border-indigo-100 rounded-3xl">
        <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
          <span className="text-xs font-black bg-indigo-200 text-indigo-800 px-3 py-1 rounded-full uppercase">
            {isTarget ? 'คำถามเกี่ยวกับตัวคุณ' : `คำถามทายใจเกี่ยวกับ ${targetPlayerName}`}
          </span>
          {room.currentQuestion?.variantName && (
            <span className="text-xs font-black text-violet-700 bg-white px-2.5 py-1 rounded-full border border-violet-100 shadow-2xs">
              {room.currentQuestion.variantName}
            </span>
          )}
          {room.currentQuestion?.category && (
            <span className="text-xs font-medium text-slate-600 bg-white px-2.5 py-1 rounded-full border border-slate-200 shadow-2xs">
              หมวด: {room.currentQuestion.category}
            </span>
          )}
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 my-2 leading-relaxed">{questionText}</h2>
      </Card>

      {!isRevealed ? (
        <div className="flex flex-col gap-6">
          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              type="text"
              className="flex-1 px-5 py-4 text-lg bg-white border-2 border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden shadow-sm font-medium"
              placeholder={isTarget ? 'พิมพ์คำตอบจริงของคุณ...' : `ทายว่า ${targetPlayerName} จะตอบว่าอะไร...`}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              disabled={hasSubmitted}
              autoFocus
            />
            <Button type="submit" size="lg" className="px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white" disabled={!answer.trim() || hasSubmitted}>
              <Send className="w-5 h-5" />
            </Button>
          </form>

          {hasSubmitted && (
            <div className="text-center p-6 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto animate-bounce" />
              <p className="text-slate-600 font-bold">
                ส่งคำตอบแล้ว! รอผู้เล่นอื่นตอบ... ({submitted.length}/{Object.keys(playersMap).length} คน)
              </p>
              <Button className="mt-2" variant="secondary" onClick={() => { sound.playReveal(); revealAnswers(); }}>
                เปิดคำตอบทุกคน 🔍
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-800 text-base">
              คำตอบจริงของ {targetPlayerName}:{' '}
              <span className="text-indigo-600 font-black text-xl bg-indigo-50 px-3 py-1 rounded-xl">{answers[targetPlayerId] || 'ไม่ได้ตอบ'}</span>
            </h3>

            <div className="space-y-3">
              {Object.entries(playersMap).map(([pId, p]) => {
                if (pId === targetPlayerId) return null;
                return (
                  <div key={pId} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <Avatar name={p.name} size="sm" />
                      <span className="font-bold text-slate-800">{p.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-slate-600 bg-white px-3 py-1 rounded-xl border border-slate-200 text-sm">
                        {answers[pId] || 'ไม่ได้ตอบ'}
                      </span>
                      {isHost && (
                        <button
                          onClick={() => handleAwardPoint(pId)}
                          className="text-xs font-bold bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-200 cursor-pointer"
                        >
                          +1 แต้ม
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNextRound} disabled={isTransitioning}>
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบต่อไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}

          <ScoreBoard players={Object.values(playersMap).filter(Boolean)} />
        </div>
      )}
    </div>
  );
}
