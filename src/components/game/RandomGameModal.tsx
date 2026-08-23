import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { profileService } from '../../services/profileService';
import { recentGameService } from '../../services/recentGameService';
import { gameDiscoveryService, GameDiscoveryMetadata, CanonicalCategory } from '../../services/gameDiscoveryService';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Dice5,
  Play,
  X,
  Sparkles,
  Share2,
  Users,
  RotateCw,
  Zap,
  Info
} from 'lucide-react';
import toast from 'react-hot-toast';

interface RandomGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: CanonicalCategory;
}

export function RandomGameModal({ isOpen, onClose, category }: RandomGameModalProps) {
  const navigate = useNavigate();
  const createRoom = useRoomStore((state) => state.createRoom);
  const loading = useRoomStore((state) => state.loading);

  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameDiscoveryMetadata | null>(null);

  useEffect(() => {
    if (isOpen) {
      rollRandomGame();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const rollRandomGame = () => {
    setIsSpinning(true);
    sound.playReaction();

    const device = gameDiscoveryService.detectCurrentDevice();
    const result = gameDiscoveryService.getRandomGame({
      device,
      categories: category ? [category] : undefined,
      currentGameId: selectedGame?.id
    });

    setTimeout(() => {
      setSelectedGame(result.selectedGame);
      setIsSpinning(false);
      sound.playSuccess();
    }, 450);
  };

  const handleStartGame = async () => {
    if (!selectedGame) return;
    const profile = profileService.getProfile();
    recentGameService.addRecentGame(selectedGame.id);

    try {
      const result = await createRoom(profile.name || 'ผู้เล่น', selectedGame.id);
      if (result?.room) {
        onClose();
        navigate(`/room/${result.room.roomId}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถสร้างห้องได้');
    }
  };

  const handleShare = async () => {
    if (!selectedGame) return;
    sound.playClick();
    const inviteUrl = `${window.location.origin}/create?game=${selectedGame.id}`;
    const text = `🎮 มาเล่น ${selectedGame.name} กับเราบน DuoPlay กัน! เข้าเล่นได้ที่นี่: ${inviteUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: selectedGame.name,
          text,
          url: inviteUrl,
        });
      } catch {}
    } else {
      navigator.clipboard.writeText(text);
      toast.success('คัดลอกข้อความชวนเพื่อนแล้ว! 📋');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 w-full max-w-md text-center relative overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1 mb-3 border border-indigo-100">
            <Dice5 className="w-3.5 h-3.5" /> สุ่มเกม DuoPlay 71 เกม
          </span>

          {isSpinning ? (
            <div className="py-12 flex flex-col items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.5, ease: 'linear' }}
                className="w-16 h-16 rounded-3xl bg-indigo-600 text-white flex items-center justify-center text-3xl shadow-lg mb-3"
              >
                🎲
              </motion.div>
              <h3 className="text-base font-black text-slate-700">กำลังสุ่มเลือกเกมที่เหมาะสม...</h3>
            </div>
          ) : selectedGame ? (
            <div className="space-y-4">
              <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-purple-600 text-white rounded-3xl flex items-center justify-center text-4xl mx-auto shadow-md border-4 border-white">
                🎮
              </div>

              <div>
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <span className="text-[10px] font-black uppercase text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100 tracking-wide">
                    {selectedGame.categories.join(' • ')}
                  </span>
                </div>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{selectedGame.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{selectedGame.desc}</p>
                <div className="mt-2.5 flex items-center justify-center gap-2">
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl">
                    👥 {selectedGame.minPlayers}–{selectedGame.maxPlayers} คน
                  </span>
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl">
                    ⏱️ {selectedGame.estimatedDuration}
                  </span>
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl">
                    {selectedGame.difficulty === 'easy' ? '🟢 ง่าย' : selectedGame.difficulty === 'normal' ? '🟡 ปานกลาง' : '🔴 ท้าทาย'}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <Button
                  onClick={handleStartGame}
                  isLoading={loading}
                  size="lg"
                  className="w-full py-4 text-base font-black shadow-md bg-indigo-600 hover:bg-indigo-700 rounded-2xl cursor-pointer"
                >
                  <Play className="w-4 h-4 mr-2 fill-current" /> เล่นเกมนี้เลย
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={rollRandomGame} className="rounded-xl text-xs font-bold py-3 cursor-pointer">
                    <RotateCw className="w-3.5 h-3.5 mr-1" /> สุ่มใหม่อีกครั้ง
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShare} className="rounded-xl text-xs font-bold py-3 cursor-pointer">
                    <Share2 className="w-3.5 h-3.5 mr-1" /> ชวนเพื่อนเล่น
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
