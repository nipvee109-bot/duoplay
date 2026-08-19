import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { sound } from '../../utils/sound';
import { hapticService } from '../../services/hapticService';
import {
  Trophy,
  Zap,
  Flag,
  RotateCcw,
  Sparkles,
  Gauge,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Flame,
  Shield,
} from 'lucide-react';
import { getTrack, RACE_TRACKS } from '../../games/racing/raceTracks';
import { getVehicleConfig, RACE_VEHICLES } from '../../games/racing/raceVehicles';
import {
  updateVehiclePhysics,
  calculateLiveRankings,
  getScoreForRank,
  VehicleInput,
} from '../../games/racing/racePhysics';
import { getRandomRaceItem, RACE_ITEMS } from '../../games/racing/raceItems';
import type { RacePlayer, RaceSnapshot, RaceItemType } from '../../games/racing/raceTypes';
import { ScorePop } from '../../components/game/ScorePop';

export function TurboRace() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);
  const updateScores = useRoomStore((state) => state.updateScores);
  const submitAnswer = useRoomStore((state) => state.submitAnswer);
  const playAgain = useRoomStore((state) => state.playAgain);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Selected track & vehicles
  const activeTrack = getTrack(room?.currentQuestion?.id || 'starter-circuit');
  const allPlayerIds = Object.keys(room?.players || {});

  // Local race state
  const [racePhase, setRacePhase] = useState<'countdown' | 'racing' | 'finished'>('countdown');
  const [countdown, setCountdown] = useState(3);
  const [raceTimeMs, setRaceTimeMs] = useState(0);
  const [liveRank, setLiveRank] = useState(1);
  const [activeItem, setActiveItem] = useState<RaceItemType | undefined>(undefined);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('turbo');

  // Input states
  const inputRef = useRef<VehicleInput>({
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    boost: false,
    useItem: false,
  });

  // Local player physics state ref (runs at 60 FPS)
  const playersRef = useRef<Record<string, RacePlayer>>({});
  const lastSnapshotTimeRef = useRef<number>(0);
  const raceStartTimeRef = useRef<number>(0);
  const isFinishedRef = useRef<boolean>(false);
  const hostFinalizedRef = useRef<boolean>(false);

  // Initialize player spawn positions
  useEffect(() => {
    const initialPlayers: Record<string, RacePlayer> = {};
    allPlayerIds.forEach((pId, idx) => {
      const spawn = activeTrack.spawnPositions[idx % activeTrack.spawnPositions.length] || { x: 300, y: 400 };
      const vehicle = RACE_VEHICLES[idx % RACE_VEHICLES.length];
      initialPlayers[pId] = {
        playerId: pId,
        name: room?.players[pId]?.name || `Player ${idx + 1}`,
        vehicleId: pId === playerId ? selectedVehicleId : vehicle.id,
        x: spawn.x,
        y: spawn.y,
        angle: activeTrack.startDirection,
        speed: 0,
        lap: 1,
        currentCheckpoint: 0,
        finished: false,
        boostMeter: 100,
        isBoosting: false,
        score: 0,
      };
    });
    playersRef.current = initialPlayers;
  }, [room?.roomId, activeTrack.id]);

  // Handle vehicle change
  const handleSelectVehicle = (vId: string) => {
    setSelectedVehicleId(vId);
    if (playerId && playersRef.current[playerId]) {
      playersRef.current[playerId].vehicleId = vId;
    }
    sound.playClick();
    hapticService.light();
  };

  // Keyboard Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (racePhase !== 'racing') return;
      if (['ArrowUp', 'KeyW'].includes(e.code)) inputRef.current.throttle = true;
      if (['ArrowDown', 'KeyS'].includes(e.code)) inputRef.current.brake = true;
      if (['ArrowLeft', 'KeyA'].includes(e.code)) inputRef.current.steerLeft = true;
      if (['ArrowRight', 'KeyD'].includes(e.code)) inputRef.current.steerRight = true;
      if (e.code === 'Space') inputRef.current.boost = true;
      if (['KeyE', 'ShiftLeft', 'ShiftRight'].includes(e.code)) handleUseItem();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (['ArrowUp', 'KeyW'].includes(e.code)) inputRef.current.throttle = false;
      if (['ArrowDown', 'KeyS'].includes(e.code)) inputRef.current.brake = false;
      if (['ArrowLeft', 'KeyA'].includes(e.code)) inputRef.current.steerLeft = false;
      if (['ArrowRight', 'KeyD'].includes(e.code)) inputRef.current.steerRight = false;
      if (e.code === 'Space') inputRef.current.boost = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [racePhase, activeItem]);

  // Use Item action
  const handleUseItem = () => {
    if (!activeItem || !playerId) return;
    const player = playersRef.current[playerId];
    if (!player) return;

    sound.playSuccess();
    hapticService.heavy();

    if (activeItem === 'turbo') {
      player.boostMeter = 100;
      player.isBoosting = true;
      player.activeItem = 'turbo';
      player.itemEffectUntil = Date.now() + 3000;
    } else if (activeItem === 'burst') {
      player.speed = Math.min(12, player.speed + 4.5);
      player.boostMeter = 100;
    } else if (activeItem === 'shield') {
      player.activeItem = 'shield';
      player.itemEffectUntil = Date.now() + 5000;
    }

    setActiveItem(undefined);
  };

  // Countdown timer
  useEffect(() => {
    setCountdown(3);
    setRacePhase('countdown');
    sound.playTimerTick();
    hapticService.medium();

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setRacePhase('racing');
          raceStartTimeRef.current = Date.now();
          sound.playSuccess();
          hapticService.success();
          return 0;
        }
        sound.playTimerTick();
        hapticService.medium();
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [room?.roomId, activeTrack.id]);

  // Synchronize remote snapshots from room.answers
  useEffect(() => {
    if (!room?.answers) return;
    for (const [pId, raw] of Object.entries(room.answers)) {
      if (pId === playerId || !raw) continue;
      try {
        const snap: RaceSnapshot = JSON.parse(raw);
        if (playersRef.current[pId]) {
          // Smooth interpolation towards snapshot
          const remote = playersRef.current[pId];
          remote.x = remote.x * 0.4 + snap.x * 0.6;
          remote.y = remote.y * 0.4 + snap.y * 0.6;
          remote.angle = snap.angle;
          remote.speed = snap.speed;
          remote.lap = snap.lap;
          remote.currentCheckpoint = snap.checkpoint;
          remote.finished = snap.finished;
        }
      } catch {}
    }
  }, [room?.answers]);

  // Main 60 FPS Game Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gameLoop = () => {
      // 1. Update Physics for Local Player
      if (racePhase === 'racing' && playerId && playersRef.current[playerId]) {
        const local = playersRef.current[playerId];
        const vConfig = getVehicleConfig(local.vehicleId);
        const updated = updateVehiclePhysics(local, vConfig, inputRef.current, activeTrack);
        playersRef.current[playerId] = updated;

        setRaceTimeMs(Date.now() - raceStartTimeRef.current);

        // Check if finished
        if (updated.finished && !isFinishedRef.current) {
          isFinishedRef.current = true;
          sound.playSuccess();
          hapticService.success();
          setRacePhase('finished');

          // Submit final finish snapshot
          const finalSnap: RaceSnapshot = {
            playerId,
            x: updated.x,
            y: updated.y,
            angle: updated.angle,
            speed: updated.speed,
            lap: updated.lap,
            checkpoint: updated.currentCheckpoint,
            finished: true,
            timestamp: Date.now(),
          };
          submitAnswer(JSON.stringify(finalSnap));
        }

        // Periodic Snapshot Broadcast (throttled to ~10/sec)
        const now = Date.now();
        if (now - lastSnapshotTimeRef.current > 100) {
          lastSnapshotTimeRef.current = now;
          const snap: RaceSnapshot = {
            playerId,
            x: updated.x,
            y: updated.y,
            angle: updated.angle,
            speed: updated.speed,
            lap: updated.lap,
            checkpoint: updated.currentCheckpoint,
            finished: updated.finished,
            timestamp: now,
          };
          submitAnswer(JSON.stringify(snap));
        }
      }

      // 2. Calculate Live Rankings
      const playersList = Object.values(playersRef.current);
      const ranked = calculateLiveRankings(playersList, activeTrack);
      if (playerId) {
        const myRankIdx = ranked.findIndex((p) => p.playerId === playerId);
        setLiveRank(myRankIdx !== -1 ? myRankIdx + 1 : 1);
      }

      // 3. Host Finish Arbiter
      if (isHost && !hostFinalizedRef.current) {
        const allFinished = playersList.every((p) => p.finished);
        const hasTimeExpired = raceTimeMs > 90000; // 90s timeout
        if (allFinished || hasTimeExpired) {
          hostFinalizedRef.current = true;
          const finalScores: Record<string, number> = {};
          ranked.forEach((p, idx) => {
            finalScores[p.playerId] = (room?.scores[p.playerId] || 0) + getScoreForRank(idx + 1);
          });
          updateScores(finalScores);
          finishGame();
        }
      }

      // 4. Render 2D Top-Down Track & Vehicles
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw Background
      ctx.fillStyle = activeTrack.backgroundColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Outer Track Boundary
      ctx.strokeStyle = activeTrack.accentColor;
      ctx.lineWidth = 4;
      ctx.fillStyle = activeTrack.roadColor;
      ctx.beginPath();
      if (activeTrack.outerBoundary.length > 0) {
        ctx.moveTo(activeTrack.outerBoundary[0].x, activeTrack.outerBoundary[0].y);
        for (let i = 1; i < activeTrack.outerBoundary.length; i++) {
          ctx.lineTo(activeTrack.outerBoundary[i].x, activeTrack.outerBoundary[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw Inner Infield
      ctx.fillStyle = activeTrack.backgroundColor;
      ctx.beginPath();
      if (activeTrack.innerBoundary.length > 0) {
        ctx.moveTo(activeTrack.innerBoundary[0].x, activeTrack.innerBoundary[0].y);
        for (let i = 1; i < activeTrack.innerBoundary.length; i++) {
          ctx.lineTo(activeTrack.innerBoundary[i].x, activeTrack.innerBoundary[i].y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Draw Start/Finish Line (Checkered Pattern)
      const sl = activeTrack.startLine;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1);
      ctx.lineTo(sl.x2, sl.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Boost Pads
      if (activeTrack.boostPads) {
        activeTrack.boostPads.forEach((pad) => {
          ctx.fillStyle = '#eab308';
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#000000';
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('⚡', pad.x, pad.y);
        });
      }

      // Draw Obstacles
      if (activeTrack.obstacles) {
        activeTrack.obstacles.forEach((obs) => {
          ctx.fillStyle = obs.type === 'oil' ? '#1e293b' : '#78716c';
          ctx.beginPath();
          ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Draw Next Target Checkpoint for Local Player
      if (playerId && playersRef.current[playerId]) {
        const local = playersRef.current[playerId];
        const nextCp = activeTrack.checkpoints[local.currentCheckpoint];
        if (nextCp) {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
          ctx.lineWidth = 3;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(nextCp.x, nextCp.y, nextCp.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Draw All Vehicles
      playersList.forEach((p) => {
        const vConfig = getVehicleConfig(p.vehicleId);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);

        // Boost flame trail
        if (p.isBoosting) {
          ctx.fillStyle = '#f97316';
          ctx.beginPath();
          ctx.moveTo(-16, -4);
          ctx.lineTo(-26, 0);
          ctx.lineTo(-16, 4);
          ctx.closePath();
          ctx.fill();
        }

        // Vehicle Chassis
        ctx.fillStyle = vConfig.color;
        ctx.fillRect(-12, -7, 24, 14);

        // Windshield
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-2, -5, 8, 10);

        // Spoiler
        ctx.fillStyle = vConfig.secondaryColor;
        ctx.fillRect(-14, -8, 4, 16);

        // Local player highlight ring
        if (p.playerId === playerId) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(-14, -9, 28, 18);
        }

        ctx.restore();

        // Player Name Tag
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.name.substring(0, 8), p.x, p.y - 14);
      });

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [racePhase, activeTrack.id, playerId, isHost]);

  const localPlayer = (playerId && playersRef.current[playerId]) ? playersRef.current[playerId] : null;

  return (
    <div className="flex flex-col items-center justify-start min-h-screen bg-slate-950 text-white p-2 select-none overflow-x-hidden">
      {/* ── Top HUD ───────────────────────────────────────────────────── */}
      <div className="w-full max-w-4xl flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-2 mb-2 backdrop-blur shadow-lg">
        {/* Position / Rank */}
        <div className="flex items-center gap-2">
          <div className="bg-amber-500/20 border border-amber-500/40 rounded-xl px-3 py-1 flex items-center gap-1.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <span className="text-xl font-black text-amber-400">
              {liveRank === 1 ? '🥇 1st' : liveRank === 2 ? '🥈 2nd' : liveRank === 3 ? '🥉 3rd' : `${liveRank}th`}
            </span>
          </div>
          <div className="text-xs text-slate-400 hidden sm:block">
            / {allPlayerIds.length} นักแข่ง
          </div>
        </div>

        {/* Lap Counter */}
        <div className="flex items-center gap-2">
          <Flag className="w-4 h-4 text-emerald-400" />
          <span className="font-bold text-slate-200">
            รอบที่ <span className="text-emerald-400 text-lg">{localPlayer?.lap || 1}</span> / {activeTrack.totalLaps}
          </span>
        </div>

        {/* Timer */}
        <div className="flex items-center gap-2 font-mono text-sm sm:text-base font-bold text-slate-300">
          ⏱️ {(raceTimeMs / 1000).toFixed(2)}s
        </div>
      </div>

      {/* ── Canvas 2D Racing Viewport ─────────────────────────────────── */}
      <div className="relative w-full max-w-4xl aspect-[8/5] bg-slate-900 rounded-2xl overflow-hidden border-2 border-slate-800 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="w-full h-full object-contain"
        />

        {/* Countdown Overlay */}
        <AnimatePresence>
          {racePhase === 'countdown' && (
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.5, opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center"
            >
              <div className="text-8xl font-black text-amber-400 drop-shadow-[0_0_35px_rgba(251,191,36,0.8)] animate-pulse">
                {countdown > 0 ? countdown : 'GO! 🏎️'}
              </div>
              <div className="text-sm text-slate-300 mt-4 font-medium">
                เตรียมพร้อมออกตัว! (กดเร่งเครื่องทันทีที่ไฟเขียว)
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Finished Overlay */}
        <AnimatePresence>
          {racePhase === 'finished' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center"
            >
              <Trophy className="w-16 h-16 text-amber-400 animate-bounce mb-2" />
              <h2 className="text-3xl font-black text-white">เข้าเส้นชัยแล้ว! 🏁</h2>
              <p className="text-slate-300 mt-1">
                อันดับที่ของคุณ: <span className="text-amber-400 font-bold text-xl">{liveRank}</span> ({(raceTimeMs / 1000).toFixed(2)}s)
              </p>
              <div className="text-sm text-slate-400 mt-4">
                รอผู้เล่นคนอื่นเข้าเส้นชัยเพื่อสรุปผลคะแนนรวม...
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Boost & Item Status Bar ──────────────────────────────────── */}
      <div className="w-full max-w-4xl flex items-center justify-between gap-4 mt-2 px-2">
        {/* Boost Meter */}
        <div className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-2 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1 bg-slate-950 rounded-full h-3 overflow-hidden p-0.5 border border-slate-800">
            <motion.div
              className="h-full bg-gradient-to-r from-amber-500 to-red-500 rounded-full"
              style={{ width: `${localPlayer?.boostMeter || 0}%` }}
            />
          </div>
          <span className="text-xs font-bold text-amber-400 shrink-0 font-mono">
            {Math.round(localPlayer?.boostMeter || 0)}%
          </span>
        </div>

        {/* Vehicle Picker & Item Button */}
        <div className="flex items-center gap-2">
          {RACE_VEHICLES.map((v) => (
            <button
              key={v.id}
              onClick={() => handleSelectVehicle(v.id)}
              className={`p-1.5 rounded-lg text-sm border transition-all ${
                selectedVehicleId === v.id
                  ? 'border-amber-400 bg-amber-500/20 scale-110 shadow-lg'
                  : 'border-slate-800 bg-slate-900 hover:border-slate-700'
              }`}
              title={v.nameTh}
            >
              {v.emoji}
            </button>
          ))}
        </div>
      </div>

      {/* ── Mobile Touch Controls (>=44px touch targets) ──────────────── */}
      <div className="w-full max-w-4xl flex items-center justify-between mt-3 px-2 touch-none select-none sm:hidden">
        {/* Steering Left / Right */}
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => { inputRef.current.steerLeft = true; hapticService.light(); }}
            onPointerUp={() => { inputRef.current.steerLeft = false; }}
            onPointerLeave={() => { inputRef.current.steerLeft = false; }}
            className="w-14 h-14 bg-slate-900 active:bg-slate-800 border-2 border-slate-700 rounded-2xl flex items-center justify-center text-2xl active:scale-95 shadow-lg active:border-amber-400"
          >
            <ArrowLeft className="w-7 h-7 text-slate-200" />
          </button>
          <button
            onPointerDown={() => { inputRef.current.steerRight = true; hapticService.light(); }}
            onPointerUp={() => { inputRef.current.steerRight = false; }}
            onPointerLeave={() => { inputRef.current.steerRight = false; }}
            className="w-14 h-14 bg-slate-900 active:bg-slate-800 border-2 border-slate-700 rounded-2xl flex items-center justify-center text-2xl active:scale-95 shadow-lg active:border-amber-400"
          >
            <ArrowRight className="w-7 h-7 text-slate-200" />
          </button>
        </div>

        {/* Boost Trigger */}
        <button
          onPointerDown={() => { inputRef.current.boost = true; hapticService.heavy(); }}
          onPointerUp={() => { inputRef.current.boost = false; }}
          onPointerLeave={() => { inputRef.current.boost = false; }}
          className="w-14 h-14 bg-gradient-to-tr from-amber-600 to-red-600 active:scale-95 border-2 border-amber-400 rounded-2xl flex flex-col items-center justify-center shadow-lg shadow-amber-500/20"
        >
          <Flame className="w-6 h-6 text-white" />
          <span className="text-[10px] font-black text-amber-200 uppercase">BOOST</span>
        </button>

        {/* Gas & Brake */}
        <div className="flex items-center gap-2">
          <button
            onPointerDown={() => { inputRef.current.brake = true; hapticService.light(); }}
            onPointerUp={() => { inputRef.current.brake = false; }}
            onPointerLeave={() => { inputRef.current.brake = false; }}
            className="w-14 h-14 bg-red-950/80 active:bg-red-900 border-2 border-red-700 rounded-2xl flex flex-col items-center justify-center active:scale-95 shadow-lg"
          >
            <ArrowDown className="w-6 h-6 text-red-300" />
            <span className="text-[9px] font-bold text-red-300">เบรก</span>
          </button>
          <button
            onPointerDown={() => { inputRef.current.throttle = true; hapticService.light(); }}
            onPointerUp={() => { inputRef.current.throttle = false; }}
            onPointerLeave={() => { inputRef.current.throttle = false; }}
            className="w-16 h-16 bg-emerald-600 active:bg-emerald-500 border-2 border-emerald-400 rounded-2xl flex flex-col items-center justify-center active:scale-95 shadow-lg shadow-emerald-500/30"
          >
            <ArrowUp className="w-8 h-8 text-white" />
            <span className="text-[10px] font-black text-white">คันเร่ง</span>
          </button>
        </div>
      </div>

      {/* ── Desktop Controls Hint ────────────────────────────────────── */}
      <div className="hidden sm:flex items-center gap-4 text-xs text-slate-400 mt-3">
        <span>🎮 <b>คีย์บอร์ด:</b> W/↑ = คันเร่ง</span>
        <span>S/↓ = เบรก</span>
        <span>A/D/←/→ = เลี้ยว</span>
        <span>Space = บูสต์ไนโตร ⚡</span>
      </div>
    </div>
  );
}
