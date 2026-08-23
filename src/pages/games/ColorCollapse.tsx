import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import {
  generateColorCollapseRound,
  ColorCollapseRound,
  COLOR_CONFIG,
  GridColor,
} from '../../games/colorcollapse/colorCollapseEngine';
import { Trophy, Timer, RefreshCw, Zap, ShieldCheck, AlertCircle } from 'lucide-react';

export const ColorCollapse: React.FC = () => {
  const navigate = useNavigate();
  const { room } = useRoomStore();

  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'color_reveal' | 'moving' | 'collapse' | 'resolve' | 'game_over'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [currentRoundData, setCurrentRoundData] = useState<ColorCollapseRound | null>(null);
  const [isAlive, setIsAlive] = useState(true);
  const [roundsSurvived, setRoundsSurvived] = useState(0);
  const [clutchToast, setClutchToast] = useState<string | null>(null);
  const [moveTimeRemaining, setMoveTimeRemaining] = useState(1.0); // 0..1

  // Local player physics state (0..100 coords)
  const [playerX, setPlayerX] = useState(50);
  const [playerY, setPlayerY] = useState(50);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const animationFrameRef = useRef<number | null>(null);
  const joystickRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const roundStartTimeRef = useRef<number>(0);
  const lastTileIndexRef = useRef<number>(5);

  // Initialize or start next round
  const startRound = (rNum: number) => {
    const seed = room?.roomId || `cc_seed_${Date.now()}`;
    const roundData = generateColorCollapseRound(seed, rNum);
    setCurrentRoundData(roundData);
    setPhase('countdown');
    setCountdown(3);
    setMoveTimeRemaining(1.0);
  };

  // Initial mount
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
          setPhase('color_reveal');
          sound.playSuccess();
          return 0;
        }
        sound.playClick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Color Reveal -> Moving phase transition
  useEffect(() => {
    if (phase !== 'color_reveal' || !currentRoundData) return;

    const timer = setTimeout(() => {
      setPhase('moving');
      roundStartTimeRef.current = performance.now();
    }, currentRoundData.revealDurationMs);

    return () => clearTimeout(timer);
  }, [phase, currentRoundData]);

  // Moving -> Collapse -> Resolve pipeline
  useEffect(() => {
    if (phase !== 'moving' || !currentRoundData) return;

    const moveDuration = currentRoundData.moveDurationMs;
    const interval = setInterval(() => {
      const elapsed = performance.now() - roundStartTimeRef.current;
      const progress = Math.max(0, 1 - elapsed / moveDuration);
      setMoveTimeRemaining(progress);

      if (elapsed >= moveDuration) {
        clearInterval(interval);
        setPhase('collapse');
        sound.playError(); // collapse sound
      }
    }, 50);

    return () => clearInterval(interval);
  }, [phase, currentRoundData]);

  // Collapse duration -> Check player tile
  useEffect(() => {
    if (phase !== 'collapse' || !currentRoundData) return;

    const timer = setTimeout(() => {
      // Calculate which tile player is standing on (4x4 grid: col 0..3, row 0..3)
      const col = Math.max(0, Math.min(3, Math.floor(playerX / 25)));
      const row = Math.max(0, Math.min(3, Math.floor(playerY / 25)));
      const tileIndex = row * 4 + col;
      const tile = currentRoundData.tiles[tileIndex];

      if (tile && tile.color === currentRoundData.safeColor) {
        // Player survived!
        setRoundsSurvived((s) => s + 1);
        sound.playSuccess();

        // Check if player entered safe tile at last 300ms
        if (lastTileIndexRef.current !== tileIndex) {
          setClutchToast('CLUTCH ESCAPE! ⚡');
          setTimeout(() => setClutchToast(null), 1500);
        }

        setPhase('resolve');
        setTimeout(() => {
          setRoundNumber((r) => r + 1);
          startRound(roundNumber + 1);
        }, 1200);
      } else {
        // Player eliminated!
        setIsAlive(false);
        setPhase('game_over');
        sound.playError();
      }
    }, currentRoundData.collapseDurationMs);

    return () => clearTimeout(timer);
  }, [phase, currentRoundData, playerX, playerY, roundNumber]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Main 60 FPS Physics & Render Loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const dt = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      // 1. Move Player
      let dx = 0;
      let dy = 0;
      if (keysRef.current['w'] || keysRef.current['arrowup']) dy -= 1;
      if (keysRef.current['s'] || keysRef.current['arrowdown']) dy += 1;
      if (keysRef.current['a'] || keysRef.current['arrowleft']) dx -= 1;
      if (keysRef.current['d'] || keysRef.current['arrowright']) dx += 1;

      if (joystickRef.current.active) {
        dx = joystickRef.current.x;
        dy = joystickRef.current.y;
      }

      if (dx !== 0 && dy !== 0 && !joystickRef.current.active) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      const speed = 55; // Units per second
      if (isAlive && (phase === 'moving' || phase === 'color_reveal' || phase === 'countdown')) {
        setPlayerX((px) => Math.max(4, Math.min(96, px + dx * speed * dt)));
        setPlayerY((py) => Math.max(4, Math.min(96, py + dy * speed * dt)));

        const currentTileCol = Math.max(0, Math.min(3, Math.floor(playerX / 25)));
        const currentTileRow = Math.max(0, Math.min(3, Math.floor(playerY / 25)));
        lastTileIndexRef.current = currentTileRow * 4 + currentTileCol;
      }

      // 2. Render Canvas Grid
      const canvas = canvasRef.current;
      if (canvas && currentRoundData) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const tileSize = w / 4;

          // Draw 4x4 Grid Tiles
          currentRoundData.tiles.forEach((tile) => {
            const tx = tile.col * tileSize;
            const ty = tile.row * tileSize;
            const isUnsafeCollapsing = phase === 'collapse' && tile.color !== currentRoundData.safeColor;

            if (!isUnsafeCollapsing) {
              ctx.fillStyle = COLOR_CONFIG[tile.color].hex;
              ctx.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);

              // Subtle inner border
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
              ctx.lineWidth = 2;
              ctx.strokeRect(tx + 4, ty + 4, tileSize - 8, tileSize - 8);

              // Draw accessibility symbol (Color-blind safe)
              ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
              ctx.font = `bold ${Math.floor(tileSize * 0.35)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(COLOR_CONFIG[tile.color].symbol, tx + tileSize / 2, ty + tileSize / 2);
            } else {
              // Collapsing void tile
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(tx + 2, ty + 2, tileSize - 4, tileSize - 4);
            }
          });

          // Draw Local Player
          if (isAlive) {
            const px = (playerX / 100) * w;
            const py = (playerY / 100) * h;

            // Player Glow
            ctx.beginPath();
            ctx.arc(px, py, 14, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fill();

            // Player Body
            ctx.beginPath();
            ctx.arc(px, py, 9, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [phase, isAlive, playerX, playerY, currentRoundData]);

  // Touch joystick handler for Mobile/Tablet
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = (touch.clientX - centerX) / (rect.width / 2);
    const dy = (touch.clientY - centerY) / (rect.height / 2);
    const dist = Math.hypot(dx, dy);

    if (dist > 0.1) {
      joystickRef.current = {
        x: Math.max(-1, Math.min(1, dx / Math.max(1, dist))),
        y: Math.max(-1, Math.min(1, dy / Math.max(1, dist))),
        active: true,
      };
    }
  };

  const handleTouchEnd = () => {
    joystickRef.current = { x: 0, y: 0, active: false };
  };

  const safeColorInfo = currentRoundData ? COLOR_CONFIG[currentRoundData.safeColor] : null;

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none touch-none">
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-300">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <span>รอบที่ {roundNumber}</span>
        </div>

        {/* Target Safe Color Badge */}
        {safeColorInfo && phase !== 'countdown' && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-800 border border-slate-700">
            <span className="text-xs font-bold text-slate-400">สีปลอดภัย:</span>
            <div className={`w-4 h-4 rounded-full ${safeColorInfo.bgClass} shadow-md animate-pulse`} />
            <span className="text-xs font-black text-white">{safeColorInfo.name}</span>
          </div>
        )}

        <div className="flex items-center gap-2 font-mono font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
          <Timer className="w-4 h-4" />
          <span>{roundsSurvived} รอบ</span>
        </div>
      </div>

      {/* Move Timer Progress Bar */}
      {phase === 'moving' && (
        <div className="w-full max-w-lg bg-slate-800 rounded-full h-2.5 overflow-hidden my-2 border border-slate-700 shadow-inner">
          <div
            className={`h-full transition-all duration-75 ${
              moveTimeRemaining > 0.4 ? 'bg-emerald-500' : moveTimeRemaining > 0.2 ? 'bg-amber-500' : 'bg-red-500 animate-pulse'
            }`}
            style={{ width: `${moveTimeRemaining * 100}%` }}
          />
        </div>
      )}

      {/* Main 4x4 Grid Arena */}
      <div className="relative w-full max-w-lg aspect-square bg-slate-900 border-4 border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-auto">
        <canvas ref={canvasRef} width={400} height={400} className="w-full h-full" />

        {/* Clutch Toast */}
        {clutchToast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2 rounded-2xl bg-amber-500 text-slate-950 font-black text-sm shadow-2xl animate-bounce backdrop-blur-md">
            <Zap className="w-4 h-4 fill-slate-950" />
            <span>{clutchToast}</span>
          </div>
        )}

        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-400 to-red-500 animate-bounce">
              {countdown > 0 ? countdown : 'GO!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">เตรียมวิ่งเข้าสีปลอดภัย!</p>
          </div>
        )}

        {/* Color Reveal Banner */}
        {phase === 'color_reveal' && safeColorInfo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/70 backdrop-blur-sm p-6 text-center animate-fade-in">
            <div className={`w-20 h-20 rounded-3xl ${safeColorInfo.bgClass} shadow-2xl mb-4 animate-pulse flex items-center justify-center border-4 border-white/40`}>
              <span className="text-3xl font-black">!</span>
            </div>
            <h2 className="text-3xl font-black text-white">{safeColorInfo.name} ปลอดภัย!</h2>
            <p className="text-sm font-semibold text-slate-300 mt-2">รีบวิ่งไปยืนบนช่องสีนี้ก่อนเวลาหมด</p>
          </div>
        )}

        {/* Game Over Overlay */}
        {phase === 'game_over' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 text-center animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">คุณรอดชีวิตได้</h2>
            <div className="text-4xl font-mono font-black text-amber-400 my-2">{roundsSurvived} รอบ</div>
            <p className="text-xs text-slate-400 mb-6">คะแนนของคุณ: {roundsSurvived * 50} XP</p>

            <div className="flex gap-3 w-full max-w-xs">
              <button
                onClick={() => {
                  setIsAlive(true);
                  setRoundNumber(1);
                  setRoundsSurvived(0);
                  startRound(1);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl font-bold text-sm shadow-lg active:scale-95 transition-all cursor-pointer"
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
      </div>

      {/* Touch Joystick on Mobile / Tablet */}
      <div className="w-full max-w-lg flex items-center justify-between pb-2">
        <div
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-24 h-24 rounded-full bg-slate-900/60 border-2 border-slate-800 flex items-center justify-center mx-auto sm:hidden active:border-blue-500 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-blue-500/50 shadow-inner" />
        </div>
      </div>
    </div>
  );
};
