import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import {
  generateSketchTarget,
  evaluateSketchMatch,
  SketchBlueprint,
  DrawingStroke,
  MatchScoreResult,
  BLUEPRINT_PALETTE,
} from '../../games/signalsketch/signalSketchEngine';
import { Trophy, Timer, RefreshCw, Pencil, Undo, Trash2, Send, Eye, CheckCircle2, Sparkles, Users } from 'lucide-react';

export const SignalSketch: React.FC = () => {
  const navigate = useNavigate();
  const { room, playerId } = useRoomStore();

  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'blueprint' | 'drawing' | 'compare' | 'finished'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [target, setTarget] = useState<SketchBlueprint | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(35);

  const [selectedColor, setSelectedColor] = useState(BLUEPRINT_PALETTE[0]);
  const [brushSize, setBrushSize] = useState(4);
  const [strokes, setStrokes] = useState<DrawingStroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<DrawingStroke | null>(null);

  const [matchResult, setMatchResult] = useState<MatchScoreResult | null>(null);
  const [teamScore, setTeamScore] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentPid = playerId || 'player_me';
  const totalRounds = 5;

  const startRound = (rNum: number) => {
    const seed = room?.roomId || `ss_seed_${Date.now()}`;
    const newTarget = generateSketchTarget(seed, rNum);
    setTarget(newTarget);
    setStrokes([]);
    setCurrentStroke(null);
    setMatchResult(null);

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
          setPhase('blueprint');
          setTimeRemaining(target?.displayDurationSec || 6);
          sound.playSuccess();
          return 0;
        }
        sound.playClick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, target]);

  // Blueprint view timer
  useEffect(() => {
    if (phase !== 'blueprint' || !target) return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase('drawing');
          setTimeRemaining(target.drawingDurationSec);
          sound.playClick();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, target]);

  // Drawing phase timer
  useEffect(() => {
    if (phase !== 'drawing') return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitDrawing();
          return 0;
        }
        if (prev <= 5) {
          sound.playClick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, strokes, target]);

  const handleSubmitDrawing = () => {
    if (!target) return;
    const contributors = new Set(strokes.map((s) => s.playerId)).size || 1;
    const res = evaluateSketchMatch(target, strokes, contributors);
    setMatchResult(res);
    setTeamScore((s) => s + res.totalScore);
    setPhase('compare');
    sound.playSuccess();
  };

  // Canvas Drawing Pointer Handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'drawing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const newStroke: DrawingStroke = {
      id: `stroke_${Date.now()}_${Math.random()}`,
      playerId: currentPid,
      color: selectedColor,
      size: brushSize,
      points: [{ x, y }],
      timestamp: Date.now(),
    };

    setCurrentStroke(newStroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStroke || phase !== 'drawing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    setCurrentStroke((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        points: [...prev.points, { x, y }],
      };
    });
  };

  const handlePointerUp = () => {
    if (currentStroke) {
      setStrokes((prev) => [...prev, currentStroke]);
      setCurrentStroke(null);
    }
  };

  // Undo own stroke
  const handleUndo = () => {
    const lastOwnIndex = [...strokes].reverse().findIndex((s) => s.playerId === currentPid);
    if (lastOwnIndex !== -1) {
      const targetIndex = strokes.length - 1 - lastOwnIndex;
      setStrokes((prev) => prev.filter((_, idx) => idx !== targetIndex));
      sound.playClick();
    }
  };

  // Clear all own strokes
  const handleClear = () => {
    setStrokes((prev) => prev.filter((s) => s.playerId !== currentPid));
    sound.playClick();
  };

  // Render Strokes on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const allStrokes = currentStroke ? [...strokes, currentStroke] : strokes;

    allStrokes.forEach((stroke) => {
      if (stroke.points.length < 2) return;
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h);

      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h);
      }
      ctx.stroke();
    });
  }, [strokes, currentStroke]);

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none touch-none">
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-300">
          <Pencil className="w-5 h-5 text-pink-400" />
          <span>รอบที่ {roundNumber}/{totalRounds}</span>
        </div>

        {/* Phase Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-black text-pink-300">
          <span>
            {phase === 'countdown'
              ? '⏳ เตรียมตัว'
              : phase === 'blueprint'
              ? '📐 ดูพิมพ์เขียว'
              : phase === 'drawing'
              ? '✏️ กำลังวาด'
              : phase === 'compare'
              ? '🎯 ตรวจสอบผล'
              : '🏆 จบเกม'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 font-mono font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
          <Timer className="w-4 h-4" />
          <span>{timeRemaining}s</span>
        </div>
      </div>

      {/* Score HUD */}
      <div className="flex items-center justify-between w-full max-w-lg px-2 my-1">
        <div className="text-xl font-mono font-black text-white">
          คะแนนทีม: <span className="text-pink-400">{teamScore}</span>
        </div>
        <div className="text-xs font-bold text-slate-400 flex items-center gap-1">
          <Users className="w-3.5 h-3.5 text-indigo-400" />
          <span>เส้นวาด: {strokes.length}</span>
        </div>
      </div>

      {/* Main Drawing & Blueprint Arena */}
      <div className="relative w-full max-w-lg aspect-square bg-slate-900 border-4 border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center my-auto">
        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-pink-400 via-purple-400 to-indigo-500 animate-bounce">
              {countdown > 0 ? countdown : 'SKETCH!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">เตรียมจดจำรูปทรงและตำแหน่งในพิมพ์เขียว!</p>
          </div>
        )}

        {/* Blueprint View Phase */}
        {phase === 'blueprint' && target && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950 p-6 text-center animate-fade-in">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 mb-2">
              <Eye className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold uppercase text-pink-400">เป้าหมายพิมพ์เขียว (Target Blueprint)</span>
            <h3 className="text-lg font-black text-white my-1">{target.title}</h3>

            {/* Visual Blueprint Target Renderer */}
            <div className="relative w-48 h-48 bg-slate-900 border-2 border-dashed border-pink-500/40 rounded-2xl my-3 overflow-hidden shadow-inner">
              {target.shapes.map((s) => (
                <div
                  key={s.id}
                  className="absolute rounded-lg border-2 border-white/80 shadow-md flex items-center justify-center font-bold text-[10px]"
                  style={{
                    left: `${s.x * 100}%`,
                    top: `${s.y * 100}%`,
                    width: `${s.size * 100}%`,
                    height: `${s.size * 100}%`,
                    backgroundColor: s.color,
                    transform: `translate(-50%, -50%) rotate(${s.rotationDeg}deg)`,
                  }}
                >
                  {s.shape.slice(0, 3).toUpperCase()}
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-400">จดจำตำแหน่งและรูปร่างเพื่อช่วยกันวาดให้ตรงเป้าหมาย!</p>
          </div>
        )}

        {/* Compare / Result Phase Overlay */}
        {phase === 'compare' && matchResult && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md p-6 text-center animate-fade-in">
            <CheckCircle2 className="w-14 h-14 text-emerald-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">ความแม่นยำของทีม</h2>
            <div className="text-4xl font-mono font-black text-emerald-400 my-2">{matchResult.matchScore}%</div>
            <div className="text-xs text-slate-300 mb-4">
              คะแนนที่ได้รับ: +{matchResult.totalScore} คะแนน (Co-op Bonus: +{matchResult.coopBonus})
            </div>

            <button
              onClick={() => {
                if (roundNumber >= totalRounds) {
                  setPhase('finished');
                } else {
                  setRoundNumber((r) => r + 1);
                  startRound(roundNumber + 1);
                }
              }}
              className="py-3 px-6 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 rounded-xl font-bold text-sm shadow-lg active:scale-95 transition-all cursor-pointer"
            >
              {roundNumber >= totalRounds ? 'ดูสรุปผลการเล่น' : 'รอบถัดไป'}
            </button>
          </div>
        )}

        {/* Finished Overlay */}
        {phase === 'finished' && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md p-6 text-center animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">จบเกม Signal Sketch</h2>
            <div className="text-4xl font-mono font-black text-pink-400 my-2">{teamScore} คะแนน</div>
            <div className="text-xs text-slate-300 mb-6">
              ความร่วมมือระดับยอดเยี่ยม! ร่วมกันวาดครบ {totalRounds} รอบ
            </div>

            <div className="flex gap-3 w-full max-w-xs">
              <button
                onClick={() => {
                  setRoundNumber(1);
                  setTeamScore(0);
                  startRound(1);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer"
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

        {/* HTML5 Drawing Canvas */}
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-full cursor-crosshair touch-none"
        />
      </div>

      {/* Drawing Toolbar Controls */}
      {phase === 'drawing' && (
        <div className="w-full max-w-lg flex flex-col gap-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-3 shadow-xl">
          {/* Colors & Brush Size */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {BLUEPRINT_PALETTE.map((c) => (
                <button
                  key={c}
                  onClick={() => setSelectedColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    selectedColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            {/* Brush Width Selector & Live Preview */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-2 py-1 rounded-xl border border-slate-700">
              {[2, 4, 8].map((size) => (
                <button
                  key={size}
                  onClick={() => setBrushSize(size)}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                    brushSize === size ? 'bg-indigo-600 text-white' : 'hover:bg-slate-700 text-slate-400'
                  }`}
                  title={`ขนาดแปรง ${size}px`}
                >
                  <div
                    className="rounded-full"
                    style={{
                      width: `${size + 2}px`,
                      height: `${size + 2}px`,
                      backgroundColor: selectedColor,
                    }}
                  />
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleUndo}
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 border border-slate-700 cursor-pointer"
                title="ย้อนกลับ (Undo)"
              >
                <Undo className="w-4 h-4" />
              </button>
              <button
                onClick={handleClear}
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-rose-400 border border-slate-700 cursor-pointer"
                title="ล้างภาพวาด (Clear)"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmitDrawing}
            className="w-full py-3 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 rounded-xl font-bold text-sm shadow-lg active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            <span>ส่งผลงานภาพวาด (Submit)</span>
          </button>
        </div>
      )}
    </div>
  );
};
