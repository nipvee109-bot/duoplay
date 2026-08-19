import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import {
  Gamepad2,
  Search,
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
  Zap,
  FileText,
  Smile,
  Sparkles,
  Flag,
  HeartHandshake,
  Moon,
  Dice5,
  Heart,
  Share2,
  Filter,
  SlidersHorizontal,
  Star,
  Clock,
  Info,
  Gauge,
  Puzzle,
  Lock,
  ShieldAlert,
  FlaskConical
} from 'lucide-react';
import { getAllGames, getCanaryGames, GameDefinitionFull } from '../games/gameDefinitions';
import { getExtendedMetadata, recommendationService } from '../services/recommendationService';
import { ratingService } from '../services/ratingService';
import { favoriteService } from '../services/favoriteService';
import { recentGameService } from '../services/recentGameService';
import { analytics } from '../services/analyticsService';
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
  Gauge,
  Puzzle,
  Lock,
  ShieldAlert,
  FlaskConical
};

export function Games() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') === 'canary' ? 'canary' : 'all';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | 'couple' | 'friends' | 'group' | 'favorite' | 'recent' | 'canary'>(initialCategory);
  const [playerFilter, setPlayerFilter] = useState<'all' | '2' | '3-5' | '6+'>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | 'fast' | 'medium' | 'long'>('all');
  const [sortBy, setSortBy] = useState<'trending' | 'rating' | 'players' | 'name'>('trending');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => favoriteService.getFavorites());
  const [recentGames, setRecentGames] = useState<string[]>(() => recentGameService.getRecentGames());

  const navigate = useNavigate();
  const allGames = getAllGames();
  const canaryGames = getCanaryGames();

  useEffect(() => {
    analytics.track('PAGE_VIEW', { source: 'games_catalog' });
    const handleFavUpdate = () => setFavorites(favoriteService.getFavorites());
    const handleRecentUpdate = () => setRecentGames(recentGameService.getRecentGames());

    window.addEventListener('duoplay_favorites_updated', handleFavUpdate);
    window.addEventListener('duoplay_recent_updated', handleRecentUpdate);

    return () => {
      window.removeEventListener('duoplay_favorites_updated', handleFavUpdate);
      window.removeEventListener('duoplay_recent_updated', handleRecentUpdate);
    };
  }, []);

  const filteredAndSortedGames = useMemo(() => {
    const basePool = category === 'canary' ? canaryGames : allGames;

    return basePool
      .filter((g) => {
        const meta = getExtendedMetadata(g.id);

        // 1. Search Query
        if (search.trim()) {
          const q = search.toLowerCase().trim();
          const matchTitle = g.name.toLowerCase().includes(q);
          const matchDesc = g.desc.toLowerCase().includes(q);
          const matchTags = meta.tags.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchDesc && !matchTags) return false;
        }

        // 2. Category
        if (category === 'couple' && g.category !== 'couple') return false;
        if (category === 'friends' && g.category !== 'friends') return false;
        if (category === 'group' && g.category !== 'group') return false;
        if (category === 'favorite' && !favorites.includes(g.id)) return false;
        if (category === 'recent' && !recentGames.includes(g.id)) return false;

        // 3. Player Count
        if (playerFilter === '2' && (g.minPlayers > 2 || g.maxPlayers < 2)) return false;
        if (playerFilter === '3-5' && (g.minPlayers > 5 || g.maxPlayers < 3)) return false;
        if (playerFilter === '6+' && g.maxPlayers < 6) return false;

        // 4. Duration
        if (durationFilter === 'fast' && meta.duration.min > 5) return false;
        if (durationFilter === 'medium' && (meta.duration.min > 15 || meta.duration.max < 10)) return false;
        if (durationFilter === 'long' && meta.duration.max < 20) return false;

        // 5. Tag
        if (selectedTag && !meta.tags.includes(selectedTag)) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'rating') {
          const rA = ratingService.getGameRatingSummary(a.id).averageRating;
          const rB = ratingService.getGameRatingSummary(b.id).averageRating;
          return rB - rA;
        }
        if (sortBy === 'players') {
          return b.maxPlayers - a.maxPlayers;
        }
        if (sortBy === 'name') {
          return a.name.localeCompare(b.name, 'th');
        }
        // Default Trending
        return 0;
      });
  }, [allGames, canaryGames, search, category, playerFilter, durationFilter, selectedTag, sortBy, favorites, recentGames]);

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
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-6xl mx-auto w-full">
      {/* ─── SEARCH & HEADER ───────────────────────────────── */}
      <div className="w-full text-center mb-6">
        <h1 className="text-3xl font-black text-slate-900 mb-2">
          {category === 'canary'
            ? `คลังเกมทดสอบ Canary (${canaryGames.length} เกม) 🧪`
            : `คลังเกม DuoPlay (${allGames.length} เกม) 🎮`}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          {category === 'canary'
            ? 'เกมใหม่ในระหว่างการทดสอบ Staging / Canary ทดลองเล่นระบบใหม่และช่วยตรวจสอบความเสถียร'
            : 'ค้นหาและเลือกเกมที่ใช่สำหรับคุณและเพื่อนๆ ปรับฟิลเตอร์ตามจำนวนคนและเวลาได้ทันที'}
        </p>

        {/* Search Input */}
        <div className="mt-4 max-w-md mx-auto relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อเกม, คำอธิบาย, หรือแท็ก เช่น ฮา, เร็ว, สปีด..."
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs sm:text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 shadow-2xs"
          />
        </div>
      </div>

      {/* ─── ADVANCED FILTERS ──────────────────────────────── */}
      <div className="w-full bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs mb-6 space-y-3">
        {/* Row 1: Categories */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          <span className="text-xs font-bold text-slate-400 mr-1 shrink-0 flex items-center gap-1">
            <Filter className="w-3 h-3" /> หมวดหมู่:
          </span>
          {[
            { id: 'all', label: 'ทั้งหมด' },
            { id: 'couple', label: '💕 คู่รัก' },
            { id: 'friends', label: '😂 เพื่อนซี้' },
            { id: 'group', label: '👥 ปาร์ตี้' },
            { id: 'favorite', label: '⭐ รายการโปรด' },
            { id: 'recent', label: '🕘 เล่นล่าสุด' },
            { id: 'canary', label: '🧪 พรีวิว (Canary)' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                sound.playClick();
                setCategory(cat.id as any);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                category === cat.id
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : cat.id === 'canary'
                  ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Row 2: Player Count & Duration & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-50 text-xs font-bold text-slate-600">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 mr-1">👥 คน:</span>
            {[
              { id: 'all', label: 'ทุกขนาด' },
              { id: '2', label: '2 คน' },
              { id: '3-5', label: '3-5 คน' },
              { id: '6+', label: '6+ คน' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPlayerFilter(p.id as any)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  playerFilter === p.id ? 'bg-amber-100 text-amber-800 font-black' : 'bg-slate-50 hover:bg-slate-100'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">เรียงตาม:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-xs font-bold text-slate-700 outline-none"
            >
              <option value="trending">🔥 กำลังฮิต</option>
              <option value="rating">⭐ คะแนนรีวิว</option>
              <option value="players">👥 ผู้เล่นสูงสุด</option>
              <option value="name">🔤 ชื่อ A-Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* ─── GAMES GRID ────────────────────────────────────── */}
      {filteredAndSortedGames.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 max-w-md mx-auto">
          <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Gamepad2 className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-700 mb-1">ไม่พบเกมที่ตรงกับเงื่อนไข</p>
          <p className="text-xs text-slate-400 mb-4">ลองล้างคำค้นหาหรือปรับตัวกรองใหม่</p>
          <Button
            size="sm"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setPlayerFilter('all');
              setDurationFilter('all');
              setSelectedTag(null);
            }}
          >
            ล้างตัวกรองทั้งหมด
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 w-full">
          {filteredAndSortedGames.map((game) => {
            const IconComponent = IconMap[game.icon] || Sparkles;
            const meta = getExtendedMetadata(game.id);
            const isFav = favorites.includes(game.id);
            const ratingInfo = ratingService.getGameRatingSummary(game.id);
            const isCanary = game.status === 'CANARY';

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
                      {isCanary && (
                        <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full font-black text-[10px] border border-amber-200 mr-1">
                          🧪 CANARY
                        </span>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/games/${game.id}`);
                        }}
                        title="ดูรายละเอียดเกม"
                        className="text-slate-300 hover:text-indigo-600 transition-colors p-1.5 rounded-full hover:bg-slate-50"
                      >
                        <Info className="w-4 h-4" />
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
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
                    {game.desc}
                  </p>

                  {/* Spec Row */}
                  <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500 mb-3">
                    <span className="flex items-center gap-0.5 text-amber-600">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {ratingInfo.averageRating}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-0.5">
                      <Clock className="w-3 h-3 text-slate-400" /> {meta.duration.min}-{meta.duration.max} นาที
                    </span>
                  </div>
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
    </div>
  );
}
