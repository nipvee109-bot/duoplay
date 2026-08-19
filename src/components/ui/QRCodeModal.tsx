import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import QRCode from 'qrcode';
import { Button } from './Button';
import { Copy, Share2, X, QrCode, Smartphone, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { sound } from '../../utils/sound';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomCode: string;
  gameName?: string;
}

export function QRCodeModal({ isOpen, onClose, roomCode, gameName }: QRCodeModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const inviteUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/join?code=${roomCode}`
    : `https://duoplay.app/join?code=${roomCode}`;

  useEffect(() => {
    if (isOpen && canvasRef.current && roomCode) {
      QRCode.toCanvas(
        canvasRef.current,
        inviteUrl,
        {
          width: 220,
          margin: 2,
          color: {
            dark: '#1e1b4b', // Dark Indigo
            light: '#ffffff',
          },
        },
        (error) => {
          if (error) console.error('QR Code error:', error);
        }
      );
    }
  }, [isOpen, inviteUrl, roomCode]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    sound.playClick();
    navigator.clipboard.writeText(roomCode);
    toast.success('คัดลอกรหัสห้องแล้ว');
  };

  const handleCopyLink = () => {
    sound.playClick();
    navigator.clipboard.writeText(inviteUrl);
    toast.success('คัดลอกลิงก์สำหรับเพื่อนแล้ว');
  };

  const handleShare = async () => {
    sound.playClick();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `มาร่วมเล่นเกม ${gameName || 'DuoPlay'} กัน!`,
          text: `รหัสห้อง: ${roomCode}`,
          url: inviteUrl,
        });
      } catch (err) {
        console.log('Share canceled or failed', err);
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-8 w-full max-w-sm text-center relative overflow-hidden"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase mb-2 inline-flex items-center gap-1">
            <QrCode className="w-3.5 h-3.5" /> สแกนเข้าร่วมห้อง
          </span>

          <h3 className="text-xl font-black text-slate-900 mt-1 mb-0.5">
            {gameName || 'DuoPlay Party'}
          </h3>
          <p className="text-xs text-slate-500 mb-4 flex items-center justify-center gap-1">
            <Smartphone className="w-3.5 h-3.5" /> ยกกล้องมือถือสแกนเพื่อเข้าห้องทันที
          </p>

          {/* QR Code Canvas */}
          <div className="p-3 bg-white border-2 border-indigo-100 rounded-2xl shadow-inner inline-block mb-4">
            <canvas ref={canvasRef} className="rounded-lg max-w-full" />
          </div>

          {/* Room Code Badge */}
          <div className="mb-5 p-3 bg-indigo-50/70 border border-indigo-100 rounded-2xl">
            <span className="text-[11px] font-bold text-slate-400 uppercase block">หรือกรอกรหัสห้อง</span>
            <span className="text-3xl font-black tracking-widest text-indigo-600 font-mono select-all">
              {roomCode}
            </span>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyCode} className="rounded-xl text-xs font-bold">
              <Copy className="w-3.5 h-3.5 mr-1" /> คัดลอกรหัส
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopyLink} className="rounded-xl text-xs font-bold">
              <Copy className="w-3.5 h-3.5 mr-1" /> คัดลอกลิงก์
            </Button>
            <Button size="sm" onClick={handleShare} className="col-span-2 rounded-xl text-xs font-bold py-2.5 shadow-md">
              <Share2 className="w-3.5 h-3.5 mr-1.5" /> แชร์ลิงก์ให้เพื่อน 🚀
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
