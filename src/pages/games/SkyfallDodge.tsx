import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import { generateDeterministicHazards, GeneratedHazard } from '../../games/skyfall/skyfallHazardEngine';
import { Trophy, Timer, Heart, RefreshCw, Flame, Zap, ShieldAlert, Users } from 'lucide-react';

interface ActiveHazard extends GeneratedHazard {
  spawnTime: number;
  impactTime: number;
  hasImpacted?: boolean;
  nearMissTriggered?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
}

export const SkyfallDodge: React.FC = () => {
  const navigate = useNavigate();
  const { room } = useRoomStore();

  const [phase, setPhase] = useState<'countdown' | 'playing' | 'game_over'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [survivalTime, setSurvivalTime] = useState(0);
  const [isAlive, setIsAlive] = useState(true);
  const [health, setHealth] = useState(100);
  const [round, setRound] = useState(1);

  // Juice & Feedback state
  const [dodgeStreak, setDodgeStreak] = useState(0);
  const [feedbackToast, setFeedbackToast] = useState<{ text: string; icon: string; id: number } | null>(null);
  const [milestoneToast, setMilestoneToast] = useState<string | null>(null);
  const [dangerStatus, setDangerStatus] = useState<'SAFE' | 'CAUTION' | 'DANGER'>('SAFE');
  const [shake, setShake] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Local player physics state (0..100 coords)
  const [playerX, setPlayerX] = useState(50);
  const [playerY, setPlayerY] = useState(50);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scheduledHazardsRef = useRef<GeneratedHazard[]>([]);
  const activeHazardsRef = useRef<ActiveHazard[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const trailRef = useRef<TrailPoint[]>([]);
  const keysRef = useRef<{ [key: string]: boolean }>({});
  const animationFrameRef = useRef<number | null>(null);
  const joystickRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const milestonesReachedRef = useRef<Set<number>>(new Set());

  // Countdown timer & Pre-generate deterministic hazard timeline
  useEffect(() => {
    if (phase !== 'countdown') return;

    const seed = room?.roomId || `sd_seed_${round}_${Date.now()}`;
    scheduledHazardsRef.current = generateDeterministicHazards(seed, round, 80);
    activeHazardsRef.current = [];
    particlesRef.current = [];
    trailRef.current = [];
    milestonesReachedRef.current.clear();
    setDodgeStreak(0);
    setFeedbackToast(null);
    setMilestoneToast(null);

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
  }, [phase, round, room?.roomId]);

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

  // Main game loop (60 FPS local)
  useEffect(() => {
    if (phase !== 'playing') return;

    let lastTime = performance.now();
    const roundStartTime = performance.now();
    let nextSpawnIndex = 0;

    const loop = (currentTime: number) => {
      const dt = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      const elapsedMs = currentTime - roundStartTime;
      const elapsedSec = Math.floor(elapsedMs / 1000);
      setSurvivalTime(elapsedSec);

      // Check survival milestones (10s, 20s, 30s, 45s, 60s)
      const milestones = [10, 20, 30, 45, 60];
      for (const m of milestones) {
        if (elapsedSec >= m && !milestonesReachedRef.current.has(m)) {
          milestonesReachedRef.current.add(m);
          setMilestoneToast(`${m}s SURVIVED! 🔥`);
          sound.playSuccess();
          setTimeout(() => setMilestoneToast(null), 2500);
        }
      }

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

      const speed = 48;
      if (isAlive) {
        setPlayerX((px) => {
          const nextX = Math.max(6, Math.min(94, px + dx * speed * dt));
          return nextX;
        });
        setPlayerY((py) => {
          const nextY = Math.max(6, Math.min(94, py + dy * speed * dt));
          return nextY;
        });

        // Add player trail point (pooled length <= 12)
        if (dx !== 0 || dy !== 0) {
          trailRef.current.push({ x: playerX, y: playerY, alpha: 0.6 });
          if (trailRef.current.length > 12) trailRef.current.shift();
        }
      }

      // Fade trails
      trailRef.current.forEach((t) => (t.alpha *= 0.88));

      // 2. Activate Hazards from deterministic schedule
      while (
        nextSpawnIndex < scheduledHazardsRef.current.length &&
        scheduledHazardsRef.current[nextSpawnIndex].spawnTimeOffsetMs <= elapsedMs
      ) {
        const gh = scheduledHazardsRef.current[nextSpawnIndex];
        activeHazardsRef.current.push({
          ...gh,
          spawnTime: currentTime,
          impactTime: currentTime + gh.warningDurationMs,
        });
        nextSpawnIndex++;
      }

      // Compute nearest hazard distance for Danger Status
      let minDistance = 100;
      activeHazardsRef.current.forEach((h) => {
        const dist = Math.hypot(playerX - h.targetX, playerY - h.targetY);
        if (dist < minDistance) minDistance = dist;
      });

      if (minDistance < 12) setDangerStatus('DANGER');
      else if (minDistance < 24) setDangerStatus('CAUTION');
      else setDangerStatus('SAFE');

      // 3. Update & Clean Active Hazards, Check Near-Miss and Collisions
      activeHazardsRef.current = activeHazardsRef.current.filter((h) => {
        if (currentTime > h.impactTime + 350) return false;

        const dist = Math.hypot(playerX - h.targetX, playerY - h.targetY);
        const timeUntilImpact = h.impactTime - currentTime;

        // Check Near Miss / Last-Second Dodge
        if (
          isAlive &&
          !h.hasImpacted &&
          !h.nearMissTriggered &&
          timeUntilImpact <= 250 &&
          timeUntilImpact >= -100 &&
          dist > h.radius + 2.5 &&
          dist < h.radius + 8.5
        ) {
          h.nearMissTriggered = true;
          setDodgeStreak((s) => {
            const next = s + 1;
            if (timeUntilImpact <= 150) {
              setFeedbackToast({ text: `LAST SECOND! 🔥 (x${next})`, icon: '⚡', id: Date.now() });
            } else {
              setFeedbackToast({ text: `NEAR MISS! ⚡ (x${next})`, icon: '💨', id: Date.now() });
            }
            return next;
          });
          sound.playClick();
          setTimeout(() => setFeedbackToast(null), 1200);

          // Small Screen Shake
          setShake({ x: (Math.random() - 0.5) * 4, y: (Math.random() - 0.5) * 4 });
          setTimeout(() => setShake({ x: 0, y: 0 }), 100);
        }

        // Check Collision at impact window
        if (
          isAlive &&
          currentTime >= h.impactTime - 120 &&
          currentTime <= h.impactTime + 180 &&
          !h.hasImpacted
        ) {
          if (dist < h.radius + 2.5) {
            h.hasImpacted = true;
            sound.playError();
            setDodgeStreak(0);

            // Screen Shake
            setShake({ x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 12 });
            setTimeout(() => setShake({ x: 0, y: 0 }), 180);

            // Spawn Particles
            for (let p = 0; p < 12; p++) {
              const angle = Math.random() * Math.PI * 2;
              const spd = 20 + Math.random() * 40;
              particlesRef.current.push({
                x: h.targetX,
                y: h.targetY,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                life: 1.0,
                maxLife: 1.0,
                color: '#ef4444',
                size: 2 + Math.random() * 3,
              });
            }

            setHealth((hp) => {
              const nextHp = hp - 35;
              if (nextHp <= 0) {
                setIsAlive(false);
                setPhase('game_over');
                sound.playError();
                return 0;
              }
              return nextHp;
            });
          }
        }
        return true;
      });

      // Update Particles
      particlesRef.current.forEach((p) => {
        p.x += p.vx * dt * 0.1;
        p.y += p.vy * dt * 0.1;
        p.life -= dt * 2.5;
      });
      particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      // 4. Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Grid Lines
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
          ctx.lineWidth = 1;
          for (let i = 0; i <= w; i += w / 10) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, h);
            ctx.stroke();
          }
          for (let j = 0; j <= h; j += h / 10) {
            ctx.beginPath();
            ctx.moveTo(0, j);
            ctx.lineTo(w, j);
            ctx.stroke();
          }

          // Hazards & Warning Indicators
          activeHazardsRef.current.forEach((hazard) => {
            const hx = (hazard.targetX / 100) * w;
            const hy = (hazard.targetY / 100) * h;
            const hr = (hazard.radius / 100) * w;

            const progress = (currentTime - hazard.spawnTime) / (hazard.impactTime - hazard.spawnTime);

            if (progress < 1) {
              // Warning zone circle
              ctx.beginPath();
              ctx.arc(hx, hy, hr, 0, Math.PI * 2);
              ctx.strokeStyle = `rgba(239, 68, 68, ${0.35 + progress * 0.65})`;
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(hx, hy, hr * progress, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
              ctx.fill();
            } else {
              // Impact explosion
              ctx.beginPath();
              ctx.arc(hx, hy, hr * 1.25, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
              ctx.fill();
            }
          });

          // Player Trail
          trailRef.current.forEach((t) => {
            const tx = (t.x / 100) * w;
            const ty = (t.y / 100) * h;
            ctx.beginPath();
            ctx.arc(tx, ty, 6, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(59, 130, 246, ${t.alpha * 0.4})`;
            ctx.fill();
          });

          // Particles
          particlesRef.current.forEach((p) => {
            const px = (p.x / 100) * w;
            const py = (p.y / 100) * h;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
          });

          // Local Player
          if (isAlive) {
            const px = (playerX / 100) * w;
            const py = (playerY / 100) * h;

            // Glow
            ctx.beginPath();
            ctx.arc(px, py, 14, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(59, 130, 246, 0.35)';
            ctx.fill();

            // Player Body
            ctx.beginPath();
            ctx.arc(px, py, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#3b82f6';
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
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
  }, [phase, isAlive, playerX, playerY]);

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
    <div
      style={{ transform: `translate(${shake.x}px, ${shake.y}px)` }}
      className="flex flex-col items-center justify-between w-full h-full min-h-screen bg-slate-950 text-white p-4 select-none touch-none transition-transform duration-75"
    >
      {/* Top HUD */}
      <div className="flex items-center justify-between w-full max-w-lg bg-slate-900/80 backdrop-blur border border-slate-800 rounded-2xl px-5 py-3 shadow-xl">
        <div className="flex items-center gap-3">
          <Heart className="w-5 h-5 text-red-500 fill-red-500/20" />
          <div className="w-24 bg-slate-800 rounded-full h-3 overflow-hidden border border-slate-700">
            <div
              className={`h-full transition-all duration-200 ${
                health > 50 ? 'bg-emerald-500' : health > 25 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${health}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-300">{health} HP</span>
        </div>

        {/* Danger Status Badge */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase border transition-all ${
            dangerStatus === 'DANGER'
              ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
              : dangerStatus === 'CAUTION'
              ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
              : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{dangerStatus}</span>
        </div>

        <div className="flex items-center gap-2 font-mono font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg border border-amber-500/20">
          <Timer className="w-4 h-4" />
          <span>{survivalTime}s</span>
        </div>
      </div>

      {/* Main Arena */}
      <div className="relative w-full max-w-lg aspect-square bg-slate-900 border-2 border-slate-800 rounded-3xl overflow-hidden shadow-2xl my-auto">
        <canvas ref={canvasRef} width={400} height={400} className="w-full h-full" />

        {/* Near Miss / Last Second Feedback Toast */}
        {feedbackToast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-500/90 to-red-500/90 text-white font-black text-sm shadow-xl animate-bounce backdrop-blur-sm">
            <span>{feedbackToast.icon}</span>
            <span>{feedbackToast.text}</span>
          </div>
        )}

        {/* Milestone Toast */}
        {milestoneToast && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 flex items-center gap-2 px-5 py-2 rounded-2xl bg-indigo-600/90 text-white font-black text-base shadow-2xl animate-fade-in border border-indigo-400/40 backdrop-blur-md">
            <span>🏆</span>
            <span>{milestoneToast}</span>
          </div>
        )}

        {/* Countdown Overlay */}
        {phase === 'countdown' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm">
            <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-amber-400 to-red-500 animate-bounce">
              {countdown > 0 ? countdown : 'GO!'}
            </span>
            <p className="text-sm font-semibold text-slate-400 mt-4">เตรียมหลบอุกกาบาต!</p>
          </div>
        )}

        {/* Game Over Overlay */}
        {phase === 'game_over' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-md p-6 text-center animate-fade-in">
            <Trophy className="w-16 h-16 text-amber-400 mb-2 animate-bounce" />
            <h2 className="text-2xl font-black text-white">เอาตัวรอดได้</h2>
            <div className="text-4xl font-mono font-black text-amber-400 my-2">{survivalTime} วินาที</div>
            <p className="text-xs text-slate-400 mb-6">คะแนนของคุณ: {survivalTime * 10} XP</p>

            <div className="flex gap-3 w-full max-w-xs">
              <button
                onClick={() => {
                  setPhase('countdown');
                  setCountdown(3);
                  setHealth(100);
                  setIsAlive(true);
                  setRound((r) => r + 1);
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
