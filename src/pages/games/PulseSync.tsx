import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import {
  generateBeatSequence,
  validateHitTiming,
  PulseSyncRound,
  BeatItem,
  TimingRating,
} from '../../games/pulsesync/pulseSyncEngine';
import { Trophy, Timer, RefreshCw, Activity, Zap, Target, Sparkles } from 'lucide-react';

export const PulseSync: React.FC = () => {
  const navigate = useNavigate();
  const { room } = useRoomStore();

  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'playing' | 'final_burst' | 'finished'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [roundData, setRoundData] = useState<PulseSyncRound | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(60);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [perfectCount, setPerfectCount] = useState(0);
  const [hitFeedback, setHitFeedback] = useState<{ rating: TimingRating; text: string; id: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const roundStartTimeRef = useRef<number>(0);
  const processedBeatsRef = useRef<Set<string>>(new Set());

  const startRound = (rNum: number) => {
    const seed = room?.roomId || `ps_seed_${Date.now()}`;
    const data = generateBeatSequence(seed, rNum);
    setRoundData(data);
    setTimeRemaining(data.durationSec);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setPerfectCount(0);
    setHitFeedback(null);
    processedBeatsRef.current.clear();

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
          setPhase('playing');
          roundStartTimeRef.current = performance.now();
          sound.playSuccess();
          return 0;
        }
        sound.playClick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Match Playing Timer
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'final_burst') return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase('finished');
          sound.playSuccess();
          return 0;
        }
        if (prev === 11) {
          setPhase('final_burst');
          sound.playClick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase]);

  // Tap / Key Hit Handler
  const handleHit = () => {
    if ((phase !== 'playing' && phase !== 'final_burst') || !roundData) return;

    const now = performance.now();
    const elapsedMs = now - roundStartTimeRef.current;

    // Find nearest unhit beat within good window (200ms)
    let nearestBeat: BeatItem | null = null;
    let minDelta = 99999;

    roundData.beats.forEach((b) => {
      if (processedBeatsRef.current.has(b.id)) return;
      const delta = Math.abs(elapsedMs - b.targetOffsetMs);
      if (delta < minDelta && delta <= 250) {
        minDelta = delta;
        nearestBeat = b;
      }
    });

    if (nearestBeat) {
      const b = nearestBeat as BeatItem;
      processedBeatsRef.current.add(b.id);
      const res = validateHitTiming(elapsedMs, b.targetOffsetMs, combo);

      if (res.rating === 'PERFECT') {
        sound.playSuccess();
        setScore((s) => s + res.scoreAwarded);
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
        setPerfectCount((p) => p + 1);
        setHitFeedback({ rating: 'PERFECT', text: `🎯 PERFECT! (+${res.scoreAwarded})`, id: Date.now() });
      } else if (res.rating === 'GREAT') {
        sound.playClick();
        setScore((s) => s + res.scoreAwarded);
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
        setHitFeedback({ rating: 'GREAT', text: `✅ GREAT! (+${res.scoreAwarded})`, id: Date.now() });
      } else if (res.rating === 'GOOD') {
        sound.playClick();
        setScore((s) => s + res.scoreAwarded);
        setCombo((c) => {
          const next = c + 1;
          setMaxCombo((m) => Math.max(m, next));
          return next;
        });
        setHitFeedback({ rating: 'GOOD', text: `👍 GOOD! (+${res.scoreAwarded})`, id: Date.now() });
      }
    } else {
      // Miss penalty on random spam
      setCombo(0);
      sound.playError();
      setHitFeedback({ rating: 'MISS', text: `⚠️ MISS!`, id: Date.now() });
    }

    setTimeout(() => setHitFeedback(null), 800);
  };

  // Keyboard input listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleHit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, roundData, combo]);

  // Main 60 FPS Render Loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      lastTime = currentTime;
      const elapsedMs = currentTime - roundStartTimeRef.current;

      const canvas = canvasRef.current;
      if (canvas && roundData) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const targetX = w * 0.2; // Target line at 20% width

          // 1. Draw Target Line & Zone
          const isFinalBurst = phase === 'final_burst';
          const pulseGlow = isFinalBurst ? 10 + Math.sin(currentTime * 0.01) * 8 : 4;

          ctx.save();
          ctx.strokeStyle = isFinalBurst ? 'rgba(239, 68, 68, 0.9)' : 'rgba(56, 189, 248, 0.8)';
          ctx.shadowColor = isFinalBurst ? '#ef4444' : '#38bdf8';
          ctx.shadowBlur = pulseGlow;
          ctx.lineWidth = isFinalBurst ? 4 : 3;
          ctx.beginPath();
          ctx.moveTo(targetX, 0);
          ctx.lineTo(targetX, h);
          ctx.stroke();

          // Target Circle in middle
          ctx.beginPath();
          ctx.arc(targetX, h / 2, isFinalBurst ? 32 + Math.sin(currentTime * 0.01) * 3 : 28, 0, Math.PI * 2);
          ctx.fillStyle = isFinalBurst ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.2)';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();

          // 2. Draw 4 Rhythm Lanes
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.lineWidth = 1;
          for (let l = 1; l < 4; l++) {
            ctx.beginPath();
            ctx.moveTo(0, (h / 4) * l);
            ctx.lineTo(w, (h / 4) * l);
            ctx.stroke();
          }

          // 3. Draw Approaching Beats
          const speedPxPerMs = w / 2000; // 2.0s travel across screen

          roundData.beats.forEach((beat) => {
            const timeUntilTarget = beat.targetOffsetMs - elapsedMs;

            // Only render beats within -300ms to +2000ms window
            if (timeUntilTarget >= -300 && timeUntilTarget <= 2000) {
              const bx = targetX + timeUntilTarget * speedPxPerMs;
              const by = (beat.lane + 0.5) * (h / 4);
              const isHit = processedBeatsRef.current.has(beat.id);

              if (!isHit) {
                ctx.beginPath();
                ctx.arc(bx, by, 14, 0, Math.PI * 2);
                ctx.fillStyle =
                  beat.type === 'sync_beat'
                    ? '#eab308'
                    : beat.type === 'triple'
                    ? '#ec4899'
                    : '#38bdf8';
                ctx.fill();
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
              }
            }
          });
        }
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [phase, roundData]);

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none touch-none">
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-300">
          <Activity className="w-5 h-5 text-cyan-400" />
          <span>รอบที่ {roundNumber}</span>
        </div>

        {/* Combo Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-black text-amber-400">
          <Zap className="w-3.5 h-3.5" />
          <span>COMBO x{combo}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 font-mono font-bold px-3 py-1 rounded-lg border transition-colors ${
            timeRemaining <= 10
              ? 'text-red-400 bg-red-500/10 border-red-500/30 animate-pulse'
              : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
          }`}
        >
          <Timer className="w-4 h-4" />
          <span>{timeRemaining}s</span>
        </div>
      </div>

      {/* Score & Multiplier HUD */}
      <div className="flex items-center justify-between w-full max-w-lg px-2 my-1">
        <div className="text-xl font-mono font-black text-white">
          คะแนน: <span className="text-cyan-400">{score}</span>
        </div>
        <div className="text-xs font-bold text-slate-400">
          Perfect: <span className="text-emerald-400">{perfectCount}</span>
        </div>
      </div>

      {/* Main Rhythm Grid Canvas Arena */}
      <div className="relative w-full max-w-lg aspect-[16/9] bg-slate-900 border-4 border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-auto">
        <canvas ref={canvasRef} width={480} height={270} className="w-full h-full" />

        {/* Hit Timing Feedback Toast */}
        {hitFeedback && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-black text-sm shadow-2xl animate-bounce backdrop-blur-md">
            <span>{hitFeedback.text}</span>
          </div>
        )}

        {/* Final Burst Overlay Banner */}
        {phase === 'final_burst' && (
          <div className="absolute top-12 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-red-600/90 text-white font-black text-xs shadow-xl animate-pulse">
            ⚡ FINAL BURST! ACCELERATED BEATS!
          </div>
        )}

        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-cyan-400 via-blue-400 to-indigo-500 animate-bounce">
              {countdown > 0 ? countdown : 'PULSE!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">กด Space หรือแตะเมื่อคลื่นตรงกับเป้าหมาย!</p>
          </div>
        )}

        {/* Finished Overlay */}
        {phase === 'finished' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 text-center animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">ยอดเยี่ยม!</h2>
            <div className="text-3xl font-mono font-black text-cyan-400 my-2">{score} คะแนน</div>
            <div className="text-xs text-slate-300 mb-6">
              Max Combo: {maxCombo}x | Perfect: {perfectCount} ครั้ง
            </div>

            <div className="flex gap-3 w-full max-w-xs">
              <button
                onClick={() => {
                  setRoundNumber((r) => r + 1);
                  startRound(roundNumber + 1);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                รอบถัดไป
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
      </div>

      {/* Big Tap Target Button (Mobile / Tablet / PC Click) */}
      <div className="w-full max-w-lg flex flex-col items-center pb-2">
        <button
          onClick={handleHit}
          className="w-full py-5 bg-gradient-to-r from-cyan-500 to-blue-600 active:from-cyan-400 active:to-blue-500 text-slate-950 font-black text-lg rounded-2xl shadow-2xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          <Target className="w-6 h-6" />
          <span>TAP PULSE (SPACE)</span>
        </button>
      </div>
    </div>
  );
};
