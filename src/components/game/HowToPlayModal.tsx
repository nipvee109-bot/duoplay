import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, HelpCircle, Users, Clock, Trophy, Sparkles, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/Button';
import { getGameDefinition } from '../../games/gameDefinitions';
import { sound } from '../../utils/sound';

interface HowToPlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameId: string;
}

export function HowToPlayModal({ isOpen, onClose, gameId }: HowToPlayModalProps) {
  if (!isOpen) return null;

  const def = getGameDefinition(gameId as any) || {
    name: 'DuoPlay Game',
    desc: 'เกมปาร์ตี้สนุกๆ ร่วมเล่นกับเพื่อนและคนพิเศษ',
    icon: '🎮',
    category: 'friends',
    minPlayers: 2,
    maxPlayers: 8,
  };

  const description = def.desc || (def as any).description || 'เกมปาร์ตี้สนุกๆ ร่วมเล่นกับเพื่อนและคนพิเศษ';

  const handleClose = () => {
    sound.playClick();
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative max-h-[90vh] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="ปิดหน้าต่างวิธีเล่น"
            className="absolute top-5 right-5 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl p-2.5 bg-indigo-50 rounded-2xl border border-indigo-100">
              {def.icon || '🎮'}
            </span>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full">
                วิธีเล่น
              </span>
              <h2 id="how-to-play-title" className="text-xl font-black text-slate-800 leading-tight">
                {def.name}
              </h2>
            </div>
          </div>

          <p className="text-sm text-slate-600 mb-5 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100">
            {description}
          </p>

          {/* Key Stats Bar */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <div className="bg-indigo-50/50 p-3 rounded-2xl border border-indigo-100 flex items-center gap-2.5">
              <Users className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400">ผู้เล่น</p>
                <p className="text-xs font-black text-slate-700">{def.minPlayers}–{def.maxPlayers} คน</p>
              </div>
            </div>
            <div className="bg-amber-50/50 p-3 rounded-2xl border border-amber-100 flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <p className="text-[10px] font-bold text-slate-400">เวลาโดยประมาณ</p>
                <p className="text-xs font-black text-slate-700">3–5 นาที</p>
              </div>
            </div>
          </div>

          {/* Step-by-Step Instructions */}
          <div className="space-y-3 mb-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> ขั้นตอนการเล่น
            </h3>

            <div className="flex gap-3 items-start bg-slate-50 p-3 rounded-xl">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                1
              </span>
              <div>
                <h4 className="text-xs font-bold text-slate-800">อ่านโจทย์ประจำรอบ</h4>
                <p className="text-[11px] text-slate-500">ผู้เล่นทุกคนจะเห็นโจทย์หรือคำถามเดียวกันพร้อมกัน</p>
              </div>
            </div>

            <div className="flex gap-3 items-start bg-slate-50 p-3 rounded-xl">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                2
              </span>
              <div>
                <h4 className="text-xs font-bold text-slate-800">ส่งคำตอบหรือเลือกตัวเลือก</h4>
                <p className="text-[11px] text-slate-500">พิมพ์คำตอบ หรือคลิกตัวเลือกที่ตรงใจภายในเวลาที่กำหนด</p>
              </div>
            </div>

            <div className="flex gap-3 items-start bg-slate-50 p-3 rounded-xl">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                3
              </span>
              <div>
                <h4 className="text-xs font-bold text-slate-800">ดูผลลัพธ์และสะสมคะแนน</h4>
                <p className="text-[11px] text-slate-500">เมื่อทุกคนตอบครบ ระบบจะเฉลยคำตอบและมอบคะแนนให้ผู้ชนะ</p>
              </div>
            </div>
          </div>

          {/* Goal & Winning */}
          <div className="flex items-center gap-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-2xl mb-6">
            <Trophy className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-xs font-bold">
              เป้าหมาย: ผู้ที่ทำคะแนนได้สูงสุดเมื่อจบรอบทั้งหมดจะเป็นแชมเปียน 🏆
            </div>
          </div>

          <Button
            size="lg"
            onClick={handleClose}
            className="w-full py-3.5 text-sm font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-md"
          >
            เข้าใจแล้ว เริ่มสนุกกันเลย! 🚀
          </Button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
