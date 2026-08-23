import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  onboardingService,
  NAME_PRESETS,
  FTUE_RECOMMENDED_GAMES
} from '../../services/onboardingService';
import { profileService, AVATAR_OPTIONS } from '../../services/profileService';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Gamepad2,
  Users,
  Flame,
  Sparkles,
  ArrowRight,
  Shuffle,
  Check,
  Zap,
  Play,
  X
} from 'lucide-react';
import toast from 'react-hot-toast';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGame?: (gameId: string) => void;
}

export function OnboardingModal({ isOpen, onClose, onSelectGame }: OnboardingModalProps) {
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>('');
  const [avatar, setAvatar] = useState<string>('🐱');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      const profile = profileService.getProfile();
      setName(profile.name === 'ผู้เล่นใหม่' ? '' : profile.name);
      setAvatar(profile.avatar || '🐱');
      setStep(1);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleRandomName = () => {
    sound.playClick();
    const randomName = onboardingService.getRandomPresetName();
    setName(randomName);
    setError('');
  };

  const handleSelectPreset = (preset: string) => {
    sound.playClick();
    setName(preset);
    setError('');
  };

  const handleNextStep = () => {
    sound.playClick();
    if (step === 1) {
      const check = onboardingService.validateName(name || onboardingService.getRandomPresetName());
      if (!check.valid) {
        setError(check.error || 'ชื่อไม่ถูกต้อง');
        return;
      }
      setName(check.cleanName);
      setError('');
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else {
      handleComplete();
    }
  };

  const handleComplete = (selectedGameId?: string) => {
    sound.playSuccess();
    const finalName = name.trim() || onboardingService.getRandomPresetName();
    onboardingService.completeOnboarding(finalName, avatar);
    toast.success(`ยินดีต้อนรับ ${finalName}! พร้อมลุยแล้ว 🎮`);
    onClose();
    if (selectedGameId && onSelectGame) {
      onSelectGame(selectedGameId);
    }
  };

  const handleSkip = () => {
    sound.playClick();
    onboardingService.skipOnboarding();
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm">
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 sm:p-7 w-full max-w-lg relative overflow-hidden flex flex-col max-h-[90vh]"
          role="dialog"
          aria-labelledby="onboarding-title"
        >
          {/* Header & Step Indicator */}
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100 shrink-0">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${
                    s === step
                      ? 'w-7 bg-indigo-600'
                      : s < step
                      ? 'w-3 bg-emerald-500'
                      : 'w-3 bg-slate-200'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleSkip}
              className="text-xs font-bold text-slate-400 hover:text-slate-700 px-2.5 py-1 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
            >
              ข้าม (Skip)
            </button>
          </div>

          <div className="overflow-y-auto pr-1 flex-1">
            {/* ─── STEP 1: WELCOME & NAME SETUP ───────── */}
            {step === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4 text-center py-2"
              >
                <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto shadow-2xs">
                  <Gamepad2 className="w-8 h-8" />
                </div>

                <div>
                  <h3 id="onboarding-title" className="text-xl sm:text-2xl font-black text-slate-900">
                    ยินดีต้อนรับสู่ DuoPlay! 🎮
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    ศูนย์รวม 71+ มินิเกมปาร์ตี้ เล่นกับเพื่อนได้ทุกอุปกรณ์
                  </p>
                </div>

                {/* Avatar Selection */}
                <div>
                  <label className="text-xs font-black text-slate-600 uppercase tracking-wider block mb-2">
                    เลือกตัวละครของคุณ
                  </label>
                  <div className="flex flex-wrap justify-center gap-1.5 max-w-xs mx-auto">
                    {AVATAR_OPTIONS.slice(0, 8).map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setAvatar(av);
                        }}
                        className={`w-10 h-10 rounded-2xl text-xl flex items-center justify-center transition-all cursor-pointer ${
                          avatar === av
                            ? 'bg-indigo-100 border-2 border-indigo-600 scale-110 shadow-2xs'
                            : 'bg-slate-50 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Name Input */}
                <div className="space-y-2 text-left">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-slate-700">ชื่อเล่นของคุณ</label>
                    <button
                      type="button"
                      onClick={handleRandomName}
                      className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                    >
                      <Shuffle className="w-3 h-3" /> สุ่มชื่อ
                    </button>
                  </div>

                  <input
                    type="text"
                    value={name}
                    placeholder="พิมพ์ชื่อของคุณ เช่น Mint, Beam..."
                    maxLength={15}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleNextStep();
                    }}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                  />

                  {error && <p className="text-xs text-rose-500 font-bold">{error}</p>}

                  {/* Name Presets */}
                  <div className="pt-1">
                    <span className="text-[10px] font-bold text-slate-400 block mb-1.5">
                      หรือเลือกชื่อยอดนิยม:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {NAME_PRESETS.slice(0, 6).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl text-xs font-bold text-slate-600 transition-colors cursor-pointer"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 2: MINI 3-CARD GUIDE ───────────── */}
            {step === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4 py-2"
              >
                <div className="text-center">
                  <h3 className="text-lg sm:text-xl font-black text-slate-900">
                    วิธีเล่นง่ายๆ ใน 3 ขั้นตอน ⚡
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    เล่นได้ทันที ไม่ต้องโหลดแอป
                  </p>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start gap-3 p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl">
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-base shrink-0">
                      1
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-indigo-950 flex items-center gap-1">
                        <Gamepad2 className="w-3.5 h-3.5 text-indigo-600" /> เลือกเกมที่ชอบ
                      </h4>
                      <p className="text-[11px] text-indigo-800/80 mt-0.5 leading-relaxed">
                        เลือกจาก 71+ เกมตามหมวดหมู่ ความเร็ว หรือจำนวนผู้เล่น
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 bg-purple-50/70 border border-purple-100 rounded-2xl">
                    <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-base shrink-0">
                      2
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-purple-950 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-purple-600" /> สร้างห้อง & ชวนเพื่อน
                      </h4>
                      <p className="text-[11px] text-purple-800/80 mt-0.5 leading-relaxed">
                        แชร์รหัสห้อง 6 หลัก หรือเปิด QR ให้เพื่อนสแกนเข้าเล่นได้ทันที
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3.5 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shrink-0">
                      3
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-emerald-950 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-emerald-600" /> พร้อมแล้วเริ่มเลย!
                      </h4>
                      <p className="text-[11px] text-emerald-800/80 mt-0.5 leading-relaxed">
                        กดปุ่ม "พร้อมเล่น" แล้วหัวหน้าห้องกดเริ่มเกมเพื่อประลองความสนุก
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ─── STEP 3: FIRST-TIME GAME RECOMMENDATION ─ */}
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4 py-2"
              >
                <div className="text-center">
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 flex items-center justify-center gap-1.5">
                    <Sparkles className="w-5 h-5 text-amber-500" /> เกมแนะนำสำหรับคุณ
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    เลือกเกมเปิดตี้เกมแรกของคุณ หรือเข้าหน้าสำรวจเกมทั้งหมด
                  </p>
                </div>

                <div className="space-y-2.5">
                  {FTUE_RECOMMENDED_GAMES.map((rec) => (
                    <div
                      key={rec.gameId}
                      onClick={() => handleComplete(rec.gameId)}
                      className="p-3.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-2xl transition-all cursor-pointer flex items-center justify-between group"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-xs sm:text-sm text-slate-900 group-hover:text-indigo-950">
                            {rec.name}
                          </span>
                          <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full text-slate-500 border border-slate-200">
                            ⏱️ {rec.duration}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 group-hover:text-indigo-700 mt-0.5">
                          {rec.reason}
                        </p>
                      </div>

                      <Button
                        size="sm"
                        variant="primary"
                        className="text-xs font-bold shrink-0 rounded-xl"
                      >
                        <Play className="w-3.5 h-3.5 mr-1 fill-current" /> เล่นเกมนี้
                      </Button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* Footer Action */}
          <div className="mt-4 pt-3 border-t border-slate-100 shrink-0">
            <Button
              size="lg"
              onClick={handleNextStep}
              className="w-full py-4 text-sm font-black rounded-2xl shadow-md"
            >
              {step === 1 ? (
                <>
                  ถัดไป <ArrowRight className="w-4 h-4 ml-1.5" />
                </>
              ) : step === 2 ? (
                <>
                  ดูเกมแนะนำ <Sparkles className="w-4 h-4 ml-1.5 text-amber-300" />
                </>
              ) : (
                <>
                  เข้าหน้าเกมทั้งหมด (Discovery) <ArrowRight className="w-4 h-4 ml-1.5" />
                </>
              )}
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
