import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import {
  Gamepad2,
  ArrowRight,
  Zap,
  Smartphone,
  Play,
  Users,
  MessageCircleQuestion,
  GitCompare,
  Scale,
  Flame,
  Trophy,
  Eye,
  Brain,
  HandMetal,
  Hand,
  Pencil,
  Timer,
  RefreshCw,
  FileText,
  Smile,
  Sparkles,
  Flag,
  HeartHandshake,
  Moon,
  Dice5,
  Heart,
  Clock,
  Share2,
  Swords,
  Calendar,
  CheckCircle2
} from 'lucide-react';
import { GAME_DEFINITIONS, GameDefinitionFull, getAllGames } from '../games/gameDefinitions';
import { QuickPlayModal } from '../components/game/QuickPlayModal';
import { RandomGameModal } from '../components/game/RandomGameModal';
import { ContinuePlaying } from '../components/home/ContinuePlaying';
import { profileService, GuestProfile } from '../services/profileService';
import { favoriteService } from '../services/favoriteService';
import { recentGameService } from '../services/recentGameService';
import { dailyChallengeService } from '../services/dailyChallengeService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

const IconMap: Record<string, React.ElementType> = {
  MessageCircleQuestion,
  GitCompare,
  Scale,
  Flame,
  Trophy,
  Eye,
  Brain,
  HandMetal,
  Hand,
  Pencil,
  Timer,
  RefreshCw,
  Zap,
  FileText,
  Smile,
  Sparkles,
  Flag,
  HeartHandshake,
  Moon,
  Dice5,
  Heart,
  Swords
};

