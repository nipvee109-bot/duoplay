import React, { useState, useEffect } from 'react';
import { notificationService, InAppNotification } from '../../services/notificationService';
import { Button } from '../ui/Button';
import { sound } from '../../utils/sound';
import {
  Bell,
  CheckCheck,
  X,
  Sparkles,
  Users,
  Trophy,
  Gamepad2,
  Inbox
} from 'lucide-react';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationCenterModal({ isOpen, onClose }: NotificationCenterModalProps) {
  const [notifications, setNotifications] = useState<InAppNotification[]>(() =>
    notificationService.getNotifications()
  );

  useEffect(() => {
    const handleUpdate = () => setNotifications(notificationService.getNotifications());
    window.addEventListener('duoplay_notifications_updated', handleUpdate);
    return () => window.removeEventListener('duoplay_notifications_updated', handleUpdate);
  }, []);

  if (!isOpen) return null;

  const handleMarkAll = () => {
    sound.playClick();
    notificationService.markAllAsRead();
  };

  const handleItemClick = (n: InAppNotification) => {
    notificationService.markAsRead(n.id);
    if (n.link) {
      window.location.href = n.link;
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'level_up':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      case 'challenge':
        return <Gamepad2 className="w-4 h-4 text-rose-500" />;
      case 'friend_request':
        return <Users className="w-4 h-4 text-indigo-500" />;
      default:
        return <Trophy className="w-4 h-4 text-indigo-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-100 animate-slide-up flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-400" />
            <h3 className="font-black text-sm">การแจ้งเตือน (Notifications)</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleMarkAll}
              title="อ่านทั้งหมด"
              className="text-xs text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" /> อ่านแล้วทั้งหมด
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content List */}
        <div className="p-4 overflow-y-auto space-y-2.5 flex-1 bg-slate-50">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <Inbox className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-bold">ไม่มีการแจ้งเตือนใหม่ในขณะนี้</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleItemClick(n)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 ${
                  n.read
                    ? 'bg-white/60 border-slate-100 text-slate-600'
                    : 'bg-white border-indigo-200 shadow-2xs text-slate-900'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>
                <div className="flex-1 text-left">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black">{n.title}</h4>
                    {!n.read && (
                      <span className="w-2 h-2 rounded-full bg-indigo-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
