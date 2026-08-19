import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { GAME_DEFINITIONS, GameDefinitionFull, getAllGames } from '../../games/gameDefinitions';
import { useRoomStore } from '../../store/roomStore';
import { profileService } from '../../services/profileService';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Zap,
  Users,
  Heart,
  Smile,
  PartyPopper,
  Flame,
  Brain,
  Dice5,
  Play,
  X,
  Sparkles,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

interface QuickPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RECENT_GAMES_KEY = 'duoplay_recent_games';

export function QuickPlayModal({ isOpen, onClose }: QuickPlayModalProps) {
  const navigate = useNavigate();
  const createRoom = useRoomStore((state) => state.createRoom);
  const loading = useRoomStore((state) => state.loading);

  const [playerRange, setPlayerRange] = useState<'1' | '2' | '3-5' | '6+'>('2');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [recommendedGame, setRecommendedGame] = useState<GameDefinitionFull | null>(null);

  useEffect(() => {
    if (isOpen) {
      findRecommendedGame();
    }
  }, [isOpen, playerRange, selectedCategory]);

  if (!isOpen) return null;

  const getNumericPlayerCount = (): number => {
    if (playerRange === '1') return 1;
    if (playerRange === '2') return 2;
    if (playerRange === '3-5') return 4;
    return 8;
  };

  const findRecommendedGame = () => {
    const count = getNumericPlayerCount();

    const productionGames = getAllGames().filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION');

    if (count === 1) {
      // 1-player filter
      const soloGames = productionGames.filter((g) => g.minPlayers <= 1);
      if (soloGames.length > 0) {
        setRecommendedGame(soloGames[Math.floor(Math.random() * soloGames.length)]);
      } else {
        setRecommendedGame(null);
      }
      return;
    }

    // Filter games matching min/max players
    let matching = productionGames.filter((g) => {
      if (playerRange === '2') return g.minPlayers <= 2 && g.maxPlayers >= 2;
      if (playerRange === '3-5') return g.minPlayers <= 4 && g.maxPlayers >= 3;
      if (playerRange === '6+') return g.maxPlayers >= 6;
      return true;
    });

    // Filter category
    if (selectedCategory && selectedCategory !== 'all') {
      const catMatching = matching.filter((g) => {
        if (selectedCategory === 'couple') return g.category === 'couple';
        if (selectedCategory === 'friends') return g.category === 'friends';
        if (selectedCategory === 'party') return g.category === 'group';
        if (selectedCategory === 'speed') return g.tags?.includes('Speed') || g.id.includes('speed') || g.id.includes('duel') || g.id.includes('quiz');
        if (selectedCategory === 'brain') return g.tags?.includes('Brain') || g.id.includes('quiz') || g.id.includes('decode') || g.id.includes('riddle');
        return true;
      });

      if (catMatching.length > 0) {
        matching = catMatching;
      }
    }

    // Avoid recently played games if possible
    let recent: string[] = [];
    try {
      recent = JSON.parse(localStorage.getItem(RECENT_GAMES_KEY) || '[]');
    } catch {}

    const nonRecent = matching.filter((g) => !recent.includes(g.id));
    const pool = nonRecent.length > 0 ? nonRecent : matching;

    if (pool.length > 0) {
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setRecommendedGame(picked);
    } else {
      setRecommendedGame(matching[0] || GAME_DEFINITIONS[0]);
    }
  };

  const handleReroll = () => {
    sound.playClick();
    findRecommendedGame();
  };

  const handleStartGame = async () => {
    if (!recommendedGame) return;
    sound.playSuccess();

    try {
      const profile = profileService.getProfile();
      const hostName = profile.name || 'ผู้เล่น';

      // Save to recent games
      try {
        const recent: string[] = JSON.parse(localStorage.getItem(RECENT_GAMES_KEY) || '[]');
        const updated = [recommendedGame.id, ...recent.filter((id) => id !== recommendedGame.id)].slice(0, 10);
        localStorage.setItem(RECENT_GAMES_KEY, JSON.stringify(updated));
      } catch {}

      const result = await createRoom(hostName, recommendedGame.id);
      if (result?.room) {
        onClose();
        navigate(`/room/${result.room.roomCode}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถสร้างห้องได้');
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 w-full max-w-lg relative overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title */}
          <div className="text-center mb-6">
            <span className="text-xs font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 fill-amber-500" /> Fast Match
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-1.5">⚡ เล่นด่วน (Quick Play)</h2>
            <p className="text-xs text-slate-500 mt-0.5">เลือกจำนวนคนและแนวเกม ระบบจะเลือกเกมที่เหมาะสมให้ทันที</p>
          </div>

          {/* Step 1: Select Player Count */}
          <div className="mb-5">
            <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
              1. คุณจะเล่นกี่คน?
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: '1', label: '1 คน', icon: '👤' },
                { id: '2', label: '2 คน', icon: '👥' },
                { id: '3-5', label: '3–5 คน', icon: '👥' },
                { id: '6+', label: '6+ คน', icon: '👥' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPlayerRange(item.id as any);
                  }}
                  className={`p-2.5 rounded-2xl border-2 font-bold text-xs flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    playerRange === item.id
                      ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-xs ring-2 ring-indigo-500/20'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-indigo-50/50'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Select Category */}
          <div className="mb-6">
            <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
              2. เลือกแนวเกมที่อยากเล่น
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'all', label: '🎲 สุ่มทั้งหมด' },
                { id: 'couple', label: '💕 คู่รัก' },
                { id: 'friends', label: '😂 เพื่อนสนิท' },
                { id: 'party', label: '👥 ปาร์ตี้กลุ่ม' },
                { id: 'speed', label: '⚡ ประลองความเร็ว' },
                { id: 'brain', label: '🧠 ทายใจ/ควิซ' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedCategory(cat.id);
                  }}
                  className={`p-2.5 rounded-xl border text-xs font-bold transition-all truncate cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Recommended Game Card */}
          {playerRange === '1' && !recommendedGame ? (
            <div className="p-5 bg-amber-50 rounded-2xl border border-amber-200 text-center mb-6">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="text-xs font-bold text-amber-900">
                DuoPlay ออกแบบมาสำหรับเล่นกับเพื่อนหรือคู่รักเป็นหลัก
              </p>
              <p className="text-[11px] text-amber-700 mt-1">
                แนะนำให้เลือก 2 คนขึ้นไปเพื่อความสนุกสูงสุดครับ! 👥
              </p>
            </div>
          ) : recommendedGame ? (
            <div className="p-4 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-3xl border-2 border-indigo-200 mb-6 relative overflow-hidden">
              <span className="text-[10px] font-black text-indigo-700 bg-white/80 px-2.5 py-0.5 rounded-full uppercase mb-2 inline-block">
                🎲 เกมที่ระบบแนะนำ
              </span>
              <div className="flex items-center gap-3 mt-1">
                <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-md">
                  🎮
                </div>
                <div className="flex-1">
                  <h4 className="font-black text-lg text-slate-900 leading-tight">
                    {recommendedGame.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{recommendedGame.desc}</p>
                  <span className="text-[11px] font-bold text-indigo-600 bg-white px-2 py-0.5 rounded-md mt-1 inline-block border border-indigo-100">
                    👥 รองรับ {recommendedGame.minPlayers}–{recommendedGame.maxPlayers} คน
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleReroll}
              className="w-1/3 py-4 text-xs font-bold rounded-2xl"
              disabled={playerRange === '1' && !recommendedGame}
            >
              <Dice5 className="w-4 h-4 mr-1" /> สุ่มใหม่
            </Button>
            <Button
              onClick={handleStartGame}
              isLoading={loading}
              disabled={!recommendedGame || loading}
              className="flex-1 py-4 text-base font-black rounded-2xl shadow-lg bg-indigo-600 hover:bg-indigo-700"
            >
              สร้างห้องเล่นทันที <Play className="w-4 h-4 ml-1.5 fill-current" />
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
