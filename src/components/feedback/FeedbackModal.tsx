import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import { analytics } from '../../services/analyticsService';
import {
  MessageSquare,
  Bug,
  Lightbulb,
  Heart,
  HelpCircle,
  X,
  Send,
  CheckCircle2,
  Copy
} from 'lucide-react';
import toast from 'react-hot-toast';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  gameId?: string;
  roomId?: string;
}

type FeedbackType = 'bug' | 'idea' | 'love' | 'usability' | 'other';

const FEEDBACK_KEY = 'duoplay_user_feedback';

export function FeedbackModal({ isOpen, onClose, gameId, roomId }: FeedbackModalProps) {
  const [type, setType] = useState<FeedbackType>('idea');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    sound.playSuccess();

    const feedbackEntry = {
      id: `fb_${Date.now()}`,
      type,
      message: message.trim(),
      gameId: gameId || 'general',
      roomId: roomId || null,
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      timestamp: Date.now(),
    };

    // Store in local buffer
    try {
      const raw = localStorage.getItem(FEEDBACK_KEY);
      const list = raw ? JSON.parse(raw) : [];
      localStorage.setItem(FEEDBACK_KEY, JSON.stringify([feedbackEntry, ...list]));
    } catch {}

    analytics.track('PAGE_VIEW', { source: 'feedback_submitted', feedbackType: type });
    setIsSubmitted(true);
  };

  const handleCopyFeedback = () => {
    sound.playClick();
    const text = `[DuoPlay Feedback - ${type.toUpperCase()}]\nGame: ${gameId || 'All'}\nMessage: ${message}`;
    navigator.clipboard.writeText(text);
    toast.success('คัดลอกข้อความสำหรับส่งให้ทีมงานแล้ว! 📋');
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setMessage('');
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
            className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {isSubmitted ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-3 shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-1">ขอบคุณสำหรับความคิดเห็น!</h3>
              <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                ทุกคำแนะนำและรายงานปัญหาช่วยให้ DuoPlay พัฒนาให้ดียิ่งขึ้นสำหรับทุกคน 💖
              </p>
              <div className="flex flex-col gap-2">
                <Button onClick={handleCopyFeedback} variant="outline" size="sm" className="rounded-xl py-3 text-xs font-bold">
                  <Copy className="w-3.5 h-3.5 mr-1" /> คัดลอกข้อความ
                </Button>
                <Button onClick={handleReset} size="sm" className="rounded-xl py-3 text-xs font-bold">
                  ปิดหน้าต่าง
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">ส่งข้อเสนอแนะ / แจ้งปัญหา</h3>
                  <p className="text-[11px] text-slate-500">ช่วยเราพัฒนา DuoPlay ให้ดียิ่งขึ้น</p>
                </div>
              </div>

              {/* Feedback Type Selector */}
              <div className="mb-4">
                <label className="block text-[11px] font-bold text-slate-500 mb-2">ประเภทข้อความ</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'idea', label: '💡 ไอเดีย', icon: Lightbulb },
                    { id: 'bug', label: '🐛 พบบั๊ก', icon: Bug },
                    { id: 'love', label: '❤️ ชอบเกม', icon: Heart },
                    { id: 'usability', label: '😕 ใช้งานยาก', icon: HelpCircle },
                    { id: 'other', label: '⭐ อื่นๆ', icon: MessageSquare },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setType(t.id as FeedbackType);
                      }}
                      className={`p-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center ${
                        type === t.id
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Input */}
              <div className="mb-4">
                <label className="block text-[11px] font-bold text-slate-500 mb-1.5">รายละเอียดข้อความ</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="พิมพ์ข้อความของคุณที่นี่ เช่น เสนอเกมใหม่, พบจุดที่เล่นไม่ได้บนมือถือ..."
                  className="w-full p-3.5 border border-slate-200 rounded-2xl bg-white text-xs placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 shadow-2xs resize-none"
                />
              </div>

              <div className="flex gap-2">
                <Button type="submit" size="lg" className="w-full py-4 text-xs font-black shadow-md bg-indigo-600 hover:bg-indigo-700">
                  <Send className="w-3.5 h-3.5 mr-1.5" /> ส่งความคิดเห็น
                </Button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
