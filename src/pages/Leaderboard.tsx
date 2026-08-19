import React, { useState } from 'react';
import { leaderboardService, LeaderboardCategory, LeaderboardTimeframe } from '../services/leaderboardService';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { sound } from '../utils/sound';
import {
  Trophy,
  Crown,
  Flame,
  Gamepad2,
  Medal,
  Sparkles,
  Award,
  ArrowRight,
  TrendingUp
} from 'lucide-react';

export function Leaderboard() {
  const [category, setCategory] = useState<LeaderboardCategory>('xp');
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('all');

  const { topPlayers, myRank } = leaderboardService.getLeaderboard(category, timeframe);

  const podium1 = topPlayers[0];
  const podium2 = topPlayers[1];
  const podium3 = topPlayers[2];

  const getScoreLabel = () => {
    if (category === 'streak') return 'ชนะติดกัน';
    if (category === 'games') return 'เกมที่เล่น';
    if (category === 'wins') return 'ครั้งที่ชนะ';
    return 'XP';
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-3xl mx-auto w-full">
      {/* Header */}
      <div className="w-full text-center mb-6">
        <div className="w-16 h-16 bg-amber-100 text-amber-500 rounded-3xl flex items-center justify-center mx-auto mb-3 shadow-md">
          <Trophy className="w-8 h-8 fill-amber-400" />
        </div>

        <span className="text-[11px] font-black text-amber-600 bg-amber-50 px-3.5 py-1 rounded-full uppercase inline-flex items-center gap-1 mb-2 shadow-2xs">
          <Crown className="w-3.5 h-3.5 fill-amber-500" /> GLOBAL DUOPLAY RANKINGS
        </span>

        <h1 className="text-3xl font-black text-slate-900 mb-1">
          หอเกียรติยศระดับโลก 🏆
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          จัดอันดับผู้เล่นยอดเยี่ยมประจำแพลตฟอร์ม DuoPlay ในทุกโหมดการเล่น
        </p>
      </div>

      {/* Category Tabs */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
        {[
          { id: 'xp', label: '🏆 คะแนน XP', icon: Sparkles },
          { id: 'streak', label: '🔥 Win Streak', icon: Flame },
          { id: 'games', label: '🎮 จำนวนเกม', icon: Gamepad2 },
          { id: 'wins', label: '🥇 ชนะสูงสุด', icon: Medal },
        ].map((tab) => {
          const isSelected = category === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                sound.playClick();
                setCategory(tab.id as any);
              }}
              className={`p-3 rounded-2xl text-xs font-black transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/20'
                  : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80 shadow-2xs'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ─── TOP PODIUM (#1, #2, #3) ─────────────────────────── */}
      {podium1 && (
        <div className="w-full bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent rounded-3xl p-6 border border-amber-200/60 shadow-sm mb-6 text-center">
          <div className="flex items-end justify-center gap-3 pt-2">
            {/* #2 */}
            {podium2 && (
              <div className="flex-1 flex flex-col items-center">
                <span className="text-3xl mb-1">{podium2.avatar}</span>
                <span className="font-bold text-xs text-slate-800 truncate max-w-[90px] sm:max-w-[120px]">{podium2.name}</span>
                <span className="text-[11px] font-black text-slate-500">{podium2.score} {getScoreLabel()}</span>
                <div className="w-full h-20 bg-slate-200 rounded-t-2xl mt-2 flex items-center justify-center font-black text-slate-600 text-lg shadow-inner">
                  🥈 2
                </div>
              </div>
            )}

            {/* #1 */}
            <div className="flex-1 flex flex-col items-center relative -top-3">
              <div className="relative mb-1">
                <span className="text-4xl">{podium1.avatar}</span>
                <Crown className="w-6 h-6 text-amber-500 fill-amber-400 absolute -top-3.5 -right-1" />
              </div>
              <span className="font-black text-sm text-slate-900 truncate max-w-[100px] sm:max-w-[140px]">{podium1.name}</span>
              <span className="text-xs font-black text-amber-600">{podium1.score} {getScoreLabel()}</span>
              <div className="w-full h-28 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-t-2xl mt-2 flex items-center justify-center font-black text-yellow-900 text-2xl shadow-md">
                🥇 1
              </div>
            </div>

            {/* #3 */}
            {podium3 && (
              <div className="flex-1 flex flex-col items-center">
                <span className="text-3xl mb-1">{podium3.avatar}</span>
                <span className="font-bold text-xs text-slate-800 truncate max-w-[90px] sm:max-w-[120px]">{podium3.name}</span>
                <span className="text-[11px] font-black text-amber-800">{podium3.score} {getScoreLabel()}</span>
                <div className="w-full h-16 bg-amber-100 rounded-t-2xl mt-2 flex items-center justify-center font-black text-amber-800 text-base shadow-inner">
                  🥉 3
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── FULL LEADERBOARD LIST ─────────────────────────── */}
      <div className="w-full bg-white rounded-3xl p-5 shadow-xs border border-slate-100 mb-6">
        <h3 className="text-xs font-black text-slate-700 uppercase mb-3 flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-indigo-500" /> ตารางคะแนนรวมทั้งหมด
        </h3>

        <div className="space-y-2">
          {topPlayers.map((player) => (
            <div
              key={`${player.rank}_${player.name}`}
              className={`flex items-center p-3.5 rounded-2xl transition-all ${
                player.isMe
                  ? 'bg-indigo-50/80 border-2 border-indigo-300 shadow-2xs'
                  : player.rank <= 3
                  ? 'bg-amber-50/50 border border-amber-100'
                  : 'bg-slate-50 border border-slate-100'
              }`}
            >
              <div className={`w-8 font-black text-sm text-center ${player.rank === 1 ? 'text-amber-600 font-extrabold' : 'text-slate-400'}`}>
                #{player.rank}
              </div>
              <span className="text-2xl mr-3 select-none">{player.avatar}</span>

              <div className="flex-1 text-left truncate">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800 text-xs sm:text-sm truncate">{player.name}</span>
                  {player.isMe && (
                    <span className="text-[10px] bg-indigo-600 text-white font-bold px-1.5 py-0.2 rounded-md">คุณ</span>
                  )}
                </div>
                {player.badge && (
                  <span className="text-[10px] font-bold text-slate-400 block">{player.badge}</span>
                )}
              </div>

              <div className="font-black text-sm sm:text-base text-right">
                <span className="text-indigo-600">{player.score}</span>
                <span className="text-[10px] text-slate-400 font-normal ml-1">{getScoreLabel()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
