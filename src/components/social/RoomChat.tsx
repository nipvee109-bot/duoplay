import React, { useState, useEffect, useRef } from 'react';
import { chatService, ChatMessage } from '../../services/chatService';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  MessageCircle,
  Send,
  X,
  Smile,
  Flame,
  ThumbsUp,
  AlertTriangle
} from 'lucide-react';

import { trackEvent } from '../../services/analyticsService';

interface RoomChatProps {
  roomId: string;
  isOpen: boolean;
  onClose: () => void;
}

const QUICK_RESPONSES = [
  'GG 🏆',
  'Ready! ⚡',
  'LOL 😂',
  'Your turn! 👉',
  'Let\'s rematch! 🔄',
  'Good game! ❤️',
  '🔥 โหดเกิน',
  '👀 สงสัยคนนี้',
];

export function RoomChat({ roomId, isOpen, onClose }: RoomChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (roomId && isOpen) {
      const unsubscribe = chatService.subscribeToMessages(roomId, (msgs) => {
        setMessages(msgs);
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      });
      return () => unsubscribe();
    }
  }, [roomId, isOpen]);

  if (!isOpen) return null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    chatService.sendMessage(roomId, inputText);
    setInputText('');
  };

  const handleQuickSend = (text: string) => {
    sound.playClick();
    trackEvent('QUICK_REACTION_SENT', { roomId, action: text });
    chatService.sendMessage(roomId, text);
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-slide-up max-h-[480px]">
      {/* Chat Header */}
      <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-indigo-400" />
          <span className="font-black text-xs">แชทในห้อง (Room Chat)</span>
        </div>
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages List */}
      <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5 min-h-[220px] max-h-[260px] bg-slate-50 text-xs">
        {messages.length === 0 ? (
          <div className="text-center py-8 text-slate-400 font-medium">
            ยังไม่มีข้อความ... เริ่มทักทายเพื่อนๆ ได้เลย! 👋
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="flex items-start gap-2">
              <span className="text-base select-none shrink-0">{m.senderAvatar || '🐱'}</span>
              <div className="bg-white p-2.5 rounded-2xl border border-slate-100 shadow-2xs max-w-[80%]">
                <span className="font-bold text-[10px] text-indigo-600 block mb-0.5">{m.senderName}</span>
                <p className="text-slate-800 break-words leading-relaxed font-medium">{m.text}</p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reactions Bar */}
      <div className="p-2 bg-white border-t border-slate-100 flex gap-1 overflow-x-auto scrollbar-none">
        {QUICK_RESPONSES.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleQuickSend(q)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 rounded-xl text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSend} className="p-2.5 bg-white border-t border-slate-100 flex gap-1.5">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          maxLength={200}
          placeholder="พิมพ์ข้อความ (ไม่เกิน 200 ตัวอักษร)..."
          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
        />
        <Button type="submit" size="sm" className="rounded-xl px-3 py-2 text-xs font-bold" disabled={!inputText.trim()}>
          <Send className="w-3.5 h-3.5" />
        </Button>
      </form>
    </div>
  );
}
