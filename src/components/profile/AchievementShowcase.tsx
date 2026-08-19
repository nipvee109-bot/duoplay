import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Plus, Check, X, Sparkles, Award } from 'lucide-react';
import { ACHIEVEMENTS, Achievement, achievementService } from '../../services/achievementService';
import { trackEvent } from '../../services/analyticsService';
import { sound } from '../../utils/sound';

const SHOWCASE_STORAGE_KEY = 'duoplay_achievement_showcase';

interface AchievementShowcaseProps {
  editable?: boolean;
}

export function AchievementShowcase({ editable = true }: AchievementShowcaseProps) {
  const [showcaseIds, setShowcaseIds] = useState<string[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [unlockedMap, setUnlockedMap] = useState<Record<string, number>>({});

  useEffect(() => {
    // Load showcase IDs
    try {
      const raw = localStorage.getItem(SHOWCASE_STORAGE_KEY);
      if (raw) {
        setShowcaseIds(JSON.parse(raw));
      } else {
        // Defaults: first unlocked or common
        setShowcaseIds(['first_match']);
      }
    } catch {
      setShowcaseIds(['first_match']);
    }

    // Load unlocked
    const unlocked = achievementService.getUnlocked();
    const map: Record<string, number> = {};
    Object.values(unlocked).forEach((u) => {
      if (u && u.id) {
        map[u.id] = u.unlockedAt;
      }
    });
    setUnlockedMap(map);
  }, []);

  const saveShowcase = (newIds: string[]) => {
    setShowcaseIds(newIds);
    try {
      localStorage.setItem(SHOWCASE_STORAGE_KEY, JSON.stringify(newIds));
      trackEvent('ACHIEVEMENT_SHOWCASE_UPDATED', { achievementId: newIds.join(',') });
    } catch {}
  };

  const handleToggleAchievement = (id: string) => {
    sound.playClick();
    if (showcaseIds.includes(id)) {
      saveShowcase(showcaseIds.filter((item) => item !== id));
    } else {
      if (showcaseIds.length >= 3) {
        // Replace last item
        saveShowcase([...showcaseIds.slice(0, 2), id]);
      } else {
        saveShowcase([...showcaseIds, id]);
      }
    }
  };

  const showcaseAchievements = showcaseIds
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
    .filter(Boolean) as Achievement[];

  return (
    <div className="w-full bg-white rounded-3xl p-5 border border-slate-100 shadow-sm">
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-black text-slate-800">ตราความสำเร็จเด่น (Showcase)</h3>
        </div>
        {editable && (
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsModalOpen(true);
            }}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-xl transition-colors cursor-pointer"
          >
            แก้ไขตรา (3/3)
          </button>
        )}
      </div>

      {/* 3 Badge Slots */}
      <div className="grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((idx) => {
          const item = showcaseAchievements[idx];
          if (item) {
            return (
              <div
                key={item.id}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center relative group"
              >
                <span className="text-2xl mb-1">{item.icon}</span>
                <span className="text-xs font-black text-slate-800 truncate w-full">{item.name}</span>
                <span className="text-[10px] text-slate-400 font-medium truncate w-full">{item.desc}</span>
              </div>
            );
          }

          return (
            <button
              key={`empty-${idx}`}
              type="button"
              onClick={() => {
                if (editable) {
                  sound.playClick();
                  setIsModalOpen(true);
                }
              }}
              className="flex flex-col items-center justify-center p-3 rounded-2xl border-2 border-dashed border-slate-200 hover:border-indigo-300 bg-slate-50/50 text-slate-400 transition-colors h-24 cursor-pointer"
            >
              <Plus className="w-5 h-5 mb-1" />
              <span className="text-[11px] font-bold">เพิ่มตรา</span>
            </button>
          );
        })}
      </div>

      {/* Edit Showcase Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div>
                  <h3 className="text-base font-black text-slate-800">เลือกตราความสำเร็จเด่น</h3>
                  <p className="text-xs text-slate-400">เลือกแสดงได้สูงสุด 3 ตรา</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {ACHIEVEMENTS.map((ach) => {
                  const isSelected = showcaseIds.includes(ach.id);
                  const isUnlocked = Boolean(unlockedMap[ach.id]);

                  return (
                    <button
                      key={ach.id}
                      type="button"
                      onClick={() => handleToggleAchievement(ach.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/70 shadow-xs'
                          : 'border-slate-100 hover:bg-slate-50'
                      } ${!isUnlocked ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl p-2 bg-white rounded-xl shadow-xs shrink-0">{ach.icon}</span>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-slate-800 truncate">{ach.name}</h4>
                          <p className="text-[11px] text-slate-500 truncate">{ach.desc}</p>
                        </div>
                      </div>

                      <div className="shrink-0 ml-2">
                        {isSelected ? (
                          <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                            <Check size={14} />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-slate-200" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 mt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm rounded-2xl shadow-md cursor-pointer"
                >
                  บันทึกตราเด่น ({showcaseIds.length}/3)
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
