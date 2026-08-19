import type { Player } from '../types';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useRoomStore } from '../store/roomStore';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import { LogOut, Copy, Share2, Play, Users, CheckCircle2, Clock, Gamepad2, AlertCircle, QrCode, Shuffle, Trophy, History } from 'lucide-react';
import { QRCodeModal } from '../components/ui/QRCodeModal';
import { GameSelectorModal } from '../components/room/GameSelectorModal';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export function Lobby() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isRestoring = useRoomStore((state) => state.isRestoring);
  const loading = useRoomStore((state) => state.loading);
  const isHost = useRoomStore((state) => state.isHost);
  const setReady = useRoomStore((state) => state.setReady);
  const startGame = useRoomStore((state) => state.startGame);
  const selectGame = useRoomStore((state) => state.selectGame);
  const randomNextGame = useRoomStore((state) => state.randomNextGame);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);
  const [showQR, setShowQR] = useState(false);
  const [showGameSelector, setShowGameSelector] = useState(false);

  useEffect(() => {
    if (isRestoring || loading) return;

    if (!room || !playerId) {
      if (roomId) {
        navigate(`/join?code=${roomId}`);
      } else {
        navigate('/');
      }
    } else if (room.status === 'playing' || room.gamePhase === 'starting') {
      navigate(`/room/${room.roomCode}/game/${room.gameType}`);
    }
  }, [room?.status, room?.gamePhase, navigate, room?.roomCode, playerId, roomId, isRestoring, loading]);

  if (isRestoring || loading || !room || !playerId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-4 text-center">
        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mb-3 animate-pulse">
          <Gamepad2 className="w-6 h-6" />
        </div>
        <p className="text-xs font-bold text-slate-500">กำลังเชื่อมต่อห้อง...</p>
      </div>
    );
  }

  const currentPlayer = room.players[playerId];
  const allReady = (Object.values(room.players) as Player[])
    .filter((p) => !p.isHost)
    .every((p) => p.ready);
  const gameDef = GAME_DEFINITIONS.find((g) => g.id === room.gameType);

  const handleCopy = () => {
    navigator.clipboard.writeText(room.roomCode);
    toast.success('คัดลอกรหัสห้องแล้ว');
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/join?code=${room.roomCode}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'มาร่วมเล่นเกมกันใน DuoPlay!',
          text: `รหัสห้อง: ${room.roomCode}`,
          url: url,
        });
      } catch (err) {
        console.log('Error sharing', err);
      }
    } else {
      navigator.clipboard.writeText(url);
      toast.success('คัดลอกลิงก์แล้ว');
    }
  };

  const handleLeave = async () => {
    if (window.confirm('คุณแน่ใจหรือไม่ว่าต้องการออกจากห้อง?')) {
      await leaveRoom();
      navigate('/');
    }
  };

  return (
    <div className="flex flex-col items-center p-4 pt-6 pb-20 min-h-[90vh]">
      {/* Header with Leave button */}
      <div className="w-full max-w-lg flex justify-between items-center mb-6">
        <Button variant="ghost" size="sm" onClick={handleLeave} className="text-slate-500 hover:text-red-600">
          <LogOut className="w-4 h-4 mr-2" /> ออกจากห้อง
        </Button>
        <div className="text-sm font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full flex items-center">
          <Users className="w-4 h-4 mr-1.5" /> {Object.keys(room.players).length} / {gameDef?.maxPlayers || 8}
        </div>
      </div>

      {/* Room Code Card */}
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-sm border border-slate-100 p-6 mb-6 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-indigo-500"></div>
        <h2 className="text-slate-500 font-medium mb-3">รหัสห้อง</h2>
        <div className="text-5xl sm:text-6xl font-black tracking-widest text-indigo-600 bg-indigo-50/50 py-4 rounded-2xl mb-4 border border-indigo-100 border-dashed">
          {room.roomCode}
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          <Button variant="outline" size="sm" onClick={() => setShowQR(true)} className="rounded-full bg-indigo-50 border-indigo-200 text-indigo-700 font-bold">
            <QrCode className="w-4 h-4 mr-1.5" /> สแกน QR 📱
          </Button>
          <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-full">
            <Copy className="w-4 h-4 mr-2" /> คัดลอกรหัส
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare} className="rounded-full">
            <Share2 className="w-4 h-4 mr-2" /> แชร์ลิงก์
          </Button>
        </div>
      </div>

      <QRCodeModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        roomCode={room.roomCode}
        gameName={gameDef?.name || 'DuoPlay'}
      />

      {/* Selected Game Card */}
      <div className="w-full max-w-lg bg-indigo-900 text-white rounded-3xl p-5 mb-4 flex items-center justify-between shadow-md relative overflow-hidden group">
        <div className="absolute -right-4 -bottom-4 opacity-10">
          <Gamepad2 className="w-32 h-32" />
        </div>
        <div className="flex items-center gap-4 z-10">
          <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shrink-0">
            <Gamepad2 className="w-7 h-7 text-white" />
          </div>
          <div>
            <div className="text-indigo-200 text-xs font-bold uppercase tracking-wider mb-1">เกมที่กำลังจะเล่น</div>
            <h3 className="font-bold text-xl">{gameDef?.name || room.gameType}</h3>
          </div>
        </div>

        {isHost && (
          <div className="flex flex-col gap-1.5 z-10 shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowGameSelector(true)}
              className="bg-white/15 hover:bg-white/25 text-white border-white/20 text-xs font-bold px-3 py-2 rounded-xl backdrop-blur-xs"
            >
              เปลี่ยนเกม 🔄
            </Button>
          </div>
        )}
      </div>

      {/* Party Scoreboard (if room has played matches) */}
      {room.partyScores && Object.keys(room.partyScores).length > 0 && (
        <div className="w-full max-w-lg bg-amber-500/10 border border-amber-500/30 rounded-3xl p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-600" /> คะแนนสะสม Party Total
            </h4>
            <span className="text-[11px] text-amber-700 font-medium">
              เล่นไปแล้ว {room.gameHistory?.length || 0} แมตช์
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(room.partyScores).map(([pId, score]) => (
              <div
                key={pId}
                className="bg-white px-3 py-1.5 rounded-xl border border-amber-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 shadow-2xs"
              >
                <span>{room.players[pId]?.name || 'ผู้เล่น'}</span>
                <span className="text-amber-600 font-black">{score} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Game Selector Modal */}
      <GameSelectorModal
        isOpen={showGameSelector}
        onClose={() => setShowGameSelector(false)}
        currentGameId={room.gameType}
        onSelectGame={(newGameId) => {
          selectGame(newGameId);
          toast.success(`เปลี่ยนเกมเป็น "${GAME_DEFINITIONS.find((g) => g.id === newGameId)?.name || newGameId}" แล้ว! 🎮`);
        }}
      />

      {/* Players List */}
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-sm border border-slate-100 p-6">
        <h3 className="font-bold text-lg mb-4 flex items-center text-slate-800">
          <Users className="w-5 h-5 mr-2 text-indigo-500" />
          รายชื่อผู้เล่น
        </h3>

        <div className="space-y-3 mb-8">
          {(Object.values(room.players) as Player[]).map((player) => (
            <div
              key={player.playerId}
              className={`flex items-center p-3 rounded-2xl transition-colors ${
                player.playerId === playerId ? 'bg-indigo-50 border border-indigo-100' : 'bg-slate-50 border border-transparent'
              }`}
            >
              <Avatar name={player.name} size="sm" className="mr-3 shadow-sm" />
              <span className={`flex-1 font-bold ${player.playerId === playerId ? 'text-indigo-900' : 'text-slate-700'}`}>
                {player.name} {player.playerId === playerId && <span className="text-xs font-normal text-indigo-500 ml-1">(คุณ)</span>}
              </span>

              {player.isHost ? (
                <span className="text-xs font-bold bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full flex items-center">
                  👑 หัวหน้าห้อง
                </span>
              ) : (
                <span
                  className={`text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 ${
                    player.ready ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {player.ready ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {player.ready ? 'พร้อมแล้ว' : 'กำลังรอ'}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Action Button */}
        {isHost ? (
          <div className="space-y-3">
            {!allReady && Object.keys(room.players).length > 1 && (
              <div className="flex items-center text-amber-600 text-sm bg-amber-50 p-2.5 rounded-xl">
                <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
                <span>รอให้ทุกคนกดพร้อมก่อนเริ่มเกม หรือกดเริ่มเลยก็ได้</span>
              </div>
            )}
            
            <Button
              className="w-full text-lg py-6 shadow-md font-black"
              size="lg"
              onClick={() => startGame()}
              disabled={Object.keys(room.players).length < 1}
            >
              <Play className="w-5 h-5 mr-2 fill-current" />
              เริ่มเกมเดี่ยว ({gameDef?.name || room.gameType})
            </Button>

            {/* Game Night Launcher Options */}
            <div className="pt-2 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2 text-center">
                หรือเล่นแบบซีรีส์ต่อเนื่อง
              </span>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    sound.playSuccess();
                    useRoomStore.getState().startGameNight(3);
                  }}
                  className="py-3 text-xs font-black rounded-2xl bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                >
                  🎉 Game Night 3 เกม
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    sound.playSuccess();
                    useRoomStore.getState().startGameNight(5);
                  }}
                  className="py-3 text-xs font-black rounded-2xl bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100"
                >
                  🔥 Game Night 5 เกม
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <Button
            className={`w-full text-lg py-6 shadow-md transition-all ${
              currentPlayer?.ready ? 'bg-slate-800 hover:bg-slate-900' : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
            size="lg"
            onClick={() => setReady(!currentPlayer?.ready)}
          >
            {currentPlayer?.ready ? (
              <>
                <Clock className="w-5 h-5 mr-2" /> ยกเลิกความพร้อม
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 mr-2" /> พร้อมเล่นแล้ว!
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
