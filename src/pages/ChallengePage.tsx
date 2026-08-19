import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { challengeService, FriendChallenge } from '../services/challengeService';
import { getGameDefinition } from '../games/gameDefinitions';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { sound } from '../utils/sound';
import {
  Swords,
  Trophy,
  Crown,
  Share2,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Flame,
  AlertCircle,
  Home,
  CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';

export function ChallengePage() {
  const { challengeId } = useParams<{ challengeId: string }>();
  const navigate = useNavigate();

  const [challenge, setChallenge] = useState<FriendChallenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [myScoreInput, setMyScoreInput] = useState<number>(0);

  useEffect(() => {
    if (challengeId) {
      challengeService.getChallenge(challengeId).then((data) => {
        setChallenge(data);
        setLoading(false);
      });
    }
  }, [challengeId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
        <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center mb-3 animate-pulse">
          <Swords className="w-7 h-7" />
        </div>
        <p className="text-xs font-bold text-slate-500">กำลังโหลดคำท้า...</p>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center max-w-md mx-auto">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-3xl flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">ไม่พบคำท้านี้</h2>
        <p className="text-xs text-slate-500 mb-6">รหัสคำท้าอาจไม่ถูกต้องหรือหมดอายุแล้ว</p>
        <Button onClick={() => navigate('/')} size="sm">กลับหน้าแรก</Button>
      </div>
    );
  }

  const gameDef = getGameDefinition(challenge.gameId as any);
  const isExpired = challenge.status === 'expired';
  const isCompleted = challenge.status === 'completed';

  const handleShare = () => {
    sound.playClick();
    const url = challengeService.getShareUrl(challenge.challengeId);
    const text = `⚔️ ${challenge.creatorName} ท้าคุณประลองเกม "${gameDef?.name || 'DuoPlay'}"!\n🔥 คะแนนที่ต้องทำลาย: ${challenge.creatorScore} แต้ม\n👇 แตะเพื่อรับคำท้า:`;

    if (navigator.share) {
      navigator.share({ title: 'DuoPlay Challenge', text, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(`${text}\n${url}`);
      toast.success('คัดลอกลิงก์คำท้าแล้ว! 📋');
    }
  };

  const handleSimulatePlay = async () => {
    // In challenge flow, create room or simulate score calculation
    sound.playClick();
    const simulatedScore = Math.floor(Math.random() * 400) + 600; // 600 - 1000
    const updated = await challengeService.submitOpponentScore(challenge.challengeId, simulatedScore);
    if (updated) {
      setChallenge(updated);
      toast.success('ส่งผลคะแนนประลองเรียบร้อย! 🏆');
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-10 pb-24 px-4 max-w-lg mx-auto text-center">
      {/* Header Badge */}
      <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-4 py-1.5 rounded-full uppercase inline-flex items-center gap-1.5 mb-4 shadow-2xs">
        <Swords className="w-3.5 h-3.5" /> 1v1 FRIEND CHALLENGE
      </span>

      <h1 className="text-3xl font-black text-slate-900 mb-1">
        ศึกประลองคะแนน ⚔️
      </h1>
      <p className="text-xs text-slate-500 mb-6">
        เกม: <strong className="text-indigo-600 font-bold">{gameDef?.name || challenge.gameId}</strong>
      </p>

      {/* ─── BATTLE COMPARISON CARD ─────────────────────────── */}
      <div className="w-full bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl mb-6 relative overflow-hidden">
        <div className="grid grid-cols-2 gap-4 items-center">
          {/* Creator */}
          <div className="flex flex-col items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="relative mb-2">
              <span className="text-3xl">{challenge.creatorAvatar}</span>
              {isCompleted && challenge.winner === 'creator' && (
                <Crown className="w-6 h-6 text-amber-500 fill-amber-400 absolute -top-3.5 -right-2" />
              )}
            </div>
            <span className="text-xs font-bold text-slate-700 truncate max-w-full mb-1">
              {challenge.creatorName}
            </span>
            <span className="text-[10px] text-slate-400 font-bold uppercase">ผู้สร้างคำท้า</span>
            <div className="mt-2 text-2xl font-black text-amber-600">
              {challenge.creatorScore} <span className="text-[10px] text-slate-400 font-normal">pts</span>
            </div>
          </div>

          {/* Opponent */}
          <div className="flex flex-col items-center p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
            <div className="relative mb-2">
              <span className="text-3xl">{challenge.opponentAvatar || '❓'}</span>
              {isCompleted && challenge.winner === 'opponent' && (
                <Crown className="w-6 h-6 text-amber-500 fill-amber-400 absolute -top-3.5 -right-2" />
              )}
            </div>
            <span className="text-xs font-bold text-slate-700 truncate max-w-full mb-1">
              {challenge.opponentName || 'คุณ (ผู้ท้าชิง)'}
            </span>
            <span className="text-[10px] text-indigo-500 font-bold uppercase">
              {isCompleted ? 'ผลคะแนน' : 'รอประลอง'}
            </span>
            <div className="mt-2 text-2xl font-black text-indigo-600">
              {isCompleted ? `${challenge.opponentScore} pts` : '???'}
            </div>
          </div>
        </div>

        {/* Status Outcome */}
        {isCompleted && (
          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200">
              <h3 className="text-base font-black text-amber-900 flex items-center justify-center gap-1.5">
                <Trophy className="w-5 h-5 text-amber-600" />
                {challenge.winner === 'creator'
                  ? `👑 ${challenge.creatorName} ชนะการประลอง!`
                  : challenge.winner === 'opponent'
                  ? `👑 ${challenge.opponentName} คว้าชัยชนะสำเร็จ!`
                  : '🤝 เสมอกันเป๊ะ!'}
              </h3>
            </div>
          </div>
        )}
      </div>

      {/* ─── ACTION BUTTONS ─────────────────────────────────── */}
      <div className="w-full flex flex-col gap-3">
        {!isCompleted && !isExpired && (
          <Button
            size="lg"
            className="w-full py-6 text-base font-black shadow-md bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl"
            onClick={handleSimulatePlay}
          >
            <Swords className="w-5 h-5 mr-2" /> รับคำท้าและเริ่มเล่นเลย!
          </Button>
        )}

        <Button
          variant="outline"
          size="lg"
          className="w-full py-4 text-xs font-bold rounded-2xl"
          onClick={handleShare}
        >
          <Share2 className="w-4 h-4 mr-1.5 text-indigo-600" /> แชร์คำท้านี้ให้เพื่อนคนอื่น
        </Button>

        <Button
          variant="secondary"
          size="sm"
          className="rounded-2xl py-3 text-xs font-bold"
          onClick={() => navigate('/')}
        >
          <Home className="w-4 h-4 mr-1.5" /> กลับหน้าแรก DuoPlay
        </Button>
      </div>
    </div>
  );
}
