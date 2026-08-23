import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useRoomStore } from '../../store/roomStore';
import { profileService } from '../../services/profileService';
import { recentGameService } from '../../services/recentGameService';
import {
  gameDiscoveryService,
  CanonicalCategory,
  GameDiscoveryMetadata,
  DeviceType,
  PlayerFilterRange,
  QuickPlayResult
} from '../../services/gameDiscoveryService';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Zap,
  Users,
  Play,
  X,
  Sparkles,
  Dice5,
  Smartphone,
  Monitor,
  Tablet,
  CheckCircle2,
  Filter,
  Info
} from 'lucide-react';
import toast from 'react-hot-toast';

interface QuickPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function QuickPlayModal({ isOpen, onClose }: QuickPlayModalProps) {
  const navigate = useNavigate();
  const createRoom = useRoomStore((state) => state.createRoom);
  const loading = useRoomStore((state) => state.loading);

  const [playerRange, setPlayerRange] = useState<PlayerFilterRange>('2');
  const [selectedCategory, setSelectedCategory] = useState<CanonicalCategory | 'all'>('all');
  const [device, setDevice] = useState<DeviceType>(() => gameDiscoveryService.detectCurrentDevice());
  const [quickPlayResult, setQuickPlayResult] = useState<QuickPlayResult | null>(null);

  const categories = gameDiscoveryService.getCanonicalCategories();

  useEffect(() => {
    if (isOpen) {
      findRecommendation();
    }
  }, [isOpen, playerRange, selectedCategory, device]);

  if (!isOpen) return null;

  const getNumericPlayerCount = (): number => {
    if (playerRange === '2') return 2;
    if (playerRange === '3-4') return 4;
    if (playerRange === '5-8') return 6;
    return 10;
  };

  const findRecommendation = () => {
    const count = getNumericPlayerCount();
    const catList = selectedCategory === 'all' ? undefined : [selectedCategory];

    const result = gameDiscoveryService.getQuickPlayRecommendation({
      playerCount: count,
      device,
      categories: catList,
      excludeRecentCount: 3
    });

    setQuickPlayResult(result);
  };

  const handleReroll = () => {
    sound.playReaction();
    findRecommendation();
  };

