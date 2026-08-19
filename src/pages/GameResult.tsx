import React, { useEffect, useState } from 'react';
import { useRoomStore } from '../store/roomStore';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { GAME_DEFINITIONS, getGameDefinition } from '../games/gameDefinitions';
import { profileService } from '../services/profileService';
import { achievementService } from '../services/achievementService';
import { challengeService } from '../services/challengeService';
import { GameSelectorModal } from '../components/room/GameSelectorModal';
import { ShareResultCardModal } from '../components/social/ShareResultCardModal';
import { sound } from '../utils/sound';
import {
  Trophy,
  Home,
  RotateCcw,
  LayoutDashboard,
  Crown,
  Sparkles,
  ArrowRight,
  Flame,
  Zap,
  Medal,
  Award,
  Share2,
  Camera,
  Swords,
  Gamepad2,
  Shuffle,
  History,
} from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

import { trackEvent } from '../services/analyticsService';

export function GameResult() {
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const advanceGameNight = useRoomStore((state) => state.advanceGameNight);
  const startGameNight = useRoomStore((state) => state.startGameNight);
  const playAgain = useRoomStore((state) => state.playAgain);
  const selectGame = useRoomStore((state) => state.selectGame);
  const returnToLobby = useRoomStore((state) => state.returnToLobby);
  const randomNextGame = useRoomStore((state) => state.randomNextGame);
  const navigate = useNavigate();

  const [hasRecordedResult, setHasRecordedResult] = useState(false);
  const [showStoryCard, setShowStoryCard] = useState(false);
  const [showGameSelector, setShowGameSelector] = useState(false);

  // Auto-navigate when room transitions to playing or waiting
  useEffect(() => {
    if (!room) return;
    if (room.status === 'playing') {
      navigate(`/room/${room.roomCode}/game/${room.gameType}`);
    } else if (room.status === 'waiting') {
      navigate(`/room/${room.roomCode || room.roomId}/lobby`);
    }
  }, [room?.status, room?.gameType, room?.roomCode, room?.roomId, navigate]);

  // Sort single game scores descending
  const sortedPlayers = Object.entries(room?.scores || {})
    .sort(([, a], [, b]) => (b || 0) - (a || 0))
    .map(([pId, score]) => ({
      playerId: pId,
      name: room?.players?.[pId]?.name || 'ผู้เล่น',
      avatar: '👑',
      score: score || 0,
    }))
    .filter((p) => p && p.name);

  const highestScore = sortedPlayers.length > 0 ? sortedPlayers[0].score : 0;
  const isWinner = sortedPlayers.length > 0 && sortedPlayers[0].playerId === playerId;
  const winnerPlayer = sortedPlayers[0] || { name: 'ผู้ชนะ', score: 0 };

  // Record profile stats once
  useEffect(() => {
    if (room && playerId && !hasRecordedResult && sortedPlayers.length > 0) {
      sound.playSuccess();
      trackEvent('GAME_RESULT_VIEW', { roomId: room.roomId, gameId: room.gameType });
      profileService.recordGameResult(isWinner, 5, `${room.roomId}_${room.currentRound}`);

      // Check special game achievements
      if (room.gameType === 'draw-and-guess' && isWinner) {
        achievementService.unlock('draw_picasso');
      }

      setHasRecordedResult(true);
    }
  }, [room, playerId, hasRecordedResult, isWinner, sortedPlayers.length]);

  if (!room || !playerId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] p-4 text-center">
        <Trophy className="w-16 h-16 text-amber-400 mb-4 animate-bounce" />
        <h2 className="text-2xl font-bold text-slate-800 mb-2">สรุปผลการแข่งขัน</h2>
        <p className="text-slate-500 mb-6 text-sm">ไม่พบข้อมูลห้องปัจจุบัน</p>
        <Button onClick={() => navigate('/')}>กลับหน้าแรก</Button>
      </div>
    );
  }

  const gameDef = getGameDefinition(room.gameType);
  const gameNight = room.gameNight;
  const isGameNight = Boolean(gameNight && gameNight.enabled);
  const isFinalGame = isGameNight && (gameNight?.currentIndex || 0) >= (gameNight?.totalGames || 3) - 1;
  const nextGameDef = gameNight && !isFinalGame ? getGameDefinition(gameNight.games[(gameNight.currentIndex || 0) + 1]) : null;

  // Cumulative score array for Game Night
  const sortedCumulative = isGameNight
    ? Object.entries(gameNight?.cumulativeScores || {})
        .sort(([, a], [, b]) => (b || 0) - (a || 0))
        .map(([pId, score]) => ({
          playerId: pId,
          name: room.players[pId]?.name || 'ผู้เล่น',
          score: score || 0,
        }))
    : [];

  const handleChallengeFriend = async () => {
    sound.playClick();
    const myScore = room.scores?.[playerId] || highestScore || 850;
    try {
      const challenge = await challengeService.createChallenge(room.gameType, myScore);
      const url = challengeService.getShareUrl(challenge.challengeId);
      const text = `⚔️ ฉันทำคะแนนได้ ${myScore} แต้ม ในเกม "${gameDef?.name}" บน DuoPlay!\n🔥 ท้าคุณมาทำลายสถิตินี้: ${url}`;

      if (navigator.share) {
        navigator.share({ title: 'DuoPlay Challenge', text, url }).catch(() => {});
      } else {
        navigator.clipboard.writeText(text);
        toast.success('คัดลอกลิงก์คำท้าแล้ว! ส่งให้เพื่อนในแชทได้เลย ⚔️📋');
      }
    } catch {
      toast.error('ไม่สามารถสร้างคำท้าได้');
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-6 pb-20 px-4 max-w-lg mx-auto text-center">
      {/* Trophy & Header Banner */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 15 }}
        className="w-20 h-20 bg-amber-100 text-amber-500 rounded-3xl flex items-center justify-center mb-3 shadow-lg shadow-amber-500/20"
      >
        <Trophy className="w-10 h-10 fill-amber-400" />
      </motion.div>

      <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase mb-2 inline-flex items-center gap-1">
        <Sparkles className="w-3.5 h-3.5" />
        {isGameNight
          ? `GAME NIGHT (เกมที่ ${(gameNight?.currentIndex || 0) + 1}/${gameNight?.totalGames})`
          : 'ผลการแข่งขัน'}
      </span>

      <h1 className="text-3xl font-black text-slate-900 mb-1">
        {gameDef?.name || 'สรุปผลเกม'}
      </h1>

      <p className="text-sm font-bold text-slate-500 mb-6">
        {isWinner ? '🎉 ยินดีด้วย! คุณคว้าอันดับ 1 (+30 XP)' : '👏 การแข่งขันจบลงแล้ว (+10 XP)'}
      </p>

      {/* ─── GRAND FINAL PODIUM (FOR MULTIPLAYER SESSIONS) ────── */}
      {((isGameNight && isFinalGame) || (!isGameNight && sortedPlayers.length >= 2)) && (
        <div className="w-full bg-gradient-to-b from-amber-500/10 to-amber-500/5 rounded-3xl p-5 border border-amber-200 shadow-md mb-6">
          <div className="flex items-center justify-center gap-1.5 mb-4 text-amber-800 font-black text-sm">
            <Crown className="w-4 h-4 text-amber-500 fill-amber-400" /> แท่นรับรางวัลชนะเลิศ
          </div>

          <div className="flex items-end justify-center gap-3 pt-2">
            {/* 2nd Place */}
            {(isGameNight ? sortedCumulative[1] : sortedPlayers[1]) && (
              <div className="flex-1 flex flex-col items-center">
                <Avatar name={(isGameNight ? sortedCumulative[1] : sortedPlayers[1]).name} size="md" className="mb-2 ring-2 ring-slate-300" />
                <span className="font-bold text-xs text-slate-800 truncate max-w-full">{(isGameNight ? sortedCumulative[1] : sortedPlayers[1]).name}</span>
                <span className="text-xs font-black text-slate-500">{(isGameNight ? sortedCumulative[1] : sortedPlayers[1]).score} pts</span>
                <div className="w-full h-18 bg-slate-200 rounded-t-2xl mt-2 flex items-center justify-center font-black text-slate-600 text-lg shadow-inner">
                  🥈 2
                </div>
              </div>
            )}

            {/* 1st Place */}
            {(isGameNight ? sortedCumulative[0] : sortedPlayers[0]) && (
              <div className="flex-1 flex flex-col items-center relative -top-3">
                <div className="relative">
                  <Avatar name={(isGameNight ? sortedCumulative[0] : sortedPlayers[0]).name} size="lg" className="mb-2 ring-4 ring-amber-400 shadow-md" />
                  <Crown className="w-6 h-6 text-amber-500 fill-amber-400 absolute -top-4 -right-1" />
                </div>
                <span className="font-black text-sm text-slate-900 truncate max-w-full">{(isGameNight ? sortedCumulative[0] : sortedPlayers[0]).name}</span>
                <span className="text-sm font-black text-amber-600">{(isGameNight ? sortedCumulative[0] : sortedPlayers[0]).score} pts</span>
                <div className="w-full h-28 bg-gradient-to-t from-amber-400 to-yellow-300 rounded-t-2xl mt-2 flex items-center justify-center font-black text-yellow-900 text-2xl shadow-md">
                  🥇 1
                </div>
              </div>
            )}

            {/* 3rd Place */}
            {(isGameNight ? sortedCumulative[2] : sortedPlayers[2]) && (
              <div className="flex-1 flex flex-col items-center">
                <Avatar name={(isGameNight ? sortedCumulative[2] : sortedPlayers[2]).name} size="md" className="mb-2 ring-2 ring-amber-700/40" />
                <span className="font-bold text-xs text-slate-800 truncate max-w-full">{(isGameNight ? sortedCumulative[2] : sortedPlayers[2]).name}</span>
                <span className="text-xs font-black text-amber-800">{(isGameNight ? sortedCumulative[2] : sortedPlayers[2]).score} pts</span>
                <div className="w-full h-14 bg-amber-100 rounded-t-2xl mt-2 flex items-center justify-center font-black text-amber-800 text-base shadow-inner">
                  🥉 3
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── LEADERBOARD CARD ───────────────────────────────── */}
      <div className="w-full bg-white rounded-3xl p-5 shadow-md border border-slate-100 mb-6">
        <h3 className="font-bold text-slate-700 text-sm mb-3 flex items-center gap-1.5">
          <Award className="w-4 h-4 text-indigo-600" />
          {isGameNight ? 'ตารางคะแนนสะสมรวม Game Night' : 'ตารางคะแนนผู้เล่น'}
        </h3>

        <div className="space-y-2">
          {(isGameNight ? sortedCumulative : sortedPlayers).map((player, i) => (
            <div
              key={player.playerId}
              className={`flex items-center p-3.5 rounded-2xl transition-all ${
                i === 0
                  ? 'bg-amber-50/80 border border-amber-200'
                  : 'bg-slate-50 border border-slate-100'
              }`}
            >
              <div
                className={`w-7 font-black text-sm text-center ${
                  i === 0 ? 'text-amber-600' : i === 1 ? 'text-slate-400' : i === 2 ? 'text-amber-800' : 'text-slate-400'
                }`}
              >
                #{i + 1}
              </div>
              <Avatar name={player.name} size="sm" className="mr-3" />
              <div className="flex-1 font-bold text-slate-800 text-sm truncate">
                {player.name} {player.playerId === playerId && <span className="text-xs text-indigo-500 font-normal">(คุณ)</span>}
              </div>
              <div className={`font-black text-base ${i === 0 ? 'text-amber-600' : 'text-indigo-600'}`}>
                {player.score} <span className="text-xs text-slate-400 font-normal">pts</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── ACTION BUTTONS ─────────────────────────────────── */}
      <div className="w-full flex flex-col gap-2.5">
        {/* Challenge Friend & Social Story Card Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            size="lg"
            className="py-4 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-sm"
            onClick={handleChallengeFriend}
          >
            <Swords className="mr-1.5 w-4 h-4" /> 🆚 ท้าเพื่อนประลอง
          </Button>

          <Button
            size="lg"
            variant="outline"
            className="py-4 text-xs font-black border-amber-400 bg-amber-50/60 hover:bg-amber-100 text-amber-900 rounded-2xl shadow-2xs"
            onClick={() => {
              sound.playClick();
              setShowStoryCard(true);
            }}
          >
            <Camera className="mr-1.5 w-4 h-4 text-amber-600" /> 📸 สร้างการ์ดแชร์
          </Button>
        </div>

        {/* Game Night Next Game button */}
        {isGameNight && !isFinalGame && (
          <div className="w-full">
            {isHost ? (
              <Button
                size="lg"
                className="w-full text-base py-5 font-black bg-indigo-600 hover:bg-indigo-700 shadow-md rounded-2xl"
                onClick={() => {
                  sound.playClick();
                  advanceGameNight();
                }}
              >
                เล่นเกมถัดไป ➔ ({nextGameDef?.name || 'เกมถัดไป'})
              </Button>
            ) : (
              <div className="p-3.5 bg-indigo-50 rounded-2xl text-center border border-indigo-100">
                <p className="text-xs font-bold text-indigo-900">
                  รอหัวหน้าห้องกดเริ่มเกมถัดไป ({nextGameDef?.name || 'เกมถัดไป'})...
                </p>
              </div>
            )}
          </div>
        )}

        {/* Regular Play Again or Multi-Game Options */}
        {(!isGameNight || isFinalGame) && (
          <div className="space-y-2.5">
            {isHost ? (
              <>
                <Button
                  size="lg"
                  className="w-full text-base py-5 font-black shadow-md bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl cursor-pointer"
                  onClick={() => {
                    sound.playClick();
                    playAgain();
                  }}
                >
                  <RotateCcw className="mr-2 w-5 h-5" /> เล่นเกมเดิมอีกครั้ง ({gameDef?.name})
                </Button>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="lg"
                    variant="outline"
                    className="py-4 text-xs font-black bg-indigo-50/80 hover:bg-indigo-100 text-indigo-900 border-indigo-200 rounded-2xl cursor-pointer shadow-2xs"
                    onClick={() => {
                      sound.playClick();
                      setShowGameSelector(true);
                    }}
                  >
                    <Gamepad2 className="mr-1.5 w-4 h-4 text-indigo-600" /> เลือกเกมใหม่ 🎮
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    className="py-4 text-xs font-black bg-amber-50/80 hover:bg-amber-100 text-amber-900 border-amber-200 rounded-2xl cursor-pointer shadow-2xs"
                    onClick={async () => {
                      sound.playSuccess();
                      const nextGame = await randomNextGame();
                      toast.success(`สุ่มได้เกมใหม่แล้ว: "${GAME_DEFINITIONS.find((g) => g.id === nextGame)?.name || nextGame}" 🎲`);
                    }}
                  >
                    <Shuffle className="mr-1.5 w-4 h-4 text-amber-600" /> สุ่มเกมถัดไป 🎲
                  </Button>
                </div>
              </>
            ) : (
              <div className="p-4 bg-indigo-50 border border-indigo-100 rounded-2xl text-center">
                <p className="text-xs font-bold text-indigo-900">
                  รอหัวหน้าห้องเลือกเกมใหม่หรือเริ่มเล่นอีกครั้ง...
                </p>
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2.5">
          <Button
            variant="secondary"
            className="flex-1 font-bold py-3.5 text-xs rounded-2xl cursor-pointer"
            onClick={() => {
              sound.playClick();
              if (isHost) {
                returnToLobby();
              } else {
                navigate(`/room/${room.roomId}/lobby`);
              }
            }}
          >
            <LayoutDashboard className="mr-1.5 w-3.5 h-3.5" /> กลับล็อบบี้ห้อง
          </Button>
          <Button
            variant="outline"
            className="flex-1 font-bold py-3.5 text-xs rounded-2xl cursor-pointer"
            onClick={() => navigate('/')}
          >
            <Home className="mr-1.5 w-3.5 h-3.5" /> หน้าแรก
          </Button>
        </div>
      </div>

      {/* Game Selector Modal */}
      <GameSelectorModal
        isOpen={showGameSelector}
        onClose={() => setShowGameSelector(false)}
        currentGameId={room.gameType}
        onSelectGame={(newGameId) => {
          selectGame(newGameId);
          toast.success(`เลือกเกม "${GAME_DEFINITIONS.find((g) => g.id === newGameId)?.name || newGameId}" สำเร็จ! 🎮`);
        }}
      />

      {/* Story Card Modal */}
      <ShareResultCardModal
        isOpen={showStoryCard}
        onClose={() => setShowStoryCard(false)}
        gameName={gameDef?.name || 'DuoPlay'}
        winnerName={winnerPlayer.name}
        winnerAvatar={'👑'}
        score={winnerPlayer.score}
      />
    </div>
  );
}
