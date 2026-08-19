import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ACHIEVEMENTS,
  Achievement,
  AchievementCategory,
  achievementService,
  UnlockedAchievement
} from '../../services/achievementService';
import { Trophy, X, Lock, CheckCircle2, Sparkles, Flame, Star, Award, Shield } from 'lucide-react';
import { sound } from '../../utils/sound';

interface AchievementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AchievementModal({ isOpen, onClose }: AchievementModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | AchievementCategory>('all');
  const [unlocked, setUnlocked] = useState<Record<string, UnlockedAchievement>>(() =>
    achievementService.getUnlocked()
  );

  useEffect(() => {
    if (isOpen) {
      achievementService.checkAll();
      setUnlocked(achievementService.getUnlocked());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const unlockedCount = Object.keys(unlocked).length;
  const totalCount = ACHIEVEMENTS.length;
  const percentage = Math.round((unlockedCount / totalCount) * 100);

  const filteredAchievements =
    selectedCategory === 'all'
      ? ACHIEVEMENTS
      : ACHIEVEMENTS.filter((a) => a.category === selectedCategory);

  const getRarityBadge = (rarity: string) => {
    switch (rarity) {
      case 'legendary':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'epic':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'rare':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 w-full max-w-2xl max-h-[90vh] flex flex-col relative overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header */}
          <div className="text-center mb-5 shrink-0">
            <div className="w-14 h-14 bg-gradient-to-tr from-amber-400 to-yellow-200 text-yellow-900 rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-md">
              <Trophy className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-black text-slate-900 flex items-center justify-center gap-1.5">
              หอเกียรติยศ (Achievements) <Sparkles className="w-5 h-5 text-amber-500" />
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ปลดล็อกเหรียญรางวัลพิเศษจากการเล่นเกมใน DuoPlay
            </p>

            {/* Overall Progress Bar */}
            <div className="mt-3 max-w-sm mx-auto bg-slate-100 rounded-full h-3.5 p-0.5 border border-slate-200 overflow-hidden relative">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                className="bg-gradient-to-r from-amber-400 to-indigo-600 h-full rounded-full"
              />
            </div>
            <span className="text-[11px] font-bold text-slate-500 mt-1 inline-block">
              ปลดล็อกแล้ว <strong>{unlockedCount}</strong> จาก <strong>{totalCount}</strong> เหรียญ ({percentage}%)
            </span>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex gap-1.5 overflow-x-auto pb-2 mb-4 shrink-0 no-scrollbar">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'games', label: '🎮 การเล่น' },
              { id: 'wins', label: '🏆 ชัยชนะ' },
              { id: 'social', label: '💬 สังคม/ห้อง' },
              { id: 'special', label: '⭐ พิเศษ' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setSelectedCategory(tab.id as any);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Achievements Grid List */}
          <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
            {filteredAchievements.map((item) => {
              const progress = achievementService.getAchievementProgress(item);
              const isUnlocked = progress.isUnlocked;

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center gap-3.5 ${
                    isUnlocked
                      ? 'bg-gradient-to-r from-amber-50/70 to-indigo-50/50 border-amber-200/80 shadow-xs'
                      : 'bg-slate-50/80 border-slate-200 opacity-75'
                  }`}
                >
                  {/* Icon Circle */}
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 shadow-inner select-none ${
                      isUnlocked
                        ? 'bg-white border-2 border-amber-300 ring-2 ring-amber-400/20'
                        : 'bg-slate-200 text-slate-400 grayscale'
                    }`}
                  >
                    {isUnlocked ? item.icon : <Lock className="w-5 h-5 text-slate-400" />}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={`font-black text-sm truncate ${isUnlocked ? 'text-slate-900' : 'text-slate-600'}`}>
                        {item.name}
                      </h4>
                      <span
                        className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full border ${getRarityBadge(
                          item.rarity
                        )}`}
                      >
                        {item.rarity}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{item.desc}</p>

                    {/* Progress indicator */}
                    {!isUnlocked && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-indigo-600 h-full rounded-full"
                            style={{ width: `${(progress.current / progress.max) * 100}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 shrink-0">
                          {progress.current} / {progress.max}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Status icon */}
                  <div className="shrink-0">
                    {isUnlocked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400 bg-white px-2 py-1 rounded-md border border-slate-200">
                        ยังไม่ปลด
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
