import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventService, LiveEvent } from '../services/eventService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  Calendar,
  Sparkles,
  Trophy,
  Clock,
  ArrowRight,
  Flame,
  Award
} from 'lucide-react';

export function Events() {
  const [events, setEvents] = useState<LiveEvent[]>(() => eventService.getLiveEvents());
  const navigate = useNavigate();

  useEffect(() => {
    const handleUpdate = () => setEvents(eventService.getLiveEvents());
    window.addEventListener('duoplay_events_updated', handleUpdate);
    return () => window.removeEventListener('duoplay_events_updated', handleUpdate);
  }, []);

  const getTimeRemaining = (endAt: number) => {
    const diff = Math.max(0, endAt - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return `เหลืออีก ${days} วัน ${hours} ชม.`;
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-4xl mx-auto w-full">
      <div className="w-full text-center mb-6">
        <span className="text-[11px] font-black text-amber-600 bg-amber-50 px-3.5 py-1 rounded-full uppercase inline-flex items-center gap-1.5 mb-2 shadow-2xs">
          <Sparkles className="w-3.5 h-3.5" /> SPECIAL LIVE EVENTS
        </span>
        <h1 className="text-3xl font-black text-slate-900 mb-1">
          อีเวนต์และกิจกรรมจำกัดเวลา 🎉
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          ร่วมทำภารกิจพิเศษ แข่งขันชิงคะแนน และรับเหรียญรางวัลพร้อมตราเกียรติยศ
        </p>
      </div>

      <div className="space-y-4 w-full">
        {events.map((ev) => {
          const completedMissions = ev.missions.filter((m) => m.completed).length;

          return (
            <div
              key={ev.eventId}
              onClick={() => {
                sound.playClick();
                navigate(`/events/${ev.eventId}`);
              }}
              className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-left"
            >
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-3xl shrink-0 shadow-inner">
                  {ev.bannerEmoji}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md uppercase">
                      {ev.category}
                    </span>
                    <span className="text-[10px] font-bold text-amber-600 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {getTimeRemaining(ev.endAt)}
                    </span>
                  </div>
                  <h3 className="text-base font-black text-slate-900 mb-1">{ev.title}</h3>
                  <p className="text-xs text-slate-400 max-w-md line-clamp-2 leading-relaxed">
                    {ev.description}
                  </p>
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-50 shrink-0 gap-2">
                <span className="text-xs font-bold text-slate-500">
                  ภารกิจ {completedMissions}/{ev.missions.length} สำเร็จ
                </span>
                <Button size="sm" className="rounded-xl py-2 px-4 text-xs font-black">
                  ดูภารกิจ ➔
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
