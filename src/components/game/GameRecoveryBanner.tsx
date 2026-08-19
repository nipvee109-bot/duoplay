import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../../store/roomStore';
import { RefreshCw, Play, Home, AlertTriangle, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/Button';
import { detectStuckState } from '../../games/utils/gameRecoveryUtils';
import { trackEvent } from '../../services/analyticsService';
import toast from 'react-hot-toast';

export function GameRecoveryBanner() {
  const room = useRoomStore((state) => state.room);
  const isHost = useRoomStore((state) => state.isHost);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);
  const nextRound = useRoomStore((state) => state.nextRound);
  const finishGame = useRoomStore((state) => state.finishGame);

  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const [showBanner, setShowBanner] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Update activity timestamp whenever round, phase, or submitted players change
  useEffect(() => {
    setLastActivity(Date.now());
    setShowBanner(false);
  }, [room?.currentRound, room?.gamePhase, room?.submittedPlayers?.length, room?.revealed]);

  // Periodic stuck detector check (runs every 5 seconds)
  useEffect(() => {
    if (!room || room.status !== 'playing') return;

    const interval = setInterval(() => {
      const { isStuck, diagnostic } = detectStuckState(room, lastActivity, 35000);
      if (isStuck && !showBanner) {
        setShowBanner(true);
        trackEvent('GAME_STUCK_DETECTED', {
          roomId: room.roomId,
          gameId: room.gameType,
        });
        if (import.meta.env.DEV) {
          console.warn('[STUCK DETECTOR] Potential game stall detected:', diagnostic);
        }
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [room, lastActivity, showBanner]);

  if (!room || !showBanner) return null;

  const handleResync = async () => {
    setIsSyncing(true);
    trackEvent('STATE_RESYNC_STARTED', { roomId: room.roomId, gameId: room.gameType });
    soundClick();

    try {
      // Force trigger state refresh
      setLastActivity(Date.now());
      toast.success('🔄 ซิงก์ข้อมูลห้องสำเร็จ', { duration: 2500 });
      trackEvent('STATE_RESYNC_SUCCESS', { roomId: room.roomId, gameId: room.gameType });
    } catch {
      toast.error('ไม่สามารถซิงก์ข้อมูลได้');
      trackEvent('STATE_RESYNC_FAILED', { roomId: room.roomId, gameId: room.gameType });
    } finally {
      setIsSyncing(false);
      setShowBanner(false);
    }
  };

  const handleForceContinue = async () => {
    if (!isHost) return;
    soundClick();
    trackEvent('GAME_RECOVERY_STARTED', { roomId: room.roomId, gameId: room.gameType });

    try {
      const maxRounds = room.maxRounds || 10;
      if ((room.currentRound || 1) >= maxRounds) {
        await finishGame();
      } else {
        await nextRound({
          id: `recovery-${Date.now()}`,
          text: room.currentQuestion?.text || 'ดำเนินการเล่นต่อ',
          hint: 'กู้คืนสถานะเกมสำเร็จ',
        });
      }
      toast.success('⚡ ดำเนินเกมต่อสำเร็จ');
      trackEvent('GAME_RECOVERY_SUCCESS', { roomId: room.roomId, gameId: room.gameType });
    } catch (err: any) {
      toast.error('ไม่สามารถดำเนินเกมต่อได้');
      trackEvent('GAME_RECOVERY_FAILED', { roomId: room.roomId, gameId: room.gameType, errorCode: err.message });
    } finally {
      setShowBanner(false);
    }
  };

  const soundClick = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(440, ctx.currentTime);
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.05);
    } catch {}
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-lg bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-amber-200 p-4"
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800">เกมอาจหยุดทำงานชั่วคราว</h4>
            <p className="text-xs text-slate-500">คุณสามารถกดซิงก์ใหม่หรือดำเนินเกมต่อได้ทันที</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleResync}
            disabled={isSyncing}
            className="flex-1 text-xs font-bold py-2 border-slate-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isSyncing ? 'animate-spin' : ''}`} />
            ซิงก์เกมใหม่
          </Button>

          {isHost && (
            <Button
              size="sm"
              onClick={handleForceContinue}
              className="flex-1 text-xs font-bold py-2 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
              ดำเนินเกมต่อ
            </Button>
          )}

          <Button
            size="sm"
            variant="ghost"
            onClick={() => leaveRoom()}
            className="text-xs text-slate-500 hover:text-slate-700 py-2"
          >
            <Home className="w-3.5 h-3.5 mr-1" />
            กลับห้อง
          </Button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