export function Home() {
  const [filter, setFilter] = useState<'all' | 'couple' | 'friends' | 'group' | 'favorite' | 'recent'>('all');
  const [showQuickPlay, setShowQuickPlay] = useState(false);
  const [showRandomModal, setShowRandomModal] = useState(false);
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [favorites, setFavorites] = useState<string[]>(() => favoriteService.getFavorites());
  const [recentGames, setRecentGames] = useState<string[]>(() => recentGameService.getRecentGames());
  const [dailyRecord, setDailyRecord] = useState(() => dailyChallengeService.getRecord());

  const navigate = useNavigate();

  useEffect(() => {
    const handleProfileUpdate = () => setProfile(profileService.getProfile());
    const handleFavUpdate = () => setFavorites(favoriteService.getFavorites());
    const handleRecentUpdate = () => setRecentGames(recentGameService.getRecentGames());
    const handleDailyUpdate = () => setDailyRecord(dailyChallengeService.getRecord());

    window.addEventListener('duoplay_profile_updated', handleProfileUpdate);
    window.addEventListener('duoplay_favorites_updated', handleFavUpdate);
    window.addEventListener('duoplay_recent_updated', handleRecentUpdate);
    window.addEventListener('duoplay_daily_updated', handleDailyUpdate);

    return () => {
      window.removeEventListener('duoplay_profile_updated', handleProfileUpdate);
      window.removeEventListener('duoplay_favorites_updated', handleFavUpdate);
      window.removeEventListener('duoplay_recent_updated', handleRecentUpdate);
      window.removeEventListener('duoplay_daily_updated', handleDailyUpdate);
    };
  }, []);

  const allGames = getAllGames();
  const levelInfo = profileService.getLevelInfo(profile);
  const todayChallenge = dailyChallengeService.getDailyChallenge();

  // Filter games
  let filteredGames = allGames;
  if (filter === 'couple') filteredGames = allGames.filter((g) => g.category === 'couple');
  else if (filter === 'friends') filteredGames = allGames.filter((g) => g.category === 'friends');
  else if (filter === 'group') filteredGames = allGames.filter((g) => g.category === 'group');
  else if (filter === 'favorite') filteredGames = allGames.filter((g) => favorites.includes(g.id));
  else if (filter === 'recent') filteredGames = recentGames.map((id) => allGames.find((g) => g.id === id)).filter(Boolean) as GameDefinitionFull[];

  // Featured recommendations
  const featuredIds = ['werewolf', 'draw-and-guess', 'most-likely-to', 'guess-my-answer', 'reaction-duel', 'this-or-that'];
  const featuredGames = featuredIds.map((id) => allGames.find((g) => g.id === id)).filter(Boolean) as GameDefinitionFull[];

  const handlePlayDaily = () => {
    sound.playClick();
    dailyChallengeService.completeChallenge(850);
    navigate(`/create?game=${todayChallenge.game.id}`);
  };

  const handleShareGame = (game: GameDefinitionFull, e: React.MouseEvent) => {
    e.stopPropagation();
    sound.playClick();
    const url = `${window.location.origin}/create?game=${game.id}`;
    const text = `🎮 มาเล่น "${game.name}" ด้วยกันบน DuoPlay! เข้าเล่นได้ที่นี่ 👇`;

    if (navigator.share) {
      navigator.share({ title: game.name, text, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${text}\n${url}`);
      toast.success('คัดลอกลิงก์ชวนเพื่อนแล้ว! 📋');
    }
  };

  const handleToggleFav = (gameId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    favoriteService.toggleFavorite(gameId);
  };

  return (
    <div className="flex flex-col items-center min-h-screen pb-24">
      {/* ─── HERO SECTION ─────────────────────────────────── */}
      <section className="w-full pt-8 pb-8 px-4 flex flex-col items-center text-center max-w-4xl">
        {/* Welcome & Level Tag */}
        {profile.name && profile.gamesPlayed > 0 ? (
          <div className="mb-4 inline-flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-4 py-1.5 rounded-full shadow-2xs">
            <span className="text-lg">{profile.avatar}</span>
            <span className="text-xs font-bold text-slate-700">
              สวัสดี, <strong>{profile.name}</strong> • <span className="text-indigo-600 font-black">{levelInfo.icon} Lv.{levelInfo.level} {levelInfo.title}</span>
            </span>
          </div>
        ) : (
          <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center mb-3 shadow-sm">
            <Gamepad2 className="w-7 h-7" />
          </div>
        )}

        <h1 className="text-3xl md:text-5xl font-black text-slate-900 mb-2 tracking-tight leading-tight">
          DuoPlay <br /> รวมเกมปาร์ตี้ เล่นผ่านมือถือทันที 🎮
        </h1>
        <p className="text-slate-500 text-sm md:text-base max-w-lg mb-6 font-medium">
          รวม {allGames.length} เกมกระชับมิตรและเกมคู่รัก เริ่มเล่นได้ใน 30 วินาที แค่สร้างห้องแล้วส่งลิงก์
        </p>

        {/* ─── PRIMARY CTA BUTTONS ──────────────────────────── */}
        <div className="flex flex-col w-full max-w-md gap-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              size="lg"
              className="w-full text-sm font-black py-5 shadow-md bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-2xl flex items-center justify-center"
              onClick={() => setShowQuickPlay(true)}
            >
              <Zap className="mr-1.5 w-4 h-4 fill-slate-950" /> ⚡ เล่นด่วน
            </Button>

            <Button
              size="lg"
              className="w-full text-sm font-black py-5 shadow-md bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl flex items-center justify-center"
              onClick={() => setShowRandomModal(true)}
            >
              <Dice5 className="mr-1.5 w-4 h-4" /> 🎲 สุ่มเกมให้ฉัน
            </Button>
          </div>

          <div className="flex gap-2.5 w-full">
            <Button size="lg" variant="outline" className="w-1/2 text-xs font-bold rounded-2xl py-3.5" onClick={() => navigate('/create')}>
              สร้างห้องเอง <ArrowRight className="ml-1 w-3.5 h-3.5" />
            </Button>
            <Button variant="secondary" size="lg" className="w-1/2 text-xs font-bold rounded-2xl py-3.5" onClick={() => navigate('/join')}>
              เข้าร่วมห้อง
            </Button>
          </div>
        </div>
      </section>

      {/* ─── CONTINUE PLAYING UNFINISHED SESSION ────────────── */}
      <ContinuePlaying />

      {/* ─── ENGAGEMENT CARDS: DAILY CHALLENGE & COUPLE MODE ─── */}
      <section className="w-full max-w-5xl px-4 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. Daily Challenge Card */}
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black text-amber-400 bg-amber-400/20 px-3 py-1 rounded-full uppercase flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 fill-amber-400" /> DAILY CHALLENGE
                </span>
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {todayChallenge.date}
                </span>
              </div>

              <h2 className="text-2xl font-black text-white mb-1">
                {todayChallenge.game.name}
              </h2>
              <p className="text-xs text-indigo-200 mb-4">{todayChallenge.subtitle}</p>

              <div className="flex items-center gap-4 py-2 border-y border-white/10 mb-4">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Daily Streak</span>
                  <strong className="text-amber-400 font-black text-base flex items-center gap-1">
                    🔥 {dailyRecord.currentStreak} วัน
                  </strong>
                </div>
                <div className="h-6 w-px bg-white/10" />
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">โบนัสรางวัล</span>
                  <strong className="text-emerald-400 font-black text-base">+30 XP ✨</strong>
                </div>
              </div>
            </div>

            <Button
              onClick={handlePlayDaily}
              size="sm"
              className="w-full py-4 text-xs font-black bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-2xl shadow-md"
            >
              {dailyRecord.todayCompleted ? '✓ เล่นซ้ำเพื่อทำคะแนนใหม่' : 'ลุยภารกิจวันนี้ (+30 XP) ➔'}
            </Button>
          </div>

          {/* 2. Couple Mode Banner */}
          <div className="bg-gradient-to-br from-pink-500 via-rose-500 to-pink-600 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-black text-white bg-white/20 px-3 py-1 rounded-full uppercase flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 fill-white" /> ROMANTIC SERIES
                </span>
                <span className="text-xs font-bold text-pink-100">สำหรับคู่รัก 👩‍❤️‍👨</span>
              </div>

              <h2 className="text-2xl font-black text-white mb-1">
                โหมดคู่รัก (Couple Mode) 💕
              </h2>
              <p className="text-xs text-pink-100 mb-4">
                รวมซีรีส์เกมกระชับความสัมพันธ์ เช็คระดับความรู้ใจ และคำนวณ % ความเข้ากัน
              </p>

              <div className="flex items-center gap-2 mb-4 text-xs text-pink-100 font-medium">
                <span>✓ 3 ซีรีส์เกม</span> • <span>✓ คำนวณ % รู้ใจ</span> • <span>✓ สรุปผลคู่รัก</span>
              </div>
            </div>

            <Button
              onClick={() => navigate('/couple')}
              size="sm"
              className="w-full py-4 text-xs font-black bg-white hover:bg-pink-50 text-pink-700 rounded-2xl shadow-md"
            >
              เปิดโหมดคู่รัก (Start Couple Mode) ➔
            </Button>
          </div>
        </div>
      </section>

      {/* ─── FEATURED RECOMMENDATIONS ─────────────────────── */}
      <section className="w-full max-w-6xl px-4 mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl">🌟</span>
            <h2 className="text-lg font-black text-slate-900">แนะนำสำหรับคุณ</h2>
          </div>
          <Link to="/games" className="text-xs font-bold text-indigo-600 hover:underline">
            ดูทั้งหมด ({allGames.length}) ➔
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {featuredGames.map((game) => {
            const IconComponent = IconMap[game.icon] || Sparkles;
            const isFav = favorites.includes(game.id);

            return (
              <div
                key={game.id}
                onClick={() => {
                  recentGameService.addRecentGame(game.id);
                  navigate(`/create?game=${game.id}`);
                }}
                className="bg-white p-3.5 rounded-3xl border border-slate-100 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between cursor-pointer group relative overflow-hidden"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <button
                      onClick={(e) => handleToggleFav(game.id, e)}
                      className="text-slate-300 hover:text-pink-500 transition-colors p-1"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-pink-500 text-pink-500' : ''}`} />
                    </button>
                  </div>
                  <h3 className="font-black text-slate-800 text-sm mb-1 group-hover:text-indigo-600 transition-colors line-clamp-1">
                    {game.name}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {game.desc}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-50">
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                    {game.minPlayers}-{game.maxPlayers} คน
                  </span>
                  <span className="text-[10px] font-black text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                    เล่น ➔
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── ALL GAMES CATALOG GRID ───────────────────────── */}
      <section className="w-full max-w-6xl px-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎮</span>
            <h2 className="text-xl font-black text-slate-900">คลังเกมทั้งหมด</h2>
            <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {filteredGames.length}
            </span>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'couple', label: '💕 กับแฟน' },
              { id: 'friends', label: '😂 กับเพื่อน' },
              { id: 'group', label: '👥 กลุ่ม/ปาร์ตี้' },
              { id: 'favorite', label: '⭐ รายการโปรด' },
              { id: 'recent', label: '🕘 เล่นล่าสุด' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setFilter(tab.id as any);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredGames.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 max-w-md mx-auto">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-700 mb-1">ไม่พบเกมในหมวดนี้</p>
            <p className="text-xs text-slate-400 mb-4">ลองเลือกแท็บหมวดหมู่อื่นดูนะ</p>
            <Button size="sm" onClick={() => setFilter('all')}>ดูเกมทั้งหมด</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredGames.map((game) => {
              const IconComponent = IconMap[game.icon] || Sparkles;
              const isFav = favorites.includes(game.id);

              return (
                <div
                  key={game.id}
                  onClick={() => {
                    recentGameService.addRecentGame(game.id);
                    navigate(`/create?game=${game.id}`);
                  }}
                  className="bg-white p-5 rounded-3xl border border-slate-100 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between cursor-pointer group relative"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                        <IconComponent className="w-6 h-6" />
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => handleShareGame(game, e)}
                          title="แชร์เกมนี้"
                          className="text-slate-300 hover:text-indigo-600 transition-colors p-1.5 rounded-full hover:bg-slate-50"
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleToggleFav(game.id, e)}
                          title="เพิ่มในรายการโปรด"
                          className="text-slate-300 hover:text-pink-500 transition-colors p-1.5 rounded-full hover:bg-slate-50"
                        >
                          <Heart className={`w-4 h-4 ${isFav ? 'fill-pink-500 text-pink-500' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <h3 className="font-black text-slate-800 text-base mb-1 group-hover:text-indigo-600 transition-colors">
                      {game.name}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                      {game.desc}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                    <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                      👥 {game.minPlayers}-{game.maxPlayers} คน
                    </span>
                    <span className="text-xs font-black text-indigo-600 group-hover:translate-x-1 transition-transform">
                      เริ่มเล่น ➔
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modals */}
      <QuickPlayModal isOpen={showQuickPlay} onClose={() => setShowQuickPlay(false)} />
      <RandomGameModal isOpen={showRandomModal} onClose={() => setShowRandomModal(false)} />
    </div>
  );
}
