import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { eventService, LiveEvent } from '../services/eventService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  Sparkles,
  Trophy,
  Clock,
  ArrowLeft,
  CheckCircle2,
  Coins,
  Medal,
  Play
} from 'lucide-react';

export function EventDetail() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();

  const [event, setEvent] = useState<LiveEvent | undefined>(() =>
    eventId ? eventService.getEventById(eventId) : undefined
  );

  useEffect(() => {
    if (eventId) {
      setEvent(eventService.getEventById(eventId));
    }
  }, [eventId]);

  if (!event || !eventId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center">
        <h2 className="text-xl font-bold mb-2">ไม่พบอีเวนต์</h2>
        <Button onClick={() => navigate('/events')} size="sm">กลับหน้ารวมอีเวนต์</Button>
      </div>
    );
  }

  const handleTestProgress = (missionId: string) => {
    eventService.recordMissionProgress(eventId, missionId, 1);
    setEvent(eventService.getEventById(eventId));
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-3xl mx-auto w-full">
      <div className="w-full flex items-center justify-between mb-4">
        <button
          onClick={() => navigate('/events')}
          className="p-2 rounded-2xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center gap-1 text-xs font-bold transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> กลับหน้ารวมอีเวนต์
        </button>
      </div>

      {/* Main Event Card */}
      <div className="w-full bg-white rounded-3xl p-6 border border-slate-100 shadow-sm mb-6 text-left">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center text-4xl shadow-inner">
            {event.bannerEmoji}
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 mb-1">{event.title}</h1>
            <p className="text-xs text-slate-500">{event.description}</p>
          </div>
        </div>

        {/* Missions Section */}
        <h3 className="text-sm font-black text-slate-800 uppercase mb-3 flex items-center gap-1.5 pt-4 border-t border-slate-100">
          <Sparkles className="w-4 h-4 text-amber-500" /> ภารกิจประจำอีเวนต์
        </h3>

        <div className="space-y-3 mb-6">
          {event.missions.map((m) => (
            <div
              key={m.id}
              className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                m.completed ? 'bg-emerald-50/60 border-emerald-200' : 'bg-slate-50 border-slate-100'
              }`}
            >
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-xs font-bold text-slate-800">{m.title}</h4>
                  <span className="text-[11px] font-black text-amber-600 flex items-center gap-1">
                    🪙 +{m.rewardCoins} Coins
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (m.progress / m.target) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  ความคืบหน้า: {m.progress} / {m.target} {m.completed && '✓ สำเร็จแล้ว'}
                </span>
              </div>

              {!m.completed && (
                <Button
                  size="sm"
                  onClick={() => handleTestProgress(m.id)}
                  className="rounded-xl text-[11px] font-bold py-1 px-3 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 shrink-0"
                >
                  เล่นภารกิจ ➔
                </Button>
              )}
            </div>
          ))}
        </div>

        {/* Event Leaderboard */}
        <h3 className="text-sm font-black text-slate-800 uppercase mb-3 flex items-center gap-1.5 pt-4 border-t border-slate-100">
          <Trophy className="w-4 h-4 text-amber-500" /> อันดับคะแนนอีเวนต์ (Event Leaderboard)
        </h3>

        <div className="space-y-2">
          {event.leaderboard.map((entry) => (
            <div
              key={entry.rank}
              className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-bold"
            >
              <div className="flex items-center gap-3">
                <span className="text-slate-400 font-black w-6 text-center">#{entry.rank}</span>
                <span className="text-xl">{entry.avatar}</span>
                <span className="text-slate-800">{entry.name}</span>
              </div>
              <span className="text-indigo-600 font-black">{entry.score} คะแนน</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
