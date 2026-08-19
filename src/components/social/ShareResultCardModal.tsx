import React, { useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import { analytics } from '../../services/analyticsService';
import {
  Download,
  Share2,
  X,
  Sparkles,
  Trophy,
  Flame,
  CheckCircle2,
  Camera
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ShareResultCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameName: string;
  winnerName: string;
  winnerAvatar: string;
  score: number;
  winStreak?: number;
}

export function ShareResultCardModal({
  isOpen,
  onClose,
  gameName,
  winnerName,
  winnerAvatar,
  score,
  winStreak = 1,
}: ShareResultCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      generateCanvas();
      analytics.track('RESULT_CARD_GENERATED', { gameName, score });
    }
  }, [isOpen, gameName, winnerName, score, winStreak]);

  if (!isOpen) return null;

  const generateCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Card Dimensions: 1080 x 1350 (4:5 Social Media Story size)
    canvas.width = 1080;
    canvas.height = 1350;

    // 1. Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
    gradient.addColorStop(0, '#1e1b4b'); // Deep indigo/slate
    gradient.addColorStop(0.5, '#312e81');
    gradient.addColorStop(1, '#0f172a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1350);

    // Decorative glow circles
    ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
    ctx.beginPath();
    ctx.arc(200, 200, 300, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
    ctx.beginPath();
    ctx.arc(880, 1000, 350, 0, Math.PI * 2);
    ctx.fill();

    // 2. DuoPlay Header Logo & Badge
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎮 DuoPlay', 540, 160);

    ctx.fillStyle = '#a5b4fc';
    ctx.font = '600 32px Prompt, sans-serif';
    ctx.fillText('PARTY & COUPLE MULTIPLAYER GAMES', 540, 220);

    // 3. Inner Card Box
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 4;
    ctx.roundRect(100, 280, 880, 880, 48);
    ctx.fill();
    ctx.stroke();

    // Trophy Icon and Game Name
    ctx.font = '80px serif';
    ctx.fillText('🏆', 540, 400);

    ctx.fillStyle = '#fbbf24'; // Amber
    ctx.font = '800 48px Prompt, sans-serif';
    ctx.fillText(gameName.toUpperCase(), 540, 480);

    // Winner Avatar
    ctx.font = '120px serif';
    ctx.fillText(winnerAvatar || '👑', 540, 630);

    // Winner Name
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 60px Prompt, sans-serif';
    ctx.fillText(winnerName, 540, 720);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 30px Prompt, sans-serif';
    ctx.fillText('WINNER / อันดับ 1', 540, 770);

    // Score Banner
    ctx.fillStyle = '#4f46e5';
    ctx.roundRect(240, 830, 600, 130, 32);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px Prompt, sans-serif';
    ctx.fillText(`${score} POINTS`, 540, 920);

    // Streak Pill
    if (winStreak > 1) {
      ctx.fillStyle = '#f43f5e';
      ctx.roundRect(360, 990, 360, 60, 20);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 28px Prompt, sans-serif';
      ctx.fillText(`🔥 ${winStreak} WIN STREAK`, 540, 1032);
    }

    // 4. Footer CTA
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 36px Prompt, sans-serif';
    ctx.fillText('Can you beat me? มาประลองกันที่ 👇', 540, 1220);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px Prompt, sans-serif';
    ctx.fillText('duoplay.app', 540, 1280);

    setDataUrl(canvas.toDataURL('image/png'));
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    sound.playSuccess();
    const link = document.createElement('a');
    link.download = `DuoPlay_Result_${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    toast.success('บันทึกรูปภาพสำเร็จ! 📥');
    analytics.track('RESULT_CARD_DOWNLOADED', { gameName, score });
  };

  const handleShare = async () => {
    sound.playClick();
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (navigator.share && canvas.toBlob) {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'duoplay-result.png', { type: 'image/png' });
        try {
          await navigator.share({
            title: `ผลการแข่งขัน ${gameName} - DuoPlay`,
            text: `🏆 ${winnerName} คว้าแชมป์ในเกม ${gameName} ด้วยคะแนน ${score} แต้ม! มาประลองกันที่ ${window.location.origin}`,
            files: [file],
          });
          analytics.track('RESULT_CARD_SHARED', { method: 'web_share_file' });
        } catch {
          // Fallback download if share cancelled or unsupported files
          handleDownload();
        }
      });
    } else {
      handleDownload();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 max-w-sm w-full text-center relative overflow-hidden"
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase inline-flex items-center gap-1 mb-3">
            <Camera className="w-3.5 h-3.5" /> SHARE RESULT STORY CARD
          </span>

          <h3 className="text-lg font-black text-slate-900 mb-3">การ์ดสรุปผลการแข่งขัน 📸</h3>

          {/* Hidden Canvas for High-Res Generation */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Image Preview */}
          {dataUrl ? (
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md mb-4 max-h-[380px]">
              <img src={dataUrl} alt="DuoPlay Result Card" className="w-full h-auto object-cover" />
            </div>
          ) : (
            <div className="h-64 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 text-xs font-bold animate-pulse mb-4">
              กำลังสร้างภาพผลการแข่งขัน...
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={handleShare} size="sm" className="rounded-xl py-3.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700">
              <Share2 className="w-3.5 h-3.5 mr-1" /> แชร์ลงสตอรี่
            </Button>
            <Button onClick={handleDownload} variant="outline" size="sm" className="rounded-xl py-3.5 text-xs font-bold">
              <Download className="w-3.5 h-3.5 mr-1" /> บันทึกภาพ
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