  const handleStartGame = async () => {
    if (!quickPlayResult?.selectedGame) return;
    const game = quickPlayResult.selectedGame;
    sound.playSuccess();

    try {
      const profile = profileService.getProfile();
      const hostName = profile.name || 'ผู้เล่น';

      // Save discovery history safely (no game state)
      recentGameService.addRecentGame(game.id);

      const result = await createRoom(hostName, game.id);
      if (result?.room) {
        onClose();
        navigate(`/room/${result.room.roomId}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถสร้างห้องได้');
    }
  };

  const selectedGame = quickPlayResult?.selectedGame;
  const scoreBreakdown = quickPlayResult?.breakdown;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 15 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 sm:p-7 w-full max-w-lg relative overflow-hidden max-h-[92vh] flex flex-col"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer z-10"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title Header */}
          <div className="text-center mb-4 shrink-0">
            <span className="text-[11px] font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1 border border-amber-200">
              <Zap className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> Smart Match Engine
            </span>
            <h2 className="text-2xl font-black text-slate-900 mt-1.5 flex items-center justify-center gap-1.5">
              ⚡ เล่นด่วน (Quick Play)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              จับคู่เกมที่เหมาะสมที่สุดจาก 71 เกม อิงตามจำนวนผู้เล่น อุปกรณ์ และสไตล์ที่คุณชอบ
            </p>
          </div>

          <div className="overflow-y-auto space-y-4 pr-1 scrollbar-thin">
            {/* Step 1: Select Player Count */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase mb-1.5 flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-600" /> 1. จำนวนผู้เล่นรอบนี้
              </label>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {[
                  { id: '2' as PlayerFilterRange, label: '2 คน', icon: '👫' },
                  { id: '3-4' as PlayerFilterRange, label: '3-4 คน', icon: '👨‍👩‍👦' },
                  { id: '5-8' as PlayerFilterRange, label: '5-8 คน', icon: '🎉' },
                  { id: '9+' as PlayerFilterRange, label: '9+ คน', icon: '👥' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setPlayerRange(item.id);
                    }}
                    className={`p-2.5 rounded-2xl border-2 font-bold text-xs flex flex-col items-center gap-0.5 transition-all cursor-pointer ${
                      playerRange === item.id
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-900 shadow-xs ring-2 ring-indigo-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Select Device */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase mb-1.5 flex items-center gap-1">
                <Smartphone className="w-3.5 h-3.5 text-indigo-600" /> 2. อุปกรณ์ที่ใช้งาน
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'mobile' as DeviceType, label: 'มือถือ', icon: Smartphone },
                  { id: 'desktop' as DeviceType, label: 'คอมพิวเตอร์', icon: Monitor },
                  { id: 'tablet' as DeviceType, label: 'แท็บเล็ต', icon: Tablet },
                ].map((dev) => {
                  const Icon = dev.icon;
                  return (
                    <button
                      key={dev.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setDevice(dev.id);
                      }}
                      className={`p-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        device === dev.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{dev.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Select Category */}
            <div>
              <label className="block text-[11px] font-black text-slate-700 uppercase mb-1.5 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5 text-indigo-600" /> 3. สไตล์เกมที่ต้องการ
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1 bg-slate-50 rounded-2xl border border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedCategory('all');
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  🎲 สุ่มทุกหมวด
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setSelectedCategory(cat.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat.emoji}</span> {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Recommended Game Preview Card */}
            {selectedGame ? (
              <div className="p-4 bg-gradient-to-br from-indigo-50/90 via-purple-50/70 to-pink-50/50 rounded-3xl border-2 border-indigo-200/90 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-indigo-700 bg-white/90 px-2.5 py-0.5 rounded-full uppercase inline-flex items-center gap-1 border border-indigo-100">
                    <Sparkles className="w-3 h-3 text-indigo-500" /> แนะนำคะแนน {scoreBreakdown?.finalScore || 9.5}/15
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    ⏱️ {selectedGame.estimatedDuration}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
                    🎮
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-black text-base text-slate-900 truncate">
                        {selectedGame.name}
                      </h4>
                      {selectedGame.isNew && (
                        <span className="text-[9px] font-black bg-emerald-500 text-white px-1.5 py-0.5 rounded-md uppercase">
                          NEW
                        </span>
                      )}
                      {selectedGame.isPopular && (
                        <span className="text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.5 rounded-md uppercase">
                          HOT
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{selectedGame.desc}</p>
                    
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span className="text-[10px] font-bold text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-100">
                        👥 {selectedGame.minPlayers}–{selectedGame.maxPlayers} คน
                      </span>
                      <span className="text-[10px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                        {selectedGame.difficulty === 'easy' ? '🟢 เล่นง่าย' : selectedGame.difficulty === 'normal' ? '🟡 ปานกลาง' : '🔴 ท้าทาย'}
                      </span>
                    </div>
                  </div>
                </div>

                {scoreBreakdown?.reason && (
                  <div className="mt-2.5 pt-2 border-t border-indigo-100/80 text-[11px] text-indigo-950 font-medium flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                    <span>{scoreBreakdown.reason}</span>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-3 mt-2 border-t border-slate-100 shrink-0">
            <Button
              variant="outline"
              onClick={handleReroll}
              className="w-1/3 py-3.5 text-xs font-bold rounded-2xl cursor-pointer"
            >
              <Dice5 className="w-4 h-4 mr-1" /> สุ่มอีกรอบ
            </Button>
            <Button
              onClick={handleStartGame}
              isLoading={loading}
              disabled={!selectedGame || loading}
              className="flex-1 py-3.5 text-sm sm:text-base font-black rounded-2xl shadow-lg bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              สร้างห้องเล่นทันที <Play className="w-4 h-4 ml-1.5 fill-current" />
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
