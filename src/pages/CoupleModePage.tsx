import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { COUPLE_SERIES, CoupleSeriesConfig, coupleService } from '../services/coupleService';
import { useRoomStore } from '../store/roomStore';
import { profileService } from '../services/profileService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  Heart,
  Sparkles,
  ArrowRight,
  Play,
  RotateCcw,
  Flame,
  Award,
  Users
} from 'lucide-react';
import toast from 'react-hot-toast';

export function CoupleModePage() {
  const navigate = useNavigate();
  const createRoom = useRoomStore((state) => state.createRoom);
  const startGameNight = useRoomStore((state) => state.startGameNight);
  const loading = useRoomStore((state) => state.loading);

  const [selectedSeries, setSelectedSeries] = useState<CoupleSeriesConfig>(COUPLE_SERIES[0]);
  const stats = coupleService.getStats();

  const handleStartCoupleMode = async () => {
    sound.playClick();
    const profile = profileService.getProfile();
    const firstGame = selectedSeries.games[0];

    try {
      const result = await createRoom(profile.name || 'ผู้เล่น', firstGame);
      if (result?.room) {
        // Initialize Game Night series for couple
        useRoomStore.setState((prev) => ({
          room: prev.room
            ? {
                ...prev.room,
                gameNight: {
                  enabled: true,
                  totalGames: selectedSeries.totalGames,
                  currentIndex: 0,
                  games: selectedSeries.games,
                  cumulativeScores: {},
                  completedGames: [],
                  isFinished: false,
                  startedAt: Date.now(),
                },
              }
            : null,
        }));

        navigate(`/room/${result.room.roomCode}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถสร้างห้องคู่รักได้');
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-8 pb-24 px-4 max-w-xl mx-auto text-center">
      {/* Header */}
      <div className="w-16 h-16 bg-pink-100 text-pink-600 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-sm">
        <Heart className="w-8 h-8 fill-pink-500 text-pink-500" />
      </div>

      <span className="text-xs font-black text-pink-600 bg-pink-50 px-4 py-1.5 rounded-full uppercase inline-flex items-center gap-1.5 mb-2 shadow-2xs">
        <Sparkles className="w-3.5 h-3.5" /> SPECIAL COUPLE MODE
      </span>

      <h1 className="text-3xl sm:text-4xl font-black text-slate-900 mb-2">
        โหมดคู่รัก (Couple Mode) 💕
      </h1>
      <p className="text-xs sm:text-sm text-slate-500 mb-6 max-w-md font-medium">
        รวมซีรีส์เกมกระชับรัก ตอบคำถามรู้ใจ และเช็คความเข้ากันแบบเรียลไทม์ 👩‍❤️‍👨
      </p>

      {/* Stats Bar if played before */}
      {stats.coupleGamesPlayed > 0 && (
        <div className="w-full grid grid-cols-2 gap-3 p-3.5 bg-pink-50/60 rounded-2xl border border-pink-100 mb-6 text-center">
          <div>
            <span className="text-[10px] font-bold text-pink-600 uppercase block">เล่นโหมดคู่รักแล้ว</span>
            <strong className="text-lg font-black text-slate-800">{stats.coupleGamesPlayed} แมตช์</strong>
          </div>
          <div>
            <span className="text-[10px] font-bold text-pink-600 uppercase block">ความเข้ากันสูงสุด</span>
            <strong className="text-lg font-black text-pink-600">💖 {stats.bestCompatibility}%</strong>
          </div>
        </div>
      )}

      {/* ─── SERIES SELECTION CARDS ─────────────────────────── */}
      <div className="w-full space-y-3 mb-6 text-left">
        {COUPLE_SERIES.map((series) => {
          const isSelected = selectedSeries.id === series.id;

          return (
            <div
              key={series.id}
              onClick={() => {
                sound.playClick();
                setSelectedSeries(series);
              }}
              className={`p-5 rounded-3xl border-2 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-pink-50/50 border-pink-500 shadow-md ring-2 ring-pink-500/20'
                  : 'bg-white border-slate-100 hover:border-pink-200 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-black text-base text-slate-900">{series.title}</h3>
                <span className="text-xs font-black text-pink-600 bg-pink-100 px-2.5 py-0.5 rounded-lg">
                  {series.totalGames} เกม
                </span>
              </div>
              <p className="text-xs text-slate-500">{series.subtitle}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {series.games.map((gId) => (
                  <span key={gId} className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                    {gId}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Start Button */}
      <Button
        onClick={handleStartCoupleMode}
        isLoading={loading}
        size="lg"
        className="w-full py-6 text-base font-black shadow-lg bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white rounded-2xl"
      >
        <Play className="w-5 h-5 mr-2 fill-current" /> เริ่มเล่น {selectedSeries.title} ➔
      </Button>
    </div>
  );
}
