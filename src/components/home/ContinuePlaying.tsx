import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Play, X, RotateCcw, Clock, Sparkles } from 'lucide-react';
import { Button } from '../ui/Button';
import { getGameDefinition } from '../../games/gameDefinitions';
import { trackEvent } from '../../services/analyticsService';
import { sound } from '../../utils/sound';

interface StoredSession {
  roomId: string;
  roomCode: string;
  playerId: string;
  playerName: string;
  joinedAt?: number;
  gameType?: string;
}

export function ContinuePlaying() {
  const navigate = useNavigate();
  const [session, setSession] = useState<StoredSession | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('duoplay_session');
      if (raw) {
        const parsed: StoredSession = JSON.parse(raw);
        // Only show if session is less than 6 hours old
        const now = Date.now();
        const joinedAt = parsed.joinedAt || now;
        if (now - joinedAt < 6 * 60 * 60 * 1000 && parsed.roomId && parsed.roomCode) {
          setSession(parsed);
        }
      }
    } catch {
      setSession(null);
    }
  }, []);

  if (!session || dismissed) return null;

  const handleResume = () => {
    sound.playClick();
    trackEvent('CONTINUE_GAME_CLICKED', { roomId: session.roomId });
    navigate(`/room/${session.roomId}/lobby`);
  };

  const handleDismiss = () => {
    sound.playClick();
    setDismissed(true);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -10, scale: 0.98 }}
        className="w-full max-w-4xl mx-auto mb-6 px-4"
      >
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-3xl p-4 sm:p-5 text-white shadow-lg shadow-indigo-500/20 flex flex-col sm:flex-row items-center justify-between gap-4 relative overflow-hidden">
          {/* Subtle glow background */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center gap-3.5 z-10 w-full sm:w-auto">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20">
              <RotateCcw className="w-6 h-6 text-indigo-100 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full text-indigo-100">
                  กำลังเล่นค้างอยู่
                </span>
                <span className="text-xs font-bold text-indigo-200">ห้อง: {session.roomCode}</span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white leading-tight mt-0.5">
                เล่นต่อกับ {session.playerName || 'เพื่อนๆ'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto z-10">
            <Button
              onClick={handleResume}
              className="flex-1 sm:flex-none py-2.5 px-5 bg-white text-indigo-700 hover:bg-indigo-50 font-black text-xs sm:text-sm rounded-2xl shadow-md"
            >
              <Play className="w-4 h-4 mr-1.5 fill-current" /> เล่นต่อทันที
            </Button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="ปิดการแจ้งเตือนเล่นต่อ"
              className="p-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white/80 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
