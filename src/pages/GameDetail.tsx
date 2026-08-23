import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getGameDefinition, GameDefinitionFull } from '../games/gameDefinitions';
import {
  gameDiscoveryService,
  GameDiscoveryMetadata
} from '../services/gameDiscoveryService';
import { ratingService, GameRatingSummary } from '../services/ratingService';
import { favoriteService } from '../services/favoriteService';
import { recentGameService } from '../services/recentGameService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  Sparkles,
  Users,
  Clock,
  Flame,
  Star,
  Share2,
  Heart,
  Play,
  ArrowLeft,
  Award,
  AlertCircle,
  Smartphone,
  Monitor,
  Tablet,
  CheckCircle2,
  Info
} from 'lucide-react';
import toast from 'react-hot-toast';

export function GameDetail() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();

  const game = gameId ? getGameDefinition(gameId as any) : undefined;
  const discoveryMeta = gameId ? gameDiscoveryService.getMetadata(gameId) : undefined;

  const [ratingSummary, setRatingSummary] = useState<GameRatingSummary | null>(null);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [isFav, setIsFav] = useState(false);

  useEffect(() => {
    if (gameId) {
      setRatingSummary(ratingService.getGameRatingSummary(gameId));
      setUserRating(ratingService.getUserRating(gameId));
      setIsFav(favoriteService.isFavorite(gameId));
    }
  }, [gameId]);

  if (!game || !gameId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">ไม่พบข้อมูลเกม</h2>
        <p className="text-xs text-slate-500 mb-6">เกมนี้อาจถูกลบหรือระบุรหัสไม่ถูกต้อง</p>
        <Button onClick={() => navigate('/games')} size="sm">กลับไปหน้ารวมเกม</Button>
      </div>
    );
  }

  const handleRate = async (stars: number) => {
    setUserRating(stars);
    const updated = await ratingService.rateGame(gameId, stars);
    setRatingSummary(updated);
    toast.success(`ขอบคุณสำหรับคะแนนรีวิว ${stars} ดาว! ⭐`);
  };

  const handleToggleFav = () => {
    favoriteService.toggleFavorite(gameId);
    setIsFav(favoriteService.isFavorite(gameId));
  };

  const handleShare = () => {
    sound.playClick();
    const url = `${window.location.origin}/games/${gameId}`;
    const text = `🎮 มาดูเกม "${game.name}" บน DuoPlay! น่าเล่นมากๆ 👇`;

    if (navigator.share) {
      navigator.share({ title: game.name, text, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${text}\n${url}`);
      toast.success('คัดลอกลิงก์เกมแล้ว! 📋');
    }
  };

  const handlePlayNow = () => {
    sound.playClick();
    recentGameService.addRecentGame(gameId);
    navigate(`/create?game=${gameId}`);
  };

  // Find similar games in same primary/secondary category
  const allMeta = gameDiscoveryService.getAllMetadata();
  const similarMeta = allMeta
    .filter((g) => g.id !== gameId && g.categories.some((c) => discoveryMeta?.categories.includes(c)))
    .slice(0, 3);

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-2xl mx-auto w-full">
      {/* Top Back Button */}
      <div className="w-full flex items-center justify-between mb-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2.5 rounded-2xl bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer shadow-2xs"
        >
          <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleFav}
            className={`p-2.5 rounded-2xl bg-white border border-slate-200/80 transition-all cursor-pointer shadow-2xs ${
              isFav ? 'text-rose-500 bg-rose-50 border-rose-200' : 'text-slate-400 hover:text-rose-500'
            }`}
            title={isFav ? 'ลบออกจากรายการโปรด' : 'เพิ่มในรายการโปรด'}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
          <button
            onClick={handleShare}
            className="p-2.5 rounded-2xl bg-white border border-slate-200/80 text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer shadow-2xs"
            title="แชร์ชวนเพื่อน"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Game Header Card */}
      <div className="w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-md mb-6 text-center">
        <div className="w-20 h-20 bg-gradient-to-tr from-indigo-500 to-purple-600 text-white rounded-3xl flex items-center justify-center mx-auto mb-4 text-4xl shadow-md border-4 border-white">
          🎮
        </div>

        <div className="flex items-center justify-center gap-1.5 mb-2">
          <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full uppercase border border-indigo-100">
            {discoveryMeta?.primaryCategory || game.category}
          </span>
          {discoveryMeta?.isNew && (
            <span className="text-[9px] font-black bg-emerald-500 text-white px-2 py-0.5 rounded-md shadow-2xs">
              NEW
            </span>
          )}
          {discoveryMeta?.isPopular && (
            <span className="text-[9px] font-black bg-rose-500 text-white px-2 py-0.5 rounded-md shadow-2xs">
              HOT
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
          {game.name}
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 mb-6 max-w-md mx-auto leading-relaxed">
          {game.desc}
        </p>

        {/* Quick Spec Pills */}
        <div className="grid grid-cols-3 gap-2.5 p-3.5 bg-slate-50 rounded-2xl border border-slate-100 mb-6">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-0.5">👥 ผู้เล่น</span>
            <strong className="text-xs font-black text-slate-800">{game.minPlayers} - {game.maxPlayers} คน</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-0.5">⏱️ เวลาต่อรอบ</span>
            <strong className="text-xs font-black text-slate-800">
              {discoveryMeta?.estimatedDuration || '3-5 min'}
            </strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block mb-0.5">🎯 ความยาก</span>
            <strong className="text-xs font-black text-slate-800">
              {discoveryMeta?.difficulty === 'easy' ? '🟢 ง่าย' : discoveryMeta?.difficulty === 'normal' ? '🟡 ปานกลาง' : '🔴 ท้าทาย'}
            </strong>
          </div>
        </div>

        {/* How To Play */}
        {discoveryMeta?.howToPlay && (
          <div className="p-4 bg-indigo-50/70 rounded-2xl border border-indigo-100 text-left mb-5">
            <h4 className="text-xs font-black text-indigo-900 mb-1 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-indigo-600" /> วิธีการเล่น
            </h4>
            <p className="text-xs text-indigo-950 leading-relaxed">{discoveryMeta.howToPlay}</p>
          </div>
        )}

        {/* Rules */}
        {discoveryMeta?.rules && discoveryMeta.rules.length > 0 && (
          <div className="text-left mb-5">
            <h4 className="text-xs font-black text-slate-700 mb-2 uppercase tracking-wider">
              📋 กติกาสำคัญ
            </h4>
            <ul className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
              {discoveryMeta.rules.map((rule, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Controls & Device Support */}
        {discoveryMeta?.controls && (
          <div className="text-left mb-6">
            <h4 className="text-xs font-black text-slate-700 mb-2 uppercase tracking-wider">
              🕹️ อุปกรณ์ & การควบคุม
            </h4>
            <div className="flex flex-wrap gap-2 text-xs font-bold text-slate-600">
              {discoveryMeta.controls.touch && (
                <span className="bg-slate-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-indigo-500" /> แตะสัมผัส (Touch)
                </span>
              )}
              {discoveryMeta.controls.mouse && (
                <span className="bg-slate-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                  <Monitor className="w-3.5 h-3.5 text-indigo-500" /> เมาส์ (Mouse)
                </span>
              )}
              {discoveryMeta.controls.keyboard && (
                <span className="bg-slate-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                  ⌨️ คีย์บอร์ด (Keyboard)
                </span>
              )}
            </div>
          </div>
        )}

        {/* Interactive Rating Section */}
        <div className="pt-4 border-t border-slate-100">
          <p className="text-xs font-bold text-slate-700 mb-2">
            {userRating ? 'คะแนนรีวิวของคุณ:' : 'คุณคิดว่าเกมนี้สนุกแค่ไหน? ให้คะแนนรีวิว:'}
          </p>
          <div className="flex justify-center gap-2 mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => handleRate(star)}
                className="p-1 text-2xl transition-transform hover:scale-125 cursor-pointer"
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= (userRating || 0)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 hover:text-amber-300'
                  }`}
                />
              </button>
            ))}
          </div>
          <span className="text-[10px] text-slate-400 font-bold">
            ({ratingSummary?.totalRatings || 1} รีวิวจากผู้เล่น)
          </span>
        </div>
      </div>

      {/* Primary Start Game CTA */}
      <Button
        onClick={handlePlayNow}
        size="lg"
        className="w-full py-5 text-base font-black shadow-lg bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl mb-8 cursor-pointer"
      >
        <Play className="w-5 h-5 mr-2 fill-current" /> สร้างห้องและเริ่มเล่นทันที ➔
      </Button>

      {/* ─── SIMILAR GAMES SECTION ─────────────────────────── */}
      {similarMeta.length > 0 && (
        <div className="w-full text-left">
          <h3 className="text-sm font-black text-slate-800 mb-3 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-500" /> เกมที่คล้ายกันที่คุณอาจชอบ
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {similarMeta.map((sim) => (
              <div
                key={sim.id}
                onClick={() => {
                  sound.playClick();
                  navigate(`/games/${sim.id}`);
                }}
                className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-xs hover:border-indigo-300 transition-all cursor-pointer"
              >
                <span className="text-[10px] font-black text-indigo-600 uppercase bg-indigo-50 px-2 py-0.5 rounded-md">
                  {sim.primaryCategory}
                </span>
                <h4 className="font-black text-slate-800 text-xs truncate mt-1.5">{sim.name}</h4>
                <span className="text-[10px] text-slate-400 mt-1 block font-bold">
                  👥 {sim.minPlayers}-{sim.maxPlayers} คน • {sim.estimatedDuration}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
