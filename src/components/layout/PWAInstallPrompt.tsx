import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Sparkles, Smartphone } from 'lucide-react';
import { sound } from '../../utils/sound';

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if already installed / standalone
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) {
      return;
    }

    const dismissed = localStorage.getItem('duoplay_pwa_dismissed');
    if (dismissed && Date.now() - Number(dismissed) < 86400000 * 3) {
      // Dismissed within last 3 days
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsVisible(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    sound.playSuccess();
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsVisible(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    sound.playClick();
    setIsVisible(false);
    localStorage.setItem('duoplay_pwa_dismissed', String(Date.now()));
  };

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        className="fixed bottom-20 left-4 right-4 md:left-auto md:right-8 md:bottom-8 z-40 max-w-sm bg-white/95 backdrop-blur-md border border-indigo-100 shadow-2xl rounded-3xl p-4 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-md">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-black text-slate-900 flex items-center gap-1">
              ติดตั้ง DuoPlay <Sparkles className="w-3 h-3 text-amber-500" />
            </div>
            <div className="text-[11px] text-slate-500 font-medium">เล่นเต็มจอ โหลดไว ไม่เปลืองเน็ต</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleInstall}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1 shadow-xs"
          >
            <Download className="w-3.5 h-3.5" /> ติดตั้ง
          </button>
          <button
            onClick={handleDismiss}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl transition-colors"
            title="ปิด"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
