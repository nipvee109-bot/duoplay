import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { profileService, AVATAR_OPTIONS, GuestProfile } from '../../services/profileService';
import { useRoomStore } from '../../store/roomStore';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import { User, Trophy, Flame, Gamepad2, X, Check, Sparkles } from 'lucide-react';
import { AchievementModal } from '../achievements/AchievementModal';
import { FeedbackModal } from '../feedback/FeedbackModal';
import toast from 'react-hot-toast';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileModal({ isOpen, onClose }: ProfileModalProps) {
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [name, setName] = useState(profile.name);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const updatePlayerName = useRoomStore((state) => state.updatePlayerName);

  useEffect(() => {
    if (isOpen) {
      const p = profileService.getProfile();
      setProfile(p);
      setName(p.name);
      setAvatar(p.avatar);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const levelInfo = profileService.getLevelInfo(profile);
  const winRate = profile.gamesPlayed > 0 ? Math.round((profile.wins / profile.gamesPlayed) * 100) : 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    sound.playSuccess();
    const updated = profileService.saveProfile({
      name: cleanName,
      avatar,
    });
    updatePlayerName(cleanName);
    setProfile(updated);
    toast.success('บันทึกโปรไฟล์เรียบร้อยแล้ว!');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 w-full max-w-md relative overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Title & Level */}
          <div className="text-center mb-5">
            <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-2 text-3xl shadow-inner select-none relative">
              {avatar}
              <span className="absolute -bottom-1.5 -right-1.5 bg-amber-500 text-white font-black text-[10px] px-1.5 py-0.5 rounded-full ring-2 ring-white">
                Lv.{levelInfo.level}
              </span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 flex items-center justify-center gap-1.5">
              {profile.name} <Sparkles className="w-4 h-4 text-amber-500" />
            </h2>
            <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full inline-block mt-0.5">
              {levelInfo.title}
            </span>

            {/* XP Progress Bar */}
            <div className="mt-3 max-w-xs mx-auto">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                <span>XP: {levelInfo.currentXP} / {levelInfo.nextLevelXP}</span>
                <span>{levelInfo.progressPercent}%</span>
              </div>
              <div className="bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                <div
                  className="bg-gradient-to-r from-amber-400 to-indigo-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center mb-3">
            <div>
              <span className="text-[11px] text-slate-400 font-bold block flex items-center justify-center gap-1">
                <Gamepad2 className="w-3 h-3 text-indigo-500" /> เล่นทั้งหมด
              </span>
              <span className="text-sm font-black text-slate-800">{profile.gamesPlayed} เกม</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-bold block flex items-center justify-center gap-1">
                <Trophy className="w-3 h-3 text-amber-500" /> ชนะ (Win Rate)
              </span>
              <span className="text-sm font-black text-emerald-600">
                {profile.wins} ({winRate}%)
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 font-bold block flex items-center justify-center gap-1">
                <Flame className="w-3 h-3 text-rose-500" /> Daily Streak
              </span>
              <span className="text-sm font-black text-amber-600">🔥 {profile.winStreak || 1} วัน</span>
            </div>
          </div>

          {/* Achievement View Button */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowAchievements(true);
            }}
            className="w-full mb-5 py-2.5 px-4 bg-gradient-to-r from-amber-50 to-indigo-50 hover:from-amber-100 hover:to-indigo-100 border border-amber-200/80 rounded-2xl flex items-center justify-between text-xs font-black text-slate-800 transition-all cursor-pointer shadow-2xs"
          >
            <span className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" /> หอเกียรติยศ (Achievements)
            </span>
            <span className="text-indigo-600">ดูเหรียญรางวัล ➔</span>
          </button>

          <AchievementModal
            isOpen={showAchievements}
            onClose={() => setShowAchievements(false)}
          />

          <form onSubmit={handleSave} className="space-y-5">
            {/* Name Input */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                ชื่อที่จะแสดงในเกม
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={20}
                placeholder="เช่น บาส, ปลาย, พิ้งค์"
                required
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl font-bold text-slate-800 focus:border-indigo-500 focus:bg-white outline-none transition-all text-base"
              />
            </div>

            {/* Avatar Selector Grid */}
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-2">
                เลือกรูปประจำตัว (Avatar)
              </label>
              <div className="grid grid-cols-6 gap-2 max-h-40 overflow-y-auto p-1">
                {AVATAR_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setAvatar(emoji);
                    }}
                    className={`h-11 rounded-2xl flex items-center justify-center text-xl transition-all cursor-pointer select-none ${
                      avatar === emoji
                        ? 'bg-indigo-600 text-white ring-2 ring-indigo-500/30 scale-105 shadow-sm'
                        : 'bg-slate-50 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-200'
                    }`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Button */}
            <Button type="submit" size="lg" className="w-full py-5 text-base font-black shadow-lg" disabled={!name.trim()}>
              <Check className="w-4 h-4 mr-1.5" /> บันทึกโปรไฟล์
            </Button>
          </form>

          {/* Profile Actions: Friends & Feedback */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onClose();
                window.location.href = '/friends';
              }}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <User className="w-3.5 h-3.5" /> รายชื่อเพื่อนของฉัน
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowFeedback(true);
              }}
              className="text-[11px] font-bold text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              💬 ส่งความคิดเห็น / แจ้งปัญหา
            </button>
          </div>

          <FeedbackModal
            isOpen={showFeedback}
            onClose={() => setShowFeedback(false)}
          />
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
