import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import {
  generateEnergyClashRound,
  assignPlayersToTeams,
  EnergyClashRound,
  TeamId,
  DroppedEnergy,
} from '../../games/energyclash/energyClashEngine';
import { Trophy, Timer, RefreshCw, Zap, Shield, Swords, AlertCircle } from 'lucide-react';

export const EnergyClash: React.FC = () => {
  const navigate = useNavigate();
  const { room, playerId } = useRoomStore();

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'overtime' | 'finished'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [roundData, setRoundData] = useState<EnergyClashRound | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(90);

  const [myTeam, setMyTeam] = useState<TeamId>('blue');
  const [blueScore, setBlueScore] = useState(0);
  const [redScore, setRedScore] = useState(0);
  const [carriedEnergy, setCarriedEnergy] = useState(0);
  const [interactionToast, setInteractionToast] = useState<string | null>(null);
  const [winnerTeam, setWinnerTeam] = useState<TeamId | 'draw' | null>(null);

  // Local player physics state (0..32 x 0..20 coords)
  const [playerX, setPlayerX] = useState(3);
  const [playerY, setPlayerY] = useState(10);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const animationFrameRef = useRef<number | null>(null);
  const joystickRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const nodeCooldownsRef = useRef<{ [id: string]: number }>({});
  const droppedEnergyRef = useRef<DroppedEnergy[]>([]);

  // Initialize round & team assignments
  const startMatch = () => {
    const seed = room?.roomId || `ec_seed_${Date.now()}`;
    const data = generateEnergyClashRound(seed, 1);
    setRoundData(data);
    setTimeRemaining(data.durationSec);
    setBlueScore(0);
    setRedScore(0);
    setCarriedEnergy(0);
    setWinnerTeam(null);
    setInteractionToast(null);
    nodeCooldownsRef.current = {};
    droppedEnergyRef.current = [];

    // Assign team
    const currentPid = playerId || 'player_me';
    const allPids = room?.players ? Object.keys(room.players) : [currentPid, 'bot_2', 'bot_3', 'bot_4'];
    const assignments = assignPlayersToTeams(allPids);
    const assigned = assignments[currentPid] || 'blue';
    setMyTeam(assigned);

    // Initial spawn location
    if (assigned === 'blue') {
      setPlayerX(3);
      setPlayerY(10);
    } else {
      setPlayerX(29);
      setPlayerY(10);
    }

    setPhase('countdown');
    setCountdown(3);
  };

  useEffect(() => {
    startMatch();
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

  // Match Playing Timer
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'overtime') return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          if (blueScore === redScore && phase !== 'overtime') {
            // Trigger 15s overtime
            setPhase('overtime');
            sound.playSiren();
            setInteractionToast('🚨 OVERTIME! FIRST BANK WINS!');
            return 15;
          } else {
            clearInterval(interval);
            setPhase('finished');
            const winner = blueScore > redScore ? 'blue' : redScore > blueScore ? 'red' : 'draw';
            setWinnerTeam(winner);
            sound.playSuccess();
            return 0;
          }
        }
        if (prev <= 15) {
          sound.playClick();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, blueScore, redScore]);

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

      // Slightly slower if carrying heavy energy
      const speed = carriedEnergy > 0 ? 12 : 15;
      if (phase === 'playing' || phase === 'overtime') {
        setPlayerX((px) => Math.max(1, Math.min(31, px + dx * speed * dt)));
        setPlayerY((py) => Math.max(1, Math.min(19, py + dy * speed * dt)));
      }

      // 2. Check Node Claims (Proximity < 1.8 units)
      if (roundData && (phase === 'playing' || phase === 'overtime')) {
        roundData.nodes.forEach((node) => {
          const dist = Math.hypot(playerX - node.x, playerY - node.y);
          const cooldown = nodeCooldownsRef.current[node.id] || 0;

          if (dist < 1.8 && currentTime > cooldown && carriedEnergy < 30) {
            nodeCooldownsRef.current[node.id] = currentTime + 8000; // 8s cooldown
            const energyGained = node.energyValue;
            setCarriedEnergy((c) => Math.min(30, c + energyGained));
            sound.playSuccess();
            setInteractionToast(`+${energyGained} ENERGY GATHERED! ⚡`);
            setTimeout(() => setInteractionToast(null), 1500);
          }
        });

        // Check Dropped Energy Orbs
        droppedEnergyRef.current = droppedEnergyRef.current.filter((drop) => {
          if (currentTime > drop.expiresAt) return false;
          const dist = Math.hypot(playerX - drop.x, playerY - drop.y);
          if (dist < 1.5 && carriedEnergy < 30) {
            setCarriedEnergy((c) => Math.min(30, c + drop.value));
            sound.playSuccess();
            setInteractionToast(`+${drop.value} DROPPED ENERGY! 💎`);
            setTimeout(() => setInteractionToast(null), 1200);
            return false;
          }
          return true;
        });

        // Check Base Banking (Blue Base: x ~ 3, y ~ 10 | Red Base: x ~ 29, y ~ 10)
        const myBase = myTeam === 'blue' ? roundData.blueBase : roundData.redBase;
        const baseDist = Math.hypot(playerX - myBase.x, playerY - myBase.y);

        if (baseDist < myBase.radius && carriedEnergy > 0) {
          const banked = carriedEnergy;
          setCarriedEnergy(0);
          sound.playSuccess();
          setInteractionToast(`BANKED +${banked} ENERGY! 🏦`);
          setTimeout(() => setInteractionToast(null), 1500);

          if (myTeam === 'blue') {
            setBlueScore((s) => {
              const next = s + banked;
              if (next >= roundData.targetScore || phase === 'overtime') {
                setPhase('finished');
                setWinnerTeam('blue');
              }
              return next;
            });
          } else {
            setRedScore((s) => {
              const next = s + banked;
              if (next >= roundData.targetScore || phase === 'overtime') {
                setPhase('finished');
                setWinnerTeam('red');
              }
              return next;
            });
          }
        }
      }

      // 3. Render Canvas (32x20 Grid)
      const canvas = canvasRef.current;
      if (canvas && roundData) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const scaleX = w / 32;
          const scaleY = h / 20;

          // Draw Base Zones
          // Blue Base (Left)
          ctx.beginPath();
          ctx.arc(roundData.blueBase.x * scaleX, roundData.blueBase.y * scaleY, roundData.blueBase.radius * scaleX, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(59, 130, 246, 0.15)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(59, 130, 246, 0.6)';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Red Base (Right)
          ctx.beginPath();
          ctx.arc(roundData.redBase.x * scaleX, roundData.redBase.y * scaleY, roundData.redBase.radius * scaleX, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.6)';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Draw Energy Nodes
          roundData.nodes.forEach((node) => {
            const nx = node.x * scaleX;
            const ny = node.y * scaleY;
            const cooldown = nodeCooldownsRef.current[node.id] || 0;
            const isReady = currentTime > cooldown;

            ctx.beginPath();
            ctx.arc(nx, ny, 16, 0, Math.PI * 2);
            ctx.fillStyle = isReady ? 'rgba(245, 158, 11, 0.3)' : 'rgba(100, 116, 139, 0.2)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(nx, ny, 10, 0, Math.PI * 2);
            ctx.fillStyle = isReady ? '#f59e0b' : '#475569';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();

            // Energy value text
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`⚡${node.energyValue}`, nx, ny);
          });

          // Draw Local Player
          const px = playerX * scaleX;
          const py = playerY * scaleY;

          ctx.beginPath();
          ctx.arc(px, py, 14, 0, Math.PI * 2);
          ctx.fillStyle = myTeam === 'blue' ? 'rgba(59, 130, 246, 0.4)' : 'rgba(239, 68, 68, 0.4)';
          ctx.fill();

          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fillStyle = myTeam === 'blue' ? '#3b82f6' : '#ef4444';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Energy carry indicator above player
          if (carriedEnergy > 0) {
            ctx.fillStyle = '#f59e0b';
            ctx.font = 'bold 10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`⚡${carriedEnergy}`, px, py - 14);
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    animationFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [phase, playerX, playerY, carriedEnergy, roundData, myTeam]);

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
      {/* Top HUD: Blue vs Red Scores */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/90 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        {/* Blue Team Score */}
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-blue-500 shadow-md" />
          <span className="text-xs font-black text-blue-400">BLUE</span>
          <span className="text-lg font-mono font-black text-white">{blueScore}</span>
        </div>

        {/* Match Timer */}
        <div
          className={`flex items-center gap-1.5 font-mono font-bold px-3 py-1 rounded-lg border transition-colors ${
            timeRemaining <= 15
              ? 'text-red-400 bg-red-500/10 border-red-500/30 animate-pulse'
              : 'text-amber-400 bg-amber-500/10 border-amber-500/20'
          }`}
        >
          <Timer className="w-4 h-4" />
          <span>{timeRemaining}s</span>
        </div>

        {/* Red Team Score */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-mono font-black text-white">{redScore}</span>
          <span className="text-xs font-black text-red-400">RED</span>
          <div className="w-3 h-3 rounded-full bg-red-500 shadow-md" />
        </div>
      </div>

      {/* Energy Carry Status Badge */}
      <div className="flex items-center justify-between w-full max-w-lg px-2 my-1">
        <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300">
          <span>ทีมของคุณ:</span>
          <span className={myTeam === 'blue' ? 'text-blue-400' : 'text-red-400'}>
            {myTeam === 'blue' ? '🔵 BLUE TEAM' : '🔴 RED TEAM'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-bold text-amber-400">
          <Zap className="w-3.5 h-3.5" />
          <span>พลังงานที่ถือ: {carriedEnergy}/30</span>
        </div>
      </div>

      {/* Main 32x20 Arena */}
      <div className="relative w-full max-w-lg aspect-[16/10] bg-slate-900 border-4 border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-auto">
        <canvas ref={canvasRef} width={480} height={300} className="w-full h-full" />

        {/* Interaction Toast */}
        {interactionToast && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-2xl bg-amber-500 text-slate-950 font-black text-xs shadow-2xl animate-bounce backdrop-blur-md">
            <span>{interactionToast}</span>
          </div>
        )}

        {/* Overtime Banner */}
        {phase === 'overtime' && (
          <div className="absolute top-10 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-red-600/90 text-white font-black text-xs shadow-xl animate-pulse">
            ⚡ OVERTIME! FIRST BANK WINS!
          </div>
        )}

        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-blue-400 via-amber-400 to-red-500 animate-bounce">
              {countdown > 0 ? countdown : 'CLASH!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">เก็บพลังงานแล้วนำกลับไปส่งที่ฐาน!</p>
          </div>
        )}

        {/* Finished Overlay */}
        {phase === 'finished' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 text-center animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">
              {winnerTeam === 'blue'
                ? '🔵 BLUE TEAM ชนะ!'
                : winnerTeam === 'red'
                ? '🔴 RED TEAM ชนะ!'
                : '🤝 เสมอกัน!'}
            </h2>
            <div className="text-lg font-mono font-bold text-slate-300 my-2">
              Blue: {blueScore} ⚡ | Red: {redScore} ⚡
            </div>
            <p className="text-xs text-slate-400 mb-6">
              {winnerTeam === myTeam ? 'ยินดีด้วย! ทีมของคุณคว้าชัยชนะ (+500 XP)' : 'ผลงานยอดเยี่ยม! (+250 XP)'}
            </p>

            <div className="flex gap-3 w-full max-w-xs">
              <button
                onClick={startMatch}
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

      {/* Touch Controls on Mobile / Tablet */}
      <div className="w-full max-w-lg flex items-center justify-center pb-2">
        <div
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-24 h-24 rounded-full bg-slate-900/60 border-2 border-slate-800 flex items-center justify-center sm:hidden active:border-blue-500 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-blue-500/50 shadow-inner" />
        </div>
      </div>
    </div>
  );
};
