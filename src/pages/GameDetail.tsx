import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getGameDefinition, GameDefinitionFull } from '../games/gameDefinitions';
import { getExtendedMetadata, recommendationService } from '../services/recommendationService';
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
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

export function GameDetail() {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();

  const game = gameId ? getGameDefinition(gameId as any) : undefined;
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

  const meta = getExtendedMetadata(gameId);
  const similarGames = recommendationService.getSimilarGames(gameId, 3);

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

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-xl mx-auto">
      {/* Top Back Button */}
      <div className="w-full flex items-center justify-between mb-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-2xl bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50 flex items-center gap-1 text-xs font-bold transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> ย้อนกลับ
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleToggleFav}
            className="p-2.5 rounded-2xl bg-white border border-slate-200/80 text-slate-400 hover:text-pink-500 transition-colors cursor-pointer"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-pink-500 text-pink-500' : ''}`} />
          </button>
          <button
            onClick={handleShare}
            className="p-2.5 rounded-2xl bg-white border border-slate-200/80 text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Game Header Card */}
      <div className="w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl mb-6 text-center">
        <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-4 text-3xl shadow-inner">
          <Sparkles className="w-10 h-10 text-indigo-500" />
        </div>

        <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase mb-2 inline-block">
          {game.category === 'couple' ? '💕 สำหรับคู่รัก' : game.category === 'friends' ? '😂 สำหรับเพื่อนซี้' : '👥 สำหรับปาร์ตี้'}
        </span>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
          {game.name}
        </h1>

        <p className="text-xs sm:text-sm text-slate-500 mb-6 leading-relaxed">
          {game.desc}
        </p>

        {/* Quick Spec Pills */}
        <div className="grid grid-cols-3 gap-2 p-3.5 bg-slate-50 rounded-2xl border border-slate-100 mb-6">
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">👥 จำนวนผู้เล่น</span>
            <strong className="text-xs font-black text-slate-800">{game.minPlayers} - {game.maxPlayers} คน</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">⏱️ เวลาโดยประมาณ</span>
            <strong className="text-xs font-black text-slate-800">{meta.duration.min} - {meta.duration.max} นาที</strong>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold block">⭐ คะแนนรีวิว</span>
            <strong className="text-xs font-black text-amber-600">
              {ratingSummary?.averageRating || 4.8} / 5
            </strong>
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap justify-center gap-1.5 mb-6">
          {meta.tags.map((t) => (
            <span key={t} className="text-[11px] font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-xl">
              #{t}
            </span>
          ))}
        </div>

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
          <span className="text-[10px] text-slate-400">
            ({ratingSummary?.totalRatings || 0} รีวิวจากผู้เล่น)
          </span>
        </div>
      </div>

      {/* Primary Start Game CTA */}
      <Button
        onClick={handlePlayNow}
        size="lg"
        className="w-full py-6 text-base font-black shadow-lg bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl mb-8"
      >
        <Play className="w-5 h-5 mr-2 fill-current" /> สร้างห้องและเริ่มเล่นทันที ➔
      </Button>

      {/* ─── SIMILAR GAMES SECTION ─────────────────────────── */}
      {similarGames.length > 0 && (
        <div className="w-full text-left">
          <h3 className="text-sm font-black text-slate-800 mb-3 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-500" /> เกมที่คล้ายกันที่คุณอาจชอบ
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {similarGames.map((sim) => (
              <div
                key={sim.id}
                onClick={() => {
                  sound.playClick();
                  navigate(`/games/${sim.id}`);
                }}
                className="p-4 bg-white rounded-2xl border border-slate-100 shadow-2xs hover:shadow-xs hover:border-indigo-200 transition-all cursor-pointer"
              >
                <span className="text-[10px] font-bold text-indigo-600 uppercase">{sim.category}</span>
                <h4 className="font-bold text-slate-800 text-xs truncate mt-0.5">{sim.name}</h4>
                <span className="text-[10px] text-slate-400 mt-1 block">👥 {sim.minPlayers}-{sim.maxPlayers} คน</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
