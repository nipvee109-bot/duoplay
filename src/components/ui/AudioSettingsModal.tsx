import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { sound, AudioSettings } from '../../utils/sound';
import { Volume2, VolumeX, Music, Bell, X, Check } from 'lucide-react';
import { Button } from './Button';

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AudioSettingsModal({ isOpen, onClose }: AudioSettingsModalProps) {
  const [settings, setSettings] = useState<AudioSettings>(() => ({ ...sound.settings }));

  useEffect(() => {
    const handleUpdate = () => setSettings({ ...sound.settings });
    window.addEventListener('duoplay_audio_settings_updated', handleUpdate);
    return () => window.removeEventListener('duoplay_audio_settings_updated', handleUpdate);
  }, []);

  if (!isOpen) return null;

  const handleMasterVolume = (val: number) => {
    sound.updateSettings({ masterVolume: val });
  };

  const handleMusicVolume = (val: number) => {
    sound.updateSettings({ musicVolume: val });
  };

  const handleSfxVolume = (val: number) => {
    sound.updateSettings({ sfxVolume: val });
  };

  const handleToggleMaster = () => {
    sound.toggle();
  };

  const handleToggleMusic = () => {
    sound.toggleMusic();
  };

  const handleToggleSfx = () => {
    sound.toggleSfx();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 15 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 w-full max-w-md relative overflow-hidden"
          role="dialog"
          aria-labelledby="audio-settings-title"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="ปิดการตั้งค่าเสียง"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-2 shadow-2xs">
              <Volume2 className="w-6 h-6" />
            </div>
            <h3 id="audio-settings-title" className="text-xl font-black text-slate-900">
              การตั้งค่าเสียง (Audio Settings)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ปรับระดับเสียงเอฟเฟกต์และดนตรีประกอบตามความชอบ
            </p>
          </div>

          <div className="space-y-4">
            {/* Master Volume */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Volume2 className="w-4 h-4 text-indigo-600" /> ระดับเสียงหลัก (Master)
                </span>
                <button
                  type="button"
                  onClick={handleToggleMaster}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    settings.masterMuted
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {settings.masterMuted ? 'ปิดเสียงอยู่' : 'เปิดเสียง'}
                </button>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.masterVolume}
                disabled={settings.masterMuted}
                onChange={(e) => handleMasterVolume(parseFloat(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* Music Volume */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-indigo-600" /> ดนตรีประกอบ (Music BGM)
                </span>
                <button
                  type="button"
                  onClick={handleToggleMusic}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    settings.musicMuted
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {settings.musicMuted ? 'ปิดเพลง' : 'เปิดเพลง'}
                </button>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.musicVolume}
                disabled={settings.musicMuted || settings.masterMuted}
                onChange={(e) => handleMusicVolume(parseFloat(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* SFX Volume */}
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-indigo-600" /> เสียงเอฟเฟกต์ (Sound Effects)
                </span>
                <button
                  type="button"
                  onClick={handleToggleSfx}
                  className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    settings.sfxMuted
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}
                >
                  {settings.sfxMuted ? 'ปิดเอฟเฟกต์' : 'เปิดเอฟเฟกต์'}
                </button>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.sfxVolume}
                disabled={settings.sfxMuted || settings.masterMuted}
                onChange={(e) => handleSfxVolume(parseFloat(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100">
            <Button onClick={onClose} className="w-full py-3.5 text-xs font-black rounded-2xl">
              <Check className="w-4 h-4 mr-1.5" /> บันทึกและเรียบร้อย
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
