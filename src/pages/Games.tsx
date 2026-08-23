import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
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
  Smartphone,
  Monitor,
  Tablet,
  CheckCircle2,
  X,
  Swords,
  Camera,
  Compass,
  Utensils,
  MapPin,
  ChevronRight,
  Sparkle
} from 'lucide-react';
import {
  gameDiscoveryService,
  CanonicalCategory,
  GameDiscoveryMetadata,
  PlayerFilterRange,
  DeviceType,
  DifficultyLevel,
  DurationRange,
  QuickPlayResult
} from '../services/gameDiscoveryService';
import { favoriteService } from '../services/favoriteService';
import { recentGameService } from '../services/recentGameService';
import { onboardingService } from '../services/onboardingService';
import { OnboardingModal } from '../components/onboarding/OnboardingModal';
import { QuickPlayModal } from '../components/game/QuickPlayModal';
import { RandomGameModal } from '../components/game/RandomGameModal';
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
  Swords,
  Camera,
  Compass,
  Utensils,
  MapPin
};

export function Games() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = (searchParams.get('category') as CanonicalCategory | 'all' | 'favorite' | 'recent') || 'all';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CanonicalCategory | 'all' | 'favorite' | 'recent'>(initialCategory);
  const [playerFilter, setPlayerFilter] = useState<PlayerFilterRange | 'all'>('all');
  const [deviceFilter, setDeviceFilter] = useState<DeviceType | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [durationFilter, setDurationFilter] = useState<DurationRange | 'all'>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'popular' | 'rating' | 'players' | 'name' | 'fastest'>('recommended');
  
  const [showQuickPlay, setShowQuickPlay] = useState(false);
  const [showRandomModal, setShowRandomModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(() => !onboardingService.hasSeenOnboarding());
  const [detailGame, setDetailGame] = useState<GameDiscoveryMetadata | null>(null);

  const [favorites, setFavorites] = useState<string[]>(() => favoriteService.getFavorites());
  const [recentGames, setRecentGames] = useState<string[]>(() => recentGameService.getRecentGames());
  const [quickPlayWidget, setQuickPlayWidget] = useState<QuickPlayResult | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const canonicalCategories = gameDiscoveryService.getCanonicalCategories();
  const currentDevice = useMemo(() => gameDiscoveryService.detectCurrentDevice(), []);

  // Update quick play widget recommendation
  const refreshQuickPlayWidget = () => {
    const res = gameDiscoveryService.getQuickPlayRecommendation({
      playerCount: playerFilter === '2' ? 2 : playerFilter === '3-4' ? 4 : playerFilter === '5-8' ? 6 : playerFilter === '9+' ? 10 : 2,
      device: deviceFilter !== 'all' ? deviceFilter : currentDevice,
      categories: selectedCategory !== 'all' && selectedCategory !== 'favorite' && selectedCategory !== 'recent' ? [selectedCategory] : undefined
    });
    setQuickPlayWidget(res);
  };

  useEffect(() => {
    refreshQuickPlayWidget();
  }, [playerFilter, deviceFilter, selectedCategory, currentDevice]);

  useEffect(() => {
    analytics.track('PAGE_VIEW', { source: 'games_catalog' });
    const handleFavUpdate = () => setFavorites(favoriteService.getFavorites());
    const handleRecentUpdate = () => setRecentGames(recentGameService.getRecentGames());

    window.addEventListener('duoplay_favorites_updated', handleFavUpdate);
    window.addEventListener('duoplay_recent_updated', handleRecentUpdate);

    // Keyboard shortcut '/' to focus search
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement !== searchInputRef.current &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape' && detailGame) {
        setDetailGame(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('duoplay_favorites_updated', handleFavUpdate);
      window.removeEventListener('duoplay_recent_updated', handleRecentUpdate);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [detailGame]);

  const allMetadata = useMemo(() => gameDiscoveryService.getAllMetadata(), []);

  // Recommended for you list (Top 4)
  const recommendedGames = useMemo(() => {
    const scored = allMetadata.map((g) => ({
      game: g,
      score: gameDiscoveryService.calculateRecommendationScore(g, { device: currentDevice }).finalScore
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 4).map((s) => s.game);
  }, [allMetadata, currentDevice]);

  // Filtered games
  const filteredGames = useMemo(() => {
    let list = allMetadata;

    // 1. Search Query
    if (search.trim()) {
      list = gameDiscoveryService.searchGames(search, list);
    }

    // 2. Category
    if (selectedCategory === 'favorite') {
      list = list.filter((g) => favorites.includes(g.id));
    } else if (selectedCategory === 'recent') {
      list = list.filter((g) => recentGames.includes(g.id));
    } else if (selectedCategory !== 'all') {
      list = list.filter((g) => g.categories.includes(selectedCategory));
    }

    // 3. Player Filter
    if (playerFilter !== 'all') {
      list = list.filter((g) => g.supportedPlayerFilters.includes(playerFilter));
    }

    // 4. Device Filter
    if (deviceFilter !== 'all') {
      list = list.filter((g) => {
        if (deviceFilter === 'mobile') return g.controls.mobileSupported;
        if (deviceFilter === 'tablet') return g.controls.tabletSupported;
        return g.controls.desktopSupported;
      });
    }

    // 5. Difficulty Filter
    if (difficultyFilter !== 'all') {
      list = list.filter((g) => g.difficulty === difficultyFilter);
    }

    // 6. Duration Filter
    if (durationFilter !== 'all') {
      list = list.filter((g) => g.estimatedDuration === durationFilter);
    }

    // Sort list
    if (sortBy === 'popular') {
      list.sort((a, b) => (b.isPopular ? 1 : 0) - (a.isPopular ? 1 : 0) || b.qualityScore - a.qualityScore);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.qualityScore - a.qualityScore);
    } else if (sortBy === 'players') {
      list.sort((a, b) => b.maxPlayers - a.maxPlayers);
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name, 'th'));
    } else if (sortBy === 'fastest') {
      const durOrder: Record<DurationRange, number> = { '< 1 min': 1, '1-3 min': 2, '3-5 min': 3, '5-10 min': 4 };
      list.sort((a, b) => durOrder[a.estimatedDuration] - durOrder[b.estimatedDuration]);
    } else {
      // Default: Recommended Sort
      list.sort((a, b) => {
        const scoreB = gameDiscoveryService.calculateRecommendationScore(b, { device: currentDevice }).finalScore;
        const scoreA = gameDiscoveryService.calculateRecommendationScore(a, { device: currentDevice }).finalScore;
        return scoreB - scoreA;
      });
    }

    return list;
  }, [allMetadata, search, selectedCategory, playerFilter, deviceFilter, difficultyFilter, durationFilter, sortBy, favorites, recentGames, currentDevice]);

  // Recent & Favorite games metadata lists
  const recentMetadataList = useMemo(() => {
    return recentGames
      .map((id) => allMetadata.find((g) => g.id === id))
      .filter(Boolean) as GameDiscoveryMetadata[];
  }, [recentGames, allMetadata]);

  const favoriteMetadataList = useMemo(() => {
    return favorites
      .map((id) => allMetadata.find((g) => g.id === id))
      .filter(Boolean) as GameDiscoveryMetadata[];
  }, [favorites, allMetadata]);

  const activeCategoryDef = useMemo(() => {
    if (selectedCategory === 'all' || selectedCategory === 'favorite' || selectedCategory === 'recent') return null;
    return canonicalCategories.find((c) => c.id === selectedCategory);
  }, [selectedCategory, canonicalCategories]);

  const handleShareGame = (game: GameDiscoveryMetadata, e: React.MouseEvent) => {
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
    sound.playClick();
    favoriteService.toggleFavorite(gameId);
  };

  const handlePlayNow = (gameId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    sound.playSuccess();
    recentGameService.addRecentGame(gameId);
    navigate(`/create?game=${gameId}`);
  };

  const clearAllFilters = () => {
    sound.playClick();
    setSearch('');
    setSelectedCategory('all');
    setPlayerFilter('all');
    setDeviceFilter('all');
    setDifficultyFilter('all');
    setDurationFilter('all');
    setSortBy('recommended');
  };

  const hasActiveFilters =
    search.trim() !== '' ||
    selectedCategory !== 'all' ||
    playerFilter !== 'all' ||
    deviceFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    durationFilter !== 'all' ||
    sortBy !== 'recommended';

  return (
    <div className="flex flex-col items-center min-h-screen pt-3 pb-24 px-3 sm:px-6 max-w-7xl mx-auto w-full">
      {/* ─── 1. HERO SECTION ───────────────────────────────── */}
      <section className="w-full text-center mb-6 pt-2">
        <div className="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 px-3.5 py-1 rounded-full text-xs font-black text-indigo-700 mb-2.5 shadow-2xs">
          <Gamepad2 className="w-3.5 h-3.5" /> คลังเกม DuoPlay ทั้งหมด 71 เกม
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-slate-900 mb-2 tracking-tight">
          คืนนี้เล่นอะไรดี? 🎮
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
          เลือกเกมแล้วเริ่มห้องได้เลย เล่นได้ทันทีทั้งบนมือถือและคอมพิวเตอร์
        </p>

        {/* Action Buttons: Quick Play & Random */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mt-4">
          <button
            onClick={() => {
              sound.playClick();
              setShowQuickPlay(true);
            }}
            className="px-6 py-3 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white font-black text-xs sm:text-sm rounded-2xl shadow-md hover:shadow-lg active:scale-95 transition-all flex items-center gap-2 cursor-pointer border border-amber-400/40"
            aria-label="เปิดเมนู Quick Play"
          >
            <Zap className="w-4 h-4 fill-white text-white" /> 🎮 Quick Play
          </button>
          <button
            onClick={() => {
              sound.playReaction();
              setShowRandomModal(true);
            }}
            className="px-6 py-3 bg-white border border-slate-200/90 text-slate-700 font-black text-xs sm:text-sm rounded-2xl shadow-2xs hover:bg-slate-50 hover:border-slate-300 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            aria-label="สุ่มเกม"
          >
            <Dice5 className="w-4 h-4 text-indigo-600" /> 🎲 Random Game
          </button>
        </div>

        {/* Search Input with Keyboard Shortcut */}
        <div className="mt-4 max-w-xl mx-auto relative sticky top-2 z-20">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อเกม, คำอธิบาย, หมวดหมู่ หรือแท็ก... (กด / เพื่อค้นหา)"
            aria-label="ค้นหาเกม"
            className="w-full pl-11 pr-10 py-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl text-xs sm:text-sm font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 shadow-xs placeholder:text-slate-400"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              aria-label="ล้างคำค้นหา"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </section>

      {/* ─── 2. QUICK PLAY CARD (PROMINENT WIDGET) ─────────── */}
      {quickPlayWidget && !search && selectedCategory === 'all' && (
        <section className="w-full mb-6">
          <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-indigo-700/50 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex-1 min-w-0 z-10">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[10px] font-black uppercase bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-2xs">
                  <Zap className="w-3 h-3 fill-current" /> QUICK PLAY PICK
                </span>
                <span className="text-xs font-bold text-indigo-200">
                  {quickPlayWidget.selectedGame.primaryCategory}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-white leading-tight">
                {quickPlayWidget.selectedGame.name}
              </h2>
              <p className="text-xs text-indigo-200 mt-1 line-clamp-2 max-w-xl">
                {quickPlayWidget.selectedGame.desc}
              </p>

              {/* Reasons & Fit badges */}
              <div className="flex flex-wrap items-center gap-2 mt-3 text-[11px] font-bold">
                <span className="bg-white/10 text-emerald-300 px-2.5 py-1 rounded-xl backdrop-blur-xs flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" /> {quickPlayWidget.playerFit}
                </span>
                <span className="bg-white/10 text-indigo-200 px-2.5 py-1 rounded-xl backdrop-blur-xs flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-indigo-300" /> {quickPlayWidget.deviceFit}
                </span>
                <span className="bg-white/10 text-amber-300 px-2.5 py-1 rounded-xl backdrop-blur-xs flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-400" /> {quickPlayWidget.durationFit}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0 z-10">
              <button
                onClick={refreshQuickPlayWidget}
                className="px-4 py-3 bg-white/10 hover:bg-white/20 active:scale-95 text-white rounded-2xl text-xs font-bold transition-all cursor-pointer backdrop-blur-xs border border-white/15"
                title="สุ่มเกมอื่น"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <Button
                onClick={() => handlePlayNow(quickPlayWidget.selectedGame.id)}
                size="lg"
                className="flex-1 md:flex-initial py-4 px-6 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black rounded-2xl shadow-lg cursor-pointer"
              >
                <Play className="w-4 h-4 mr-1.5 fill-current" /> สร้างห้องเล่นทันที
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* ─── 3. RECOMMENDED FOR YOU ─────────────────────────── */}
      {!search && selectedCategory === 'all' && playerFilter === 'all' && (
        <section className="w-full mb-6">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" /> แนะนำสำหรับคุณ (Recommended)
            </h2>
            <span className="text-xs font-bold text-slate-400">อิงตามอุปกรณ์และความชอบ</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {recommendedGames.map((game, idx) => {
              const isFav = favorites.includes(game.id);
              const IconComponent = IconMap[game.icon] || Gamepad2;

              return (
                <div
                  key={game.id}
                  onClick={() => setDetailGame(game)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDetailGame(game);
                    }
                  }}
                  className="bg-gradient-to-br from-white via-indigo-50/20 to-purple-50/30 rounded-3xl border border-indigo-100 p-4 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer flex flex-col justify-between focus:ring-2 focus:ring-indigo-500 focus:outline-hidden group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-black uppercase text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                        ⭐ แนะนำ #{idx + 1}
                      </span>
                      <button
                        onClick={(e) => handleToggleFav(game.id, e)}
                        className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                          isFav ? 'text-rose-500 bg-rose-50' : 'text-slate-300 hover:text-slate-500'
                        }`}
                        aria-label={isFav ? 'ลบรายการโปรด' : 'เพิ่มรายการโปรด'}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-rose-500' : ''}`} />
                      </button>
                    </div>

                    <div className="flex items-start gap-2.5 mb-2">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-lg shadow-xs group-hover:scale-105 transition-transform shrink-0">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors truncate">
                          {game.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{game.desc}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px] font-bold text-slate-600">
                    <span>👥 {game.minPlayers}–{game.maxPlayers} คน</span>
                    <button
                      onClick={(e) => handlePlayNow(game.id, e)}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-black shadow-2xs flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5 fill-current" /> เล่นเลย
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ─── 4. CANONICAL CATEGORIES CHIPS ─────────────────── */}
      <section className="w-full mb-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none px-1">
          <button
            onClick={() => {
              sound.playClick();
              setSelectedCategory('all');
            }}
            className={`px-3.5 py-2 rounded-2xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>🎮</span> ทั้งหมด ({allMetadata.length})
          </button>

          <button
            onClick={() => {
              sound.playClick();
              setSelectedCategory('favorite');
            }}
            className={`px-3.5 py-2 rounded-2xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'favorite'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>⭐</span> โปรด ({favorites.length})
          </button>

          <button
            onClick={() => {
              sound.playClick();
              setSelectedCategory('recent');
            }}
            className={`px-3.5 py-2 rounded-2xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCategory === 'recent'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span>🕘</span> เล่นล่าสุด ({recentGames.length})
          </button>

          <div className="w-px h-6 bg-slate-200 shrink-0 mx-1" />

          {canonicalCategories.map((cat) => {
            const count = allMetadata.filter((g) => g.categories.includes(cat.id)).length;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  sound.playClick();
                  setSelectedCategory(cat.id);
                }}
                className={`px-3.5 py-2 rounded-2xl text-xs font-black shrink-0 transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{cat.emoji}</span> {cat.name} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* ─── 4.1 CATEGORY LANDING BANNER (WHEN CATEGORY SELECTED) ─── */}
      {activeCategoryDef && (
        <section className="w-full mb-6">
          <div className={`w-full bg-gradient-to-r ${activeCategoryDef.color} text-white rounded-3xl p-5 sm:p-6 shadow-md relative overflow-hidden`}>
            <div className="flex items-center gap-3">
              <span className="text-3xl sm:text-4xl p-2 bg-white/20 rounded-2xl backdrop-blur-xs">
                {activeCategoryDef.emoji}
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white">
                  {activeCategoryDef.name} ({activeCategoryDef.nameEn})
                </h2>
                <p className="text-xs sm:text-sm text-white/90 mt-0.5">
                  {activeCategoryDef.description}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ─── 5. RECENTLY PLAYED SECTION ────────────────────── */}
      {!search && selectedCategory === 'recent' && recentMetadataList.length > 0 && (
        <section className="w-full mb-6">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-600" /> เล่นล่าสุด (Recently Played)
            </h2>
            <span className="text-xs font-bold text-slate-400">10 เกมล่าสุดที่เข้าเล่น</span>
          </div>
        </section>
      )}

      {/* ─── 6. FAVORITES SECTION ──────────────────────────── */}
      {!search && selectedCategory === 'favorite' && favoriteMetadataList.length > 0 && (
        <section className="w-full mb-6">
          <div className="flex items-center justify-between mb-3 px-1">
            <h2 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
              <Star className="w-4 h-4 text-rose-500" /> รายการโปรดของคุณ (Favorites)
            </h2>
            <span className="text-xs font-bold text-slate-400">บันทึกบนอุปกรณ์นี้</span>
          </div>
        </section>
      )}

      {/* ─── 7. MULTI-FILTER TOOLBAR ───────────────────────── */}
      <section className="w-full bg-white rounded-3xl p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs mb-6 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-bold">
          {/* Player Count */}
          <div>
            <label className="text-[10px] uppercase font-black text-slate-400 block mb-1">
              👥 จำนวนผู้เล่น
            </label>
            <select
              value={playerFilter}
              onChange={(e) => {
                sound.playClick();
                setPlayerFilter(e.target.value as any);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">ทั้งหมด</option>
              <option value="2">2 คน</option>
              <option value="3-4">3-4 คน</option>
              <option value="5-8">5-8 คน</option>
              <option value="9+">9+ คน</option>
            </select>
          </div>

          {/* Device Support */}
          <div>
            <label className="text-[10px] uppercase font-black text-slate-400 block mb-1">
              📱 อุปกรณ์
            </label>
            <select
              value={deviceFilter}
              onChange={(e) => {
                sound.playClick();
                setDeviceFilter(e.target.value as any);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">ทุกอุปกรณ์</option>
              <option value="mobile">📱 มือถือ (Mobile)</option>
              <option value="desktop">💻 คอมพิวเตอร์ (PC)</option>
              <option value="tablet">📲 แท็บเล็ต (Tablet)</option>
            </select>
          </div>

          {/* Difficulty */}
          <div>
            <label className="text-[10px] uppercase font-black text-slate-400 block mb-1">
              🎯 ระดับความยาก
            </label>
            <select
              value={difficultyFilter}
              onChange={(e) => {
                sound.playClick();
                setDifficultyFilter(e.target.value as any);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">ทุกระดับ</option>
              <option value="easy">🟢 เล่นง่าย (Easy)</option>
              <option value="normal">🟡 ปานกลาง (Normal)</option>
              <option value="hard">🔴 ท้าทาย (Hard)</option>
            </select>
          </div>

          {/* Duration */}
          <div>
            <label className="text-[10px] uppercase font-black text-slate-400 block mb-1">
              ⏱️ เวลาต่อรอบ
            </label>
            <select
              value={durationFilter}
              onChange={(e) => {
                sound.playClick();
                setDurationFilter(e.target.value as any);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">ทุกช่วงเวลา</option>
              <option value="< 1 min">⚡ &lt; 1 นาที</option>
              <option value="1-3 min">⏱️ 1-3 นาที</option>
              <option value="3-5 min">⏳ 3-5 นาที</option>
              <option value="5-10 min">⌛ 5-10 นาที</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="text-[10px] uppercase font-black text-slate-400 block mb-1">
              🔄 เรียงลำดับตาม
            </label>
            <select
              value={sortBy}
              onChange={(e) => {
                sound.playClick();
                setSortBy(e.target.value as any);
              }}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="recommended">🔥 แนะนำสำหรับคุณ</option>
              <option value="popular">⭐ ยอดนิยม</option>
              <option value="rating">🏆 คะแนนความสนุก</option>
              <option value="players">👥 ผู้เล่นสูงสุด</option>
              <option value="name">🔤 ชื่อเกม (ก-ฮ)</option>
              <option value="fastest">⚡ จบไวที่สุด</option>
            </select>
          </div>
        </div>

        {/* Results summary & Reset filter */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span className="font-bold">
            พบ <span className="text-indigo-600 font-black">{filteredGames.length}</span> จาก 71 เกม
          </span>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="text-indigo-600 hover:text-indigo-800 font-black flex items-center gap-1 hover:underline cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      </section>

      {/* ─── 8. ALL GAMES GRID (RESPONSIVE 1-4 COLUMNS) ───── */}
      {filteredGames.length === 0 ? (
        <div className="w-full bg-white rounded-3xl p-10 border border-slate-200 text-center max-w-md mx-auto my-8">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-3">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-black text-slate-900 mb-1">ไม่พบเกมที่ตรงกับตัวกรอง</h3>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            ลองปรับเปลี่ยนคำค้นหา หรือลดตัวกรองจำนวนผู้เล่นและอุปกรณ์เพื่อดูเกมทั้งหมด
          </p>
          <Button onClick={clearAllFilters} size="sm" className="rounded-xl font-black cursor-pointer">
            ล้างตัวกรองทั้งหมด
          </Button>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
          {filteredGames.map((game) => {
            const isFav = favorites.includes(game.id);
            const IconComponent = IconMap[game.icon] || Gamepad2;

            return (
              <div
                key={game.id}
                onClick={() => setDetailGame(game)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setDetailGame(game);
                  }
                }}
                className="group bg-white rounded-3xl border border-slate-200/80 p-4 hover:border-indigo-300 hover:shadow-md active:scale-[0.99] transition-all duration-200 flex flex-col justify-between cursor-pointer relative overflow-hidden focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              >
                <div>
                  {/* Top Row: Category + Badges + Favorite */}
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-black uppercase text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100/80">
                      {game.primaryCategory}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {game.isNew && (
                        <span className="text-[9px] font-black bg-emerald-500 text-white px-1.5 py-0.5 rounded-md shadow-2xs">
                          NEW
                        </span>
                      )}
                      {game.isPopular && (
                        <span className="text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.5 rounded-md shadow-2xs">
                          HOT
                        </span>
                      )}
                      <button
                        onClick={(e) => handleToggleFav(game.id, e)}
                        className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                          isFav
                            ? 'text-rose-500 bg-rose-50 hover:bg-rose-100'
                            : 'text-slate-300 hover:text-slate-500 hover:bg-slate-100'
                        }`}
                        aria-label={isFav ? 'ลบออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
                      >
                        <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Icon & Title */}
                  <div className="flex items-start gap-3 mb-2.5">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center font-black text-xl shadow-xs group-hover:scale-105 transition-transform shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-base font-black text-slate-900 leading-tight group-hover:text-indigo-600 transition-colors truncate">
                        {game.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {game.desc}
                      </p>
                    </div>
                  </div>

                  {/* Badges Info Row */}
                  <div className="flex flex-wrap items-center gap-1.5 mt-3 text-[11px] font-bold text-slate-600">
                    <span className="bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Users className="w-3 h-3 text-slate-400" /> {game.minPlayers}–{game.maxPlayers} คน
                    </span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" /> {game.estimatedDuration}
                    </span>
                    <span className="bg-slate-100 px-2 py-0.5 rounded-md">
                      {game.difficulty === 'easy' ? '🟢 ง่าย' : game.difficulty === 'normal' ? '🟡 ปานกลาง' : '🔴 ท้าทาย'}
                    </span>
                  </div>
                </div>

                {/* Bottom Action Row */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-slate-400 text-[10px]">
                    {game.controls.mobileSupported && <span title="รองรับมือถือ"><Smartphone className="w-3.5 h-3.5" /></span>}
                    {game.controls.desktopSupported && <span title="รองรับคอมพิวเตอร์"><Monitor className="w-3.5 h-3.5" /></span>}
                    {game.controls.tabletSupported && <span title="รองรับแท็บเล็ต"><Tablet className="w-3.5 h-3.5" /></span>}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={(e) => handleShareGame(game, e)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                      title="แชร์ชวนเพื่อน"
                      aria-label="แชร์เกม"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handlePlayNow(game.id, e)}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-2xs flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" /> เล่นเลย
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 9. GAME DETAIL MODAL ──────────────────────────── */}
      {detailGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-7 w-full max-w-lg relative overflow-hidden max-h-[90vh] flex flex-col focus:outline-hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-game-title"
          >
            <button
              onClick={() => setDetailGame(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer z-10"
              aria-label="ปิดหน้ารายละเอียดเกม"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="overflow-y-auto space-y-4 pr-1 scrollbar-thin">
              {/* Header */}
              <div className="flex items-start gap-3.5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center text-2xl shadow-md shrink-0">
                  🎮
                </div>
                <div className="flex-1 min-w-0 pr-6">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                      {detailGame.primaryCategory}
                    </span>
                    {detailGame.isNew && (
                      <span className="text-[9px] font-black bg-emerald-500 text-white px-1.5 py-0.5 rounded-md">
                        NEW
                      </span>
                    )}
                    {detailGame.isPopular && (
                      <span className="text-[9px] font-black bg-rose-500 text-white px-1.5 py-0.5 rounded-md">
                        HOT
                      </span>
                    )}
                  </div>
                  <h3 id="modal-game-title" className="text-xl font-black text-slate-900 mt-1">
                    {detailGame.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{detailGame.desc}</p>
                </div>
              </div>

              {/* Spec Pills */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold">
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 block mb-0.5">👥 ผู้เล่น</span>
                  <span className="text-slate-800 font-black">{detailGame.minPlayers}–{detailGame.maxPlayers} คน</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 block mb-0.5">⏱️ เวลาต่อรอบ</span>
                  <span className="text-slate-800 font-black">{detailGame.estimatedDuration}</span>
                </div>
                <div className="p-2.5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] text-slate-400 block mb-0.5">🎯 ความยาก</span>
                  <span className="text-slate-800 font-black">
                    {detailGame.difficulty === 'easy' ? '🟢 ง่าย' : detailGame.difficulty === 'normal' ? '🟡 ปานกลาง' : '🔴 ท้าทาย'}
                  </span>
                </div>
              </div>

              {/* How to play */}
              <div className="p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100">
                <h4 className="text-xs font-black text-indigo-900 mb-1 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-indigo-600" /> วิธีการเล่น
                </h4>
                <p className="text-xs text-indigo-950 leading-relaxed">{detailGame.howToPlay}</p>
              </div>

              {/* Rules */}
              {detailGame.rules && detailGame.rules.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-slate-700 mb-1.5 uppercase tracking-wider">
                    📋 กติกาสำคัญ
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {detailGame.rules.map((rule, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Controls */}
              <div>
                <h4 className="text-xs font-black text-slate-700 mb-1.5 uppercase tracking-wider">
                  🕹️ การควบคุม & อุปกรณ์ที่รองรับ
                </h4>
                <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-600">
                  {detailGame.controls.touch && (
                    <span className="bg-slate-100 px-2.5 py-1 rounded-xl flex items-center gap-1">
                      📱 แตะสัมผัส (Touch)
                    </span>
                  )}
                  {detailGame.controls.mouse && (
                    <span className="bg-slate-100 px-2.5 py-1 rounded-xl flex items-center gap-1">
                      🖱️ เมาส์ (Mouse / Click)
                    </span>
                  )}
                  {detailGame.controls.keyboard && (
                    <span className="bg-slate-100 px-2.5 py-1 rounded-xl flex items-center gap-1">
                      ⌨️ คีย์บอร์ด (Keyboard)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 mt-3 border-t border-slate-100 flex gap-2 shrink-0">
              <Button
                variant="outline"
                onClick={(e) => handleToggleFav(detailGame.id, e)}
                className={`py-3.5 px-4 rounded-2xl text-xs font-bold cursor-pointer ${
                  favorites.includes(detailGame.id) ? 'text-rose-600 border-rose-200 bg-rose-50' : ''
                }`}
              >
                <Heart className={`w-4 h-4 mr-1 ${favorites.includes(detailGame.id) ? 'fill-rose-600' : ''}`} />
                {favorites.includes(detailGame.id) ? 'รายการโปรดแล้ว' : 'เพิ่มในรายการโปรด'}
              </Button>
              <Button
                onClick={() => handlePlayNow(detailGame.id)}
                className="flex-1 py-3.5 text-sm font-black rounded-2xl bg-indigo-600 hover:bg-indigo-700 shadow-md cursor-pointer"
              >
                <Play className="w-4 h-4 mr-1.5 fill-current" /> สร้างห้องเล่นทันที
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <OnboardingModal
        isOpen={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onSelectGame={(gId) => handlePlayNow(gId)}
      />
      <QuickPlayModal isOpen={showQuickPlay} onClose={() => setShowQuickPlay(false)} />
      <RandomGameModal isOpen={showRandomModal} onClose={() => setShowRandomModal(false)} />
    </div>
  );
}
