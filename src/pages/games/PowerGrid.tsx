import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import {
  generatePowerGridRound,
  PowerGridRound,
  GridNode,
} from '../../games/powergrid/powerGridEngine';
import { Trophy, Timer, RefreshCw, Zap, Users, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const PowerGrid: React.FC = () => {
  const navigate = useNavigate();
  const { room } = useRoomStore();

  const [roundNumber, setRoundNumber] = useState(1);
  const [phase, setPhase] = useState<'countdown' | 'playing' | 'completed' | 'failed'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [roundData, setRoundData] = useState<PowerGridRound | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(75);
  const [poweredCount, setPoweredCount] = useState(1);
  const [nearbyNode, setNearbyNode] = useState<GridNode | null>(null);
  const [overloadNodeId, setOverloadNodeId] = useState<string | null>(null);
  const [interactionToast, setInteractionToast] = useState<string | null>(null);

  // Local player physics state (0..100 coords)
  const [playerX, setPlayerX] = useState(50);
  const [playerY, setPlayerY] = useState(50);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const animationFrameRef = useRef<number | null>(null);
  const joystickRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const nodeStatesRef = useRef<{ [id: string]: { isPowered: boolean; isOverloaded?: boolean; charge: number } }>({});

  const startRound = (rNum: number) => {
    const seed = room?.roomId || `pg_seed_${Date.now()}`;
    const data = generatePowerGridRound(seed, rNum);
    setRoundData(data);
    setTimeRemaining(data.timeLimitSec);
    setPoweredCount(1);
    setOverloadNodeId(null);
    setInteractionToast(null);

    nodeStatesRef.current = {};
    data.nodes.forEach((n) => {
      nodeStatesRef.current[n.id] = {
        isPowered: n.isPowered,
        isOverloaded: false,
        charge: n.isPowered ? 100 : 0,
      };
    });

    setPhase('countdown');
    setCountdown(3);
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
          setPhase('playing');
          sound.playSuccess();
          return 0;
        }
        sound.playClick();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // Playing timer
  useEffect(() => {
    if (phase !== 'playing') return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setPhase('failed');
          sound.playError();
          return 0;
        }
        if (prev <= 20) {
          sound.playClick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.key.toLowerCase() === 'e' && phase === 'playing') {
        handleInteract();
      }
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
  }, [phase, nearbyNode]);

  // Node interaction handler
  const handleInteract = () => {
    if (!nearbyNode || !roundData) return;

    const current = nodeStatesRef.current[nearbyNode.id];
    if (!current) return;

    if (current.isOverloaded) {
      current.isOverloaded = false;
      setOverloadNodeId(null);
      sound.playSuccess();
      setInteractionToast('STABILIZED! 🛠️');
      setTimeout(() => setInteractionToast(null), 1500);
      return;
    }

    if (!current.isPowered) {
      current.isPowered = true;
      current.charge = 100;
      sound.playSuccess();

      // Check for overload event (18% chance)
      if (Math.random() < 0.18) {
        current.isOverloaded = true;
        setOverloadNodeId(nearbyNode.id);
        sound.playError();
        setInteractionToast('⚠️ OVERLOAD DETECTED! STABILIZE IT!');
      } else {
        setInteractionToast(`NODE ACTIVATED! ⚡ (+100 XP)`);
        setTimeout(() => setInteractionToast(null), 1500);
      }

      // Count powered nodes
      const powered = Object.values(nodeStatesRef.current).filter((n) => n.isPowered).length;
      setPoweredCount(powered);

      if (powered >= roundData.targetPoweredCount) {
        setPhase('completed');
        sound.playSuccess();
      }
    }
  };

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

      const speed = 50;
      if (phase === 'playing') {
        setPlayerX((px) => Math.max(5, Math.min(95, px + dx * speed * dt)));
        setPlayerY((py) => Math.max(5, Math.min(95, py + dy * speed * dt)));
      }

      // Check proximity to nodes (8x8 grid: tile center = (col + 0.5) * 12.5)
      let foundNode: GridNode | null = null;
      if (roundData) {
        roundData.nodes.forEach((n) => {
          const nx = (n.x + 0.5) * 12.5;
          const ny = (n.y + 0.5) * 12.5;
          const dist = Math.hypot(playerX - nx, playerY - ny);
          if (dist < 8.5) {
            foundNode = n;
          }
        });
      }
      setNearbyNode(foundNode);

      // 2. Render Canvas Grid
      const canvas = canvasRef.current;
      if (canvas && roundData) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const cellSize = w / 8;

          // Draw 8x8 Grid Lines
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.12)';
          ctx.lineWidth = 1;
          for (let i = 0; i <= 8; i++) {
            ctx.beginPath();
            ctx.moveTo(i * cellSize, 0);
            ctx.lineTo(i * cellSize, h);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * cellSize);
            ctx.lineTo(w, i * cellSize);
            ctx.stroke();
          }

          // Draw Energy Connections (Beams)
          roundData.connections.forEach((conn) => {
            const fromNode = roundData.nodes.find((n) => n.id === conn.from);
            const toNode = roundData.nodes.find((n) => n.id === conn.to);
            if (fromNode && toNode) {
              const fx = (fromNode.x + 0.5) * cellSize;
              const fy = (fromNode.y + 0.5) * cellSize;
              const tx = (toNode.x + 0.5) * cellSize;
              const ty = (toNode.y + 0.5) * cellSize;

              const isPowered =
                nodeStatesRef.current[fromNode.id]?.isPowered &&
                nodeStatesRef.current[toNode.id]?.isPowered;

              ctx.beginPath();
              ctx.moveTo(fx, fy);
              ctx.lineTo(tx, ty);
              ctx.strokeStyle = isPowered ? 'rgba(56, 189, 248, 0.8)' : 'rgba(255, 255, 255, 0.08)';
              ctx.lineWidth = isPowered ? 3 : 1.5;
              ctx.stroke();
            }
          });

          // Draw Nodes
          roundData.nodes.forEach((n) => {
            const nx = (n.x + 0.5) * cellSize;
            const ny = (n.y + 0.5) * cellSize;
            const state = nodeStatesRef.current[n.id];
            const isPowered = state?.isPowered;
            const isOverloaded = state?.isOverloaded;

            // Interaction Aura
            if (isPowered) {
              ctx.beginPath();
              ctx.arc(nx, ny, cellSize * 0.45, 0, Math.PI * 2);
              ctx.fillStyle = isOverloaded ? 'rgba(239, 68, 68, 0.3)' : 'rgba(56, 189, 248, 0.25)';
              ctx.fill();
            }

            // Node Circle
            ctx.beginPath();
            ctx.arc(nx, ny, cellSize * 0.32, 0, Math.PI * 2);
            ctx.fillStyle = isOverloaded
              ? '#ef4444'
              : isPowered
              ? '#38bdf8'
              : n.type === 'power_core'
              ? '#a855f7'
              : n.type === 'relay'
              ? '#f59e0b'
              : '#334155';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Node Icon Symbol
            ctx.fillStyle = '#ffffff';
            ctx.font = `bold ${Math.floor(cellSize * 0.3)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const icon =
              n.type === 'generator'
                ? '⚡'
                : n.type === 'relay'
                ? '🔌'
                : n.type === 'power_core'
                ? '⚛️'
                : '🎯';
            ctx.fillText(icon, nx, ny);
          });

          // Draw Local Player
          const px = (playerX / 100) * w;
          const py = (playerY / 100) * h;

          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.4)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fillStyle = '#a855f7';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [phase, playerX, playerY, roundData]);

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

  return (
    <div className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none touch-none">
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-300">
          <Zap className="w-5 h-5 text-cyan-400" />
          <span>รอบที่ {roundNumber}</span>
        </div>

        {/* Team Power Progress Bar */}
        {roundData && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400">⚡ จ่ายไฟ:</span>
            <div className="w-24 bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
                style={{
                  width: `${(poweredCount / roundData.targetPoweredCount) * 100}%`,
                }}
              />
            </div>
            <span className="text-xs font-black text-cyan-300">
              {poweredCount}/{roundData.targetPoweredCount}
            </span>
          </div>
        )}

        <div
          className={`flex items-center gap-1.5 font-mono font-bold px-3 py-1 rounded-lg border transition-colors ${
            timeRemaining <= 20
              ? 'text-red-400 bg-red-500/10 border-red-500/30 animate-pulse'
              : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
          }`}
        >
          <Timer className="w-4 h-4" />
          <span>{timeRemaining}s</span>
        </div>
      </div>

      {/* Main 8x8 Grid Arena */}
      <div className="relative w-full max-w-lg aspect-square bg-slate-900 border-4 border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-auto">
        <canvas ref={canvasRef} width={400} height={400} className="w-full h-full" />

        {/* Interaction Toast */}
        {interactionToast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2 rounded-2xl bg-cyan-600 text-white font-black text-sm shadow-2xl animate-bounce backdrop-blur-md">
            <span>{interactionToast}</span>
          </div>
        )}

        {/* Overload Alert Badge */}
        {overloadNodeId && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/90 text-white font-black text-xs shadow-xl animate-pulse border border-red-400">
            <AlertTriangle className="w-4 h-4" />
            <span>⚠️ มีโหนดโอเวอร์โหลด! ช่วยกันกู้ระบบ</span>
          </div>
        )}

        {/* Nearby Node Prompt */}
        {nearbyNode && phase === 'playing' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-2xl bg-slate-800/95 border border-cyan-500/50 shadow-2xl backdrop-blur-md">
            <span className="text-xs font-bold text-cyan-300">{nearbyNode.label}</span>
            <button
              onClick={handleInteract}
              className="px-3 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs rounded-lg shadow active:scale-95 transition-all cursor-pointer"
            >
              เปิดระบบ (E)
            </button>
          </div>
        )}

        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-cyan-400 to-blue-500 animate-bounce">
              {countdown > 0 ? countdown : 'CONNECT!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">ช่วยกันจ่ายไฟให้ครบวงจร!</p>
          </div>
        )}

        {/* Completed Overlay */}
        {phase === 'completed' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 text-center animate-fade-in">
            <CheckCircle2 className="w-16 h-16 text-emerald-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">⚡ GRID ONLINE!</h2>
            <div className="text-3xl font-mono font-black text-cyan-400 my-2">จ่ายไฟสำเร็จ</div>
            <p className="text-xs text-slate-400 mb-6">คะแนนทีม: +{timeRemaining * 20 + 500} XP</p>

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

        {/* Failed Overlay */}
        {phase === 'failed' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 text-center animate-fade-in">
            <AlertTriangle className="w-16 h-16 text-red-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">POWER FAILURE</h2>
            <div className="text-sm font-semibold text-slate-400 my-2">เวลาหมดก่อนจ่ายไฟครบ</div>

            <div className="flex gap-3 w-full max-w-xs mt-4">
              <button
                onClick={() => {
                  setRoundNumber(1);
                  startRound(1);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-xl font-bold text-sm shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                ลองใหม่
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

      {/* Touch Controls on Mobile / Tablet */}
      <div className="w-full max-w-lg flex items-center justify-between pb-2">
        <div
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-24 h-24 rounded-full bg-slate-900/60 border-2 border-slate-800 flex items-center justify-center sm:hidden active:border-cyan-500 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-cyan-500/50 shadow-inner" />
        </div>

        {nearbyNode && (
          <button
            onClick={handleInteract}
            className="sm:hidden px-6 py-4 bg-cyan-500 active:bg-cyan-400 text-slate-950 font-black text-base rounded-2xl shadow-xl active:scale-95 transition-all"
          >
            ⚡ INTERACT
          </button>
        )}
      </div>
    </div>
  );
};
