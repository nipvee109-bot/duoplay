import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import {
  generateMemoryPattern,
  validateRecallAction,
  MemoryGridRound,
  MemoryCell,
} from '../../games/memorygrid/memoryGridEngine';
import { Trophy, Timer, RefreshCw, Brain, Flame, CheckCircle2, XCircle, Sparkles } from 'lucide-react';

export const MemoryGrid: React.FC = () => {
  const navigate = useNavigate();
  const { room } = useRoomStore();

  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'show' | 'recall' | 'resolve' | 'finished'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [roundData, setRoundData] = useState<MemoryGridRound | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(8);

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [userSelections, setUserSelections] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [roundFeedback, setRoundFeedback] = useState<string | null>(null);

  const totalRounds = 5;

  const startRound = (rNum: number) => {
    const seed = room?.roomId || `mg_seed_${Date.now()}`;
    const data = generateMemoryPattern(seed, rNum);
    setRoundData(data);
    setCurrentStepIndex(0);
    setUserSelections({});
    setRoundFeedback(null);

    setPhase('countdown');
    setCountdown(3);
  };

  useEffect(() => {
    startRound(1);
  }, [room?.roomId]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'countdown') return;

    sound.playClick();
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase('show');
          sound.playSuccess();
          return 0;
        }
        sound.playClick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Show Phase Timer
  useEffect(() => {
    if (phase !== 'show' || !roundData) return;

    const showMs = roundData.displayDurationMs;
    const timeout = setTimeout(() => {
      setPhase('recall');
      setTimeRemaining(Math.ceil(roundData.recallDurationMs / 1000));
      sound.playClick();
    }, showMs);

    return () => clearTimeout(timeout);
  }, [phase, roundData]);

  // Recall Phase Timer
  useEffect(() => {
    if (phase !== 'recall' || !roundData) return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          // Timeout counts as round failed
          setStreak(0);
          sound.playError();
          setRoundFeedback('หมดเวลา! ❌');
          setPhase('resolve');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, roundData]);

  // Resolve Phase Transition
  useEffect(() => {
    if (phase !== 'resolve') return;

    const timeout = setTimeout(() => {
      if (roundNumber >= totalRounds) {
        setPhase('finished');
        sound.playSuccess();
      } else {
        setRoundNumber((r) => r + 1);
        startRound(roundNumber + 1);
      }
    }, 1800);

    return () => clearTimeout(timeout);
  }, [phase, roundNumber]);

  // Tile Selection Handler
  const handleTileClick = (r: number, c: number) => {
    if (phase !== 'recall' || !roundData) return;

    const key = `${r}_${c}`;
    if (userSelections[key]) return; // already tapped

    const res = validateRecallAction(r, c, currentStepIndex, roundData.sequence, streak);

    if (res.isCorrect) {
      sound.playSuccess();
      setScore((s) => s + res.scoreAwarded);
      setUserSelections((prev) => ({ ...prev, [key]: 'correct' }));

      if (res.isSequenceComplete) {
        hapticService.trigger('success');
        setStreak(res.comboStreak);
        setMaxStreak((m) => Math.max(m, res.comboStreak));
        setRoundFeedback('ยอดเยี่ยม! ถูกต้องครบถ้วน 🎉 (+60 คะแนน)');
        setPhase('resolve');
      } else {
        hapticService.trigger('light');
        setCurrentStepIndex((idx) => idx + 1);
      }
    } else {
      sound.playError();
      hapticService.trigger('error');
      setStreak(0);
      setUserSelections((prev) => ({ ...prev, [key]: 'wrong' }));
      setRoundFeedback('ผิดลำดับ! ❌');
      setPhase('resolve');
    }
  };

  const gridSize = roundData?.gridSize || 4;

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none touch-none">
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-300">
          <Brain className="w-5 h-5 text-indigo-400" />
          <span>รอบที่ {roundNumber}/{totalRounds}</span>
        </div>

        {/* Phase Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-black text-indigo-300">
          <span>
            {phase === 'countdown'
              ? '⏳ เตรียมตัว'
              : phase === 'show'
              ? '👁️ จำตำแหน่ง'
              : phase === 'recall'
              ? '✍️ เลือกตามลำดับ'
              : phase === 'resolve'
              ? '📊 สรุปผลรอบ'
              : '🏆 จบเกม'}
          </span>
        </div>

        {/* Streak Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs font-black text-amber-400">
          <Flame className="w-4 h-4" />
          <span>x{streak}</span>
        </div>
      </div>

      {/* Score & Multiplier HUD */}
      <div className="flex items-center justify-between w-full max-w-lg px-2 my-1">
        <div className="text-xl font-mono font-black text-white">
          คะแนน: <span className="text-indigo-400">{score}</span>
        </div>
        {phase === 'recall' && (
          <div className="flex items-center gap-1.5 font-mono font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
            <Timer className="w-4 h-4" />
            <span>{timeRemaining}s</span>
          </div>
        )}
      </div>

      {/* Main Memory Grid Board */}
      <div className="relative w-full max-w-lg aspect-square bg-slate-900 border-4 border-slate-800 rounded-3xl p-4 shadow-2xl flex flex-col items-center justify-center my-auto">
        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm rounded-3xl">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-indigo-400 via-purple-400 to-pink-500 animate-bounce">
              {countdown > 0 ? countdown : 'MEMORIZE!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">จดจำตำแหน่งและลำดับของช่องที่เรืองแสง!</p>
          </div>
        )}

        {/* Resolve Feedback Toast */}
        {roundFeedback && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 px-5 py-2 rounded-2xl bg-indigo-600 text-white font-black text-sm shadow-2xl animate-bounce backdrop-blur-md">
            <span>{roundFeedback}</span>
          </div>
        )}

        {/* Finished Overlay */}
        {phase === 'finished' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md p-6 text-center rounded-3xl animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">จบเกม Memory Grid</h2>
            <div className="text-4xl font-mono font-black text-indigo-400 my-2">{score} คะแนน</div>
            <div className="text-xs text-slate-300 mb-6">
              Max Streak: {maxStreak} รอบ | กริดสูงสุด: {gridSize}x{gridSize}
            </div>

            <div className="flex gap-3 w-full max-w-xs">
              <button
                onClick={() => {
                  setRoundNumber(1);
                  setScore(0);
                  setStreak(0);
                  setMaxStreak(0);
                  startRound(1);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                เล่นอีกครั้ง
              </button>
              <button
                onClick={() => navigate('/games')}
                className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-sm text-slate-300 border border-slate-700 active:scale-95 transition-all cursor-pointer"
              >
                หน้าหลัก
              </button>
            </div>
          </div>
        )}

        {/* Tile Grid */}
        <div
          className="grid gap-3 w-full h-full p-2"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: gridSize }).map((_, r) =>
            Array.from({ length: gridSize }).map((_, c) => {
              const key = `${r}_${c}`;
              const seqItem = roundData?.sequence.find((s) => s.row === r && s.col === c);
              const isShowingPattern = phase === 'show' && seqItem !== undefined;
              const userStatus = userSelections[key];

              return (
                <button
                  key={key}
                  onClick={() => handleTileClick(r, c)}
                  disabled={phase !== 'recall'}
                  aria-label={`ช่องแถว ${r + 1} คอลัมน์ ${c + 1}`}
                  className={`relative rounded-2xl flex items-center justify-center font-black text-lg transition-all duration-200 border cursor-pointer ${
                    isShowingPattern
                      ? 'bg-gradient-to-br from-indigo-500 to-purple-600 border-indigo-300 text-white shadow-[0_0_20px_rgba(99,102,241,0.6)] scale-98 animate-pulse'
                      : userStatus === 'correct'
                      ? 'bg-emerald-600 border-emerald-400 text-white shadow-[0_0_15px_rgba(16,185,129,0.5)]'
                      : userStatus === 'wrong'
                      ? 'bg-rose-600 border-rose-400 text-white shadow-[0_0_15px_rgba(244,63,94,0.5)]'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700 active:scale-95'
                  }`}
                >
                  {isShowingPattern && (
                    <span className="text-xl font-black drop-shadow-md">
                      {seqItem.sequenceIndex + 1}
                    </span>
                  )}
                  {userStatus === 'correct' && <CheckCircle2 className="w-7 h-7 text-white animate-scale-in" />}
                  {userStatus === 'wrong' && <XCircle className="w-7 h-7 text-white animate-scale-in" />}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="w-full max-w-lg text-center py-2 text-xs font-semibold text-slate-400">
        {phase === 'show'
          ? 'จำลำดับตัวเลขบนช่องที่เรืองแสง...'
          : phase === 'recall'
          ? 'แตะเลือกช่องตามลำดับ 1, 2, 3... ให้ถูกต้อง!'
          : 'พัฒนาความจำเชิงพื้นที่ (Spatial Recall) กับเพื่อนๆ'}
      </div>
    </div>
  );
};
