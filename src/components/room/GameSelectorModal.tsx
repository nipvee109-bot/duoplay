import React, { useState } from 'react';
import { GAME_DEFINITIONS } from '../../games/gameDefinitions';
import type { GameType } from '../../types';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Gamepad2,
  Search,
  Users,
  Sparkles,
  X,
  Shuffle,
  Flame,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface GameSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGame: (gameId: GameType) => void;
  currentGameId?: string;
}

export function GameSelectorModal({
  isOpen,
  onClose,
  onSelectGame,
  currentGameId,
}: GameSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  if (!isOpen) return null;

  // Filter production vs canary games
  const productionGames = GAME_DEFINITIONS.filter(
    (g) => (g.status || 'PRODUCTION') === 'PRODUCTION'
  );
  const canaryGames = GAME_DEFINITIONS.filter((g) => g.status === 'CANARY');
  const basePool = activeCategory === 'canary' ? canaryGames : productionGames;

  const filteredGames = basePool.filter((game) => {
    const matchesSearch =
      game.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      game.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
      game.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      activeCategory === 'all' ||
      activeCategory === 'canary' ||
      game.category === activeCategory ||
      (activeCategory === 'speed' && (game.archetype === 'speed' || game.tags.includes('Speed')));

    return matchesSearch && matchesCategory;
  });

  const handleRandomPick = () => {
    sound.playSuccess();
    const available = productionGames.filter((g) => g.id !== currentGameId);
    const randomGame = available[Math.floor(Math.random() * available.length)];
    if (randomGame) {
      onSelectGame(randomGame.id);
      onClose();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[88vh]"
        >
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-800 text-lg">เลือกเกมใหม่ในห้อง</h3>
                <p className="text-xs text-slate-500 font-medium">
                  เปลี่ยนเกมได้ทันทีโดยไม่ต้องสร้างห้องใหม่ ({productionGames.length} เกมพร้อมเล่น)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search & Filter Bar */}
          <div className="p-4 border-b border-slate-100 space-y-3 bg-white">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อเกม หรือประเภท..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium text-slate-700"
                />
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={handleRandomPick}
                className="font-bold text-xs bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100 px-3.5 rounded-xl shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5 mr-1 text-amber-600" /> สุ่มเกม
              </Button>
            </div>

            {/* Categories */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {[
                { id: 'all', label: `ทั้งหมด (${productionGames.length})` },
                { id: 'couple', label: '💕 กับแฟน' },
                { id: 'friends', label: '😂 กับเพื่อน' },
                { id: 'group', label: '👥 กลุ่มปาร์ตี้' },
                ...(canaryGames.length > 0 ? [{ id: 'canary', label: `🧪 พรีวิว (${canaryGames.length})` }] : []),
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(tab.id);
                    sound.playClick();
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer shrink-0 ${
                    activeCategory === tab.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Game List Grid */}
          <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredGames.length === 0 ? (
              <div className="col-span-full py-12 text-center text-slate-400">
                <Gamepad2 className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p className="text-sm font-medium">ไม่พบเกมที่ตรงกับการค้นหา</p>
              </div>
            ) : (
              filteredGames.map((game) => {
                const isSelected = game.id === currentGameId;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      sound.playSuccess();
                      onSelectGame(game.id);
                      onClose();
                    }}
                    className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-3 relative group ${
                      isSelected
                        ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-500'
                        : 'bg-white border-slate-150 hover:border-indigo-200 hover:bg-indigo-50/30 shadow-2xs'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                      }`}
                    >
                      <Gamepad2 className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1 mb-0.5">
                        <h4 className="font-bold text-slate-800 text-sm truncate">{game.name}</h4>
                        {isSelected && (
                          <span className="text-[10px] font-black bg-indigo-600 text-white px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shrink-0">
                            <Check className="w-3 h-3" /> เกมปัจจุบัน
                          </span>
                        )}
                      </div>
                      <p className="text-slate-500 text-xs line-clamp-1 mb-1.5">{game.desc}</p>
                      <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
                        <span className="flex items-center gap-1">
                          <Users className="w-3 h-3 text-slate-400" />
                          {game.minPlayers}-{game.maxPlayers} คน
                        </span>
                        <span>•</span>
                        <span className="text-indigo-600 font-bold capitalize">{game.category}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
