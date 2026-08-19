import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { Zap, Trophy, RotateCcw } from 'lucide-react';
import { getSafeMaxRounds, isAllPlayersSubmitted, normalizeQuestion } from '../../games/utils/gameFlowUtils';
import { useHostRoundTransition } from '../../games/utils/useHostRoundTransition';

export function ReactionDuel() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const finishGame = useRoomStore((state) => state.finishGame);
  const nextRound = useRoomStore((state) => state.nextRound);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const revealAnswers = useRoomStore((state) => state.revealAnswers);
  const updateScores = useRoomStore((state) => state.updateScores);

  const [state, setState] = useState<'waiting' | 'ready' | 'go' | 'tapped' | 'early'>('ready');
  const [reactionTime, setReactionTime] = useState<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<any>(null);

  const maxRounds = getSafeMaxRounds(room, 5);
  const hostInitRef = useRef(false);

  const { handleNextRound: safeNext, isTransitioning } = useHostRoundTransition({
    room,
    isHost,
    nextRound,
    finishGame,
    maxRounds,
    buildNextQuestion: (nextRoundNum) => {
      const delay = 2200 + Math.floor(Math.random() * 2500);
      const targetTime = Date.now() + delay;
      return normalizeQuestion({
        id: `rd-${nextRoundNum}`,
        text: 'ประลองความเร็ว',
        optionA: targetTime.toString()
      });
    }
  });

  const isAnswering = room?.gamePhase === 'answering' || room?.gamePhase === 'starting' || !room?.revealed;
  const isRevealing = Boolean(room?.revealed || room?.gamePhase === 'revealing');
  const answers = room?.answers || {};
  const allPlayers = Object.values(room?.players || {}).filter(Boolean);

  // Host initializes synchronized round with target trigger timestamp
  useEffect(() => {
    if (room && isHost && (room.gamePhase === 'starting' || !room.currentQuestion) && !hostInitRef.current) {
      hostInitRef.current = true;
      const delay = 2200 + Math.floor(Math.random() * 2500);
      const targetTime = Date.now() + delay;
      nextRound(normalizeQuestion({
        id: `rd-${(room.currentRound || 0) + 1}`,
        text: 'ประลองความเร็ว',
        optionA: targetTime.toString()
      }));
    }
  }, [room?.gamePhase, isHost]);

  // Synchronize green light trigger across all devices
  useEffect(() => {
    if (isAnswering && room?.currentQuestion?.optionA) {
      setState('ready');
      setReactionTime(null);

      const targetTime = parseInt(room.currentQuestion.optionA, 10) || (Date.now() + 2500);
      const delayMs = Math.max(100, targetTime - Date.now());

      if (timerRef.current) clearTimeout(timerRef.current);

      timerRef.current = setTimeout(() => {
        setState('go');
        startTimeRef.current = Date.now();
        sound.playBeep(true);
      }, delayMs);

      return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
      };
    }
  }, [room?.currentRound, isAnswering, room?.currentQuestion?.optionA]);

  // Auto-reveal when all players tapped
  useEffect(() => {
    if (room && isHost && room.gamePhase === 'answering' && isAllPlayersSubmitted(room)) {
      revealAnswers();
    }
  }, [room?.submittedPlayers, room?.players, isHost, room?.gamePhase]);

  if (!room || !playerId) return null;

  const handleTap = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (state === 'ready') {
      if (timerRef.current) clearTimeout(timerRef.current);
      setState('early');
      submitAnswer('EARLY:99999');
      sound.playClick();
    } else if (state === 'go') {
      const diff = Date.now() - startTimeRef.current;
      setReactionTime(diff);
      setState('tapped');
      submitAnswer(`TIME:${diff}`);
      sound.playSuccess();
    }
  };

  const handleStartNext = () => {
    if (!isHost || isTransitioning) return;
    sound.playClick();
    safeNext();
  };

  const parsedResults = Object.entries(answers).map(([pId, val]) => {
    const isEarly = val.startsWith('EARLY');
    const time = isEarly ? 99999 : parseInt(val.replace('TIME:', '') || '99999', 10);
    return {
      playerId: pId,
      player: room.players[pId],
      isEarly,
      time
    };
  }).sort((a, b) => a.time - b.time);

  const roundWinner = parsedResults.length > 0 && !parsedResults[0].isEarly ? parsedResults[0] : null;

  return (
    <div className="flex-1 flex flex-col items-center p-4 max-w-xl mx-auto w-full">
      <div className="w-full text-center mb-4">
        <h2 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
          <Zap className="w-6 h-6 text-amber-500 fill-amber-500" />
          ประลองความเร็ว (Reaction Duel)
        </h2>
        <p className="text-sm text-slate-500 font-medium">รอบที่ {room.currentRound || 1} / {maxRounds}</p>
      </div>

      {!isRevealing && (
        <div className="w-full flex-1 flex flex-col items-center justify-center">
          <button
            type="button"
            onClick={handleTap}
            onTouchStart={handleTap}
            disabled={state === 'tapped' || state === 'early'}
            style={{ touchAction: 'manipulation' }}
            className={`w-full aspect-square max-w-md rounded-3xl p-8 flex flex-col items-center justify-center text-white shadow-2xl transition-all cursor-pointer select-none ${
              state === 'ready'
                ? 'bg-rose-500 hover:bg-rose-600 active:scale-98'
                : state === 'go'
                ? 'bg-emerald-500 animate-pulse active:scale-98'
                : state === 'early'
                ? 'bg-slate-700'
                : 'bg-indigo-600'
            }`}
          >
            {state === 'ready' && (
              <>
                <span className="text-6xl mb-4">🔴</span>
                <span className="text-3xl font-black">รอสัญญาณสีเขียว...</span>
                <span className="text-sm opacity-80 mt-2">ห้ามแตะก่อนเด็ดขาด!</span>
              </>
            )}

            {state === 'go' && (
              <>
                <span className="text-7xl mb-4 animate-bounce">⚡</span>
                <span className="text-4xl font-black tracking-wider">แตะเลยยยย!</span>
              </>
            )}

            {state === 'early' && (
              <>
                <span className="text-6xl mb-4">❌</span>
                <span className="text-3xl font-bold">แตะเร็วเกินไป! ฟาวล์</span>
                <span className="text-sm opacity-80 mt-2">รอสรุปผลรอบนี้นะ</span>
              </>
            )}

            {state === 'tapped' && (
              <>
                <span className="text-6xl mb-4">⚡</span>
                <span className="text-4xl font-black">{reactionTime} ms</span>
                <span className="text-sm opacity-80 mt-2">บันทึกเวลาเรียบร้อย!</span>
              </>
            )}
          </button>

          <Button
            variant="outline"
            className="mt-6 w-full max-w-md py-4 font-bold"
            onClick={() => { sound.playReveal(); revealAnswers(); }}
          >
            ดูผลลัพธ์รอบนี้ 📊
          </Button>
        </div>
      )}

      {isRevealing && (
        <div className="w-full bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-6">
          {roundWinner && (
            <div className="text-center p-6 bg-amber-50 rounded-2xl border border-amber-200">
              <Trophy className="w-12 h-12 text-amber-500 mx-auto mb-2" />
              <h3 className="text-xl font-bold text-slate-800">
                {roundWinner.player?.name} เร็วที่สุดในรอบนี้! ⚡
              </h3>
              <p className="text-amber-700 font-black text-2xl mt-1">{roundWinner.time} ms</p>
            </div>
          )}

          <div>
            <h4 className="font-bold text-slate-700 mb-3 text-sm">สรุปเวลาของทุกคน:</h4>
            <div className="space-y-2">
              {parsedResults.map((r, idx) => (
                <div
                  key={r.playerId}
                  className={`flex items-center justify-between p-3.5 rounded-2xl ${
                    idx === 0 && !r.isEarly ? 'bg-emerald-50 border border-emerald-200' : 'bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-400 w-4">{idx + 1}</span>
                    <Avatar name={r.player?.name || 'Player'} size="sm" />
                    <span className="font-bold text-slate-800">{r.player?.name}</span>
                  </div>
                  <span className={`font-mono font-bold ${r.isEarly ? 'text-rose-500' : 'text-slate-700'}`}>
                    {r.isEarly ? 'ฟาวล์ (เร็วเกินไป)' : `${r.time} ms`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {isHost ? (
            <Button size="lg" className="w-full py-6 text-lg font-black bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg disabled:opacity-60 disabled:cursor-not-allowed" onClick={() => { sound.playClick(); safeNext(); }} disabled={isTransitioning}>
              <RotateCcw className="w-5 h-5 mr-2" />
              {isTransitioning ? '⏳ กำลังเปลี่ยนรอบ...' : (room.currentRound >= maxRounds ? 'ดูผลคะแนนรวม 🏆' : 'รอบถัดไป ➔')}
            </Button>
          ) : (
            <p className="text-sm text-slate-400 text-center font-medium py-4">⏳ รอหัวหน้าห้องเริ่มรอบถัดไป...</p>
          )}
        </div>
      )}
    </div>
  );
}
