import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ScoreBoard } from '../../components/game/ScoreBoard';
import { sound } from '../../utils/sound';
import { Eye, Send, CheckCircle2 } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';
import {
  getOrCreateGameSession,
  getNextSessionContent,
  startNewGameSession,
} from '../../games/utils/dynamicContentEngine';

export function TwoTruthsOneLie() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [statements, setStatements] = useState(['', '', '']);
  const [lieIndex, setLieIndex] = useState<number>(0);
  const [myGuess, setMyGuess] = useState<number | null>(null);
  const hostInitRef = useRef(false);

  const maxRounds = getSafeMaxRounds(room, 10);

  const { handleNextRound: _handleNextRound, isTransitioning } = useHostRoundTransition({
    room, isHost, nextRound, finishGame, maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const session = getOrCreateGameSession('two-truths-one-lie', room?.roomId, room?.gameSessionId);
      return getNextSessionContent('two-truths-one-lie', session.gameSessionId, {
        roomId: room?.roomId,
        round: nextRoundNum,
      });
    },
  });

  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const session = startNewGameSession('two-truths-one-lie', room.roomId, {
        gameSessionId: room.gameSessionId,
        seed: room.gameSessionSeed,
      });
      const q = getNextSessionContent('two-truths-one-lie', session.gameSessionId, {
        roomId: room.roomId,
        round: 1,
      });
      nextRound(q);
    }
  }, [room?.gamePhase, isHost]);

  useEffect(() => {
    setMyGuess(null);
    setStatements(['', '', '']);
    setLieIndex(0);
  }, [room?.currentRound]);

  if (!room || !playerId) return null;

  const playerIds = Object.keys(room.players || {});
  const activePlayerId = playerIds[((room.currentRound || 1) - 1) % Math.max(1, playerIds.length)] || playerIds[0];
  const isActivePlayer = activePlayerId === playerId;
  const activePlayerName = room.players[activePlayerId]?.name || 'ผู้เล่น';

  const activeDataStr = (room.answers || {})[activePlayerId];
  let activeData = { statements: ['', '', ''], lieIndex: -1 };
  try {
    if (activeDataStr && activeDataStr.startsWith('{')) {
      activeData = JSON.parse(activeDataStr);
    }
  } catch {}

  const isRevealed = Boolean(room.revealed || room.gamePhase === 'revealing');
  const hasSubmittedData = Boolean(activeDataStr && activeData.statements.every((s) => s.length > 0));
  const submitted = room.submittedPlayers || [];
  const hasGuessed = submitted.includes(playerId) && !isActivePlayer;

  const handleActiveSubmit = () => {
    if (statements.every((s) => s.trim().length > 0)) {
      sound.playClick();
      submitAnswer(JSON.stringify({ statements, lieIndex }));
    }
  };

  const handleGuess = (index: number) => {
    if (!hasGuessed && !isRevealed && !isActivePlayer) {
      sound.playClick();
      setMyGuess(index);
      submitAnswer(index.toString());

      // If correct guess, award score
      if (index === activeData.lieIndex) {
        sound.playSuccess();
        const newScores = { ...(room.scores || {}) };
        newScores[playerId] = (newScores[playerId] || 0) + 1;
        updateScores(newScores);
      }
    }
  };

  const handleNextRound = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    setStatements(['', '', '']);
    setLieIndex(0);
    setMyGuess(null);
    _handleNextRound();
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-4 md:p-8 gap-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-black text-slate-800 flex items-center gap-2 text-sm">
            <Eye className="w-4 h-4 text-indigo-500" />
            รอบที่ {room.currentRound || 1} / {maxRounds}
          </span>
          {room.currentQuestion?.variantName && (
            <span className="text-xs font-black text-violet-700 bg-violet-50 px-2.5 py-1 rounded-full border border-violet-100">
              {room.currentQuestion.variantName}
            </span>
          )}
          <span className="text-xs text-slate-500 font-medium ml-2">คนตั้งข้อความ: <strong className="text-indigo-600">{activePlayerName}</strong></span>
        </div>
      </div>

      {isActivePlayer && !hasSubmittedData ? (
        <Card className="p-6 md:p-8 bg-white border border-slate-100 shadow-md rounded-3xl">
          <h2 className="text-2xl font-black text-slate-900 mb-2">เขียน 3 ข้อความ (จริง 2 ข้อ, โกหก 1 ข้อ)</h2>
          <p className="text-slate-500 text-xs mb-6 font-medium">พิมพ์ข้อความแล้วคลิกเลือกข้อที่เป็น "เรื่องโกหก" เพื่อให้เพื่อนทาย</p>

          <div className="space-y-4 mb-6">
            {statements.map((s, idx) => (
              <div key={idx} className="flex gap-3 items-center">
                <input
                  type="text"
                  placeholder={`ข้อความที่ ${idx + 1}...`}
                  value={s}
                  onChange={(e) => {
                    const next = [...statements];
                    next[idx] = e.target.value;
                    setStatements(next);
                  }}
                  className="flex-1 p-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:border-indigo-500 outline-hidden font-medium"
                />
                <button
                  type="button"
                  onClick={() => setLieIndex(idx)}
                  className={`px-4 py-3 rounded-2xl text-xs font-black transition-all cursor-pointer ${
                    lieIndex === idx
                      ? 'bg-rose-500 text-white shadow-md'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {lieIndex === idx ? '🚩 เรื่องโกหก' : 'เรื่องจริง'}
                </button>
              </div>
            ))}
          </div>

          <Button
            size="lg"
            className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-md"
            onClick={handleActiveSubmit}
            disabled={statements.some((s) => !s.trim())}
          >
            ส่งข้อความให้เพื่อนทาย 🚀
          </Button>
        </Card>
      ) : !hasSubmittedData ? (
        <Card className="p-12 text-center bg-white border border-slate-100 shadow-sm rounded-3xl space-y-3">
          <Eye className="w-12 h-12 text-indigo-400 mx-auto mb-3 animate-pulse" />
          <h2 className="text-2xl font-black text-slate-800">กำลังรอ {activePlayerName}</h2>
          <p className="text-slate-500 text-sm">เพื่อนกำลังพิมพ์เรื่องจริง 2 ข้อ และเรื่องโกหก 1 ข้อ...</p>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <Card className="p-6 bg-indigo-50 border-indigo-100 text-center rounded-3xl">
            <h2 className="text-xl font-black text-slate-900 mb-1">ข้อไหนคือ "เรื่องโกหก" ของ {activePlayerName}?</h2>
            <p className="text-slate-500 text-xs font-medium">แตะเลือกข้อที่คุณคิดว่าเป็นเรื่องโกหก</p>
          </Card>

          <div className="space-y-4">
            {activeData.statements.map((stmt, idx) => {
              const isLie = idx === activeData.lieIndex;
              const isSelected = myGuess === idx;

              return (
                <Card
                  key={idx}
                  onClick={() => handleGuess(idx)}
                  className={`p-6 cursor-pointer transition-all border-2 rounded-3xl ${
                    isRevealed
                      ? isLie
                        ? 'bg-rose-50 border-rose-500 text-rose-900 font-black'
                        : 'bg-white border-slate-100 text-slate-700 opacity-60'
                      : isSelected
                      ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20 font-bold'
                      : 'bg-white border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-medium">{stmt}</span>
                    {isRevealed && isLie && (
                      <span className="bg-rose-500 text-white text-xs font-black px-3.5 py-1 rounded-full">
                        เฉลย: เรื่องโกหก 🚩
                      </span>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {!isRevealed && (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white" onClick={() => { sound.playReveal(); revealAnswers(); }}>
              เปิดเฉลยคำตอบทุกคน 🔍
            </Button>
          )}

          {isRevealed && (
            <div className="space-y-4">
              {isHost ? (
                <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={handleNextRound} disabled={isTransitioning}>
                  {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูสรุปผลผู้ชนะ 🏆' : 'รอบต่อไป ➔')}
                </Button>
              ) : (
                <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
              )}
              <ScoreBoard players={Object.values(room.players || {}).filter(Boolean)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
