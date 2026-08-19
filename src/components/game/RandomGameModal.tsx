import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getAllGames, GameDefinitionFull } from '../../games/gameDefinitions';
import { useRoomStore } from '../../store/roomStore';
import { profileService } from '../../services/profileService';
import { recentGameService } from '../../services/recentGameService';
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
  Zap
} from 'lucide-react';
import { validateGameLifecycle } from '../../games/utils/gameLifecycleContract';
import toast from 'react-hot-toast';

interface RandomGameModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RandomGameModal({ isOpen, onClose }: RandomGameModalProps) {
  const navigate = useNavigate();
  const createRoom = useRoomStore((state) => state.createRoom);
  const loading = useRoomStore((state) => state.loading);

  const [isSpinning, setIsSpinning] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameDefinitionFull | null>(null);

  useEffect(() => {
    if (isOpen) {
      rollRandomGame();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const rollRandomGame = () => {
    setIsSpinning(true);
    sound.playReaction();

    const all = getAllGames().filter((g) => {
      const validation = validateGameLifecycle(g.id);
      return validation.certificationStatus === 'CERTIFIED';
    });
    const recent = recentGameService.getRecentGames();
    const pool = all.filter((g) => !recent.slice(0, 3).includes(g.id));
    const availablePool = pool.length > 0 ? pool : (all.length > 0 ? all : getAllGames());

    setTimeout(() => {
      const picked = availablePool[Math.floor(Math.random() * availablePool.length)];
      setSelectedGame(picked);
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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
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
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1 mb-3">
            <Dice5 className="w-3.5 h-3.5" /> วงล้อสุ่มเกม DuoPlay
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
              <h3 className="text-base font-black text-slate-700">กำลังเลือกเกมที่น่าสนใจ...</h3>
            </div>
          ) : selectedGame ? (
            <div className="space-y-4">
              <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-purple-600 text-white rounded-3xl flex items-center justify-center text-4xl mx-auto shadow-md border-4 border-white">
                🎮
              </div>

              <div>
                <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider">
                  {selectedGame.category === 'couple' ? '💕 หมวดคู่รัก' : selectedGame.category === 'friends' ? '😂 หมวดเพื่อน' : '👥 หมวดปาร์ตี้'}
                </span>
                <h3 className="text-2xl font-black text-slate-900 mt-0.5">{selectedGame.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{selectedGame.desc}</p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                    👥 {selectedGame.minPlayers}–{selectedGame.maxPlayers} คน
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <Button
                  onClick={handleStartGame}
                  isLoading={loading}
                  size="lg"
                  className="w-full py-5 text-base font-black shadow-md bg-indigo-600 hover:bg-indigo-700"
                >
                  <Play className="w-4 h-4 mr-2 fill-current" /> เล่นเกมนี้เลย
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={rollRandomGame} className="rounded-xl text-xs font-bold py-3">
                    <RotateCw className="w-3.5 h-3.5 mr-1" /> สุ่มใหม่อีกครั้ง
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleShare} className="rounded-xl text-xs font-bold py-3">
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
