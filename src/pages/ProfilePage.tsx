import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { profileService, GuestProfile } from '../services/profileService';
import { economyService } from '../services/economyService';
import { inventoryService } from '../services/inventoryService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  User,
  Trophy,
  Flame,
  Gamepad2,
  Sparkles,
  Coins,
  ArrowLeft,
  Share2,
  Swords,
  Clock,
  Award
} from 'lucide-react';
import toast from 'react-hot-toast';

import { AchievementShowcase } from '../components/profile/AchievementShowcase';
import { favoriteService } from '../services/favoriteService';
import { dailyChallengeService } from '../services/dailyChallengeService';
import { getGameDefinition, GameDefinitionFull } from '../games/gameDefinitions';
import { trackEvent } from '../services/analyticsService';

export function ProfilePage() {
  const { playerId } = useParams<{ playerId: string }>();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [coins, setCoins] = useState(() => economyService.getBalance());
  const [equipped, setEquipped] = useState(() => inventoryService.getEquipped());
  const [favorites, setFavorites] = useState(() => favoriteService.getFavorites());
  const [dailyRecord, setDailyRecord] = useState(() => dailyChallengeService.getRecord());

  const levelInfo = profileService.getLevelInfo(profile);
  const winRate = profile.gamesPlayed > 0 ? Math.round((profile.wins / profile.gamesPlayed) * 100) : 0;

  useEffect(() => {
    trackEvent('PROFILE_VIEWED', { source: 'profile_page' });
  }, []);

  const handleChallenge = () => {
    sound.playClick();
    navigate(`/games`);
    toast.success('เลือกเกมที่ต้องการเพื่อส่งคำท้าดวล 1v1! ⚔️');
  };

  const favoriteGames = favorites
    .map((id) => getGameDefinition(id as any))
    .filter((g): g is GameDefinitionFull => Boolean(g));

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-xl mx-auto w-full">
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between mb-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-2xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center gap-1 text-xs font-bold transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
        </button>
      </div>

      {/* Main Profile Card */}
      <div className="w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl mb-6 text-center">
        <div className="w-24 h-24 rounded-3xl bg-indigo-50 flex items-center justify-center mx-auto mb-3 text-5xl shadow-inner relative">
          {profile.avatar}
          {equipped.badge && (
            <span className="absolute -bottom-2 -right-2 text-xl">👑</span>
          )}
        </div>

        <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-3 py-0.5 rounded-full uppercase inline-block mb-1">
          {profile.selectedTitle || levelInfo.title}
        </span>

        <h1 className="text-2xl font-black text-slate-900 mb-1">{profile.name}</h1>
        <p className="text-xs text-slate-400 mb-6">ผู้เล่นระดับ {levelInfo.icon} Lv.{levelInfo.level}</p>

        {/* Level XP Bar */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6 text-left">
          <div className="flex justify-between text-xs font-bold mb-1">
            <span className="text-slate-700">ระดับเลเวล {levelInfo.level}</span>
            <span className="text-indigo-600">{levelInfo.currentXP} / {levelInfo.nextLevelXP} XP</span>
          </div>
          <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-2 p-4 bg-slate-50 rounded-2xl border border-slate-100 mb-6 text-center">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">🎮 เกมที่เล่น</span>
            <strong className="text-sm font-black text-slate-800">{profile.gamesPlayed}</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">🥇 ชนะ</span>
            <strong className="text-sm font-black text-emerald-600">{profile.wins} ({winRate}%)</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">🔥 Streak</span>
            <strong className="text-sm font-black text-amber-500">{dailyRecord.currentStreak} วัน</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">🪙 Coins</span>
            <strong className="text-sm font-black text-amber-600">{coins}</strong>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mb-6">
          <Button
            onClick={handleChallenge}
            size="sm"
            className="flex-1 rounded-xl py-2.5 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Swords className="w-4 h-4 mr-1.5" /> ท้าดวล 1v1
          </Button>
          <Button
            onClick={() => navigate('/shop')}
            variant="outline"
            size="sm"
            className="rounded-xl py-2.5 text-xs font-black"
          >
            แต่งตัวโปรไฟล์ ➔
          </Button>
        </div>

        {/* Achievement Showcase */}
        <div className="text-left mb-6">
          <AchievementShowcase editable={true} />
        </div>

        {/* Favorite Games */}
        {favoriteGames.length > 0 && (
          <div className="text-left bg-slate-50 p-4 rounded-3xl border border-slate-100">
            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> เกมโปรดของคุณ
            </h4>
            <div className="flex flex-wrap gap-2">
              {favoriteGames.map((game) => (
                <button
                  key={game.id}
                  onClick={() => navigate(`/create?game=${game.id}`)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:border-indigo-300 flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <span>{game.icon}</span>
                  <span>{game.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
