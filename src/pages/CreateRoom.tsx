import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useRoomStore } from '../store/roomStore';
import type { GameType } from '../types';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import { Gamepad2, ArrowLeft, ArrowRight, CheckCircle2, Copy, Share2, Play, QrCode, Globe } from 'lucide-react';
import { QRCodeModal } from '../components/ui/QRCodeModal';
import { profileService } from '../services/profileService';
import { achievementService } from '../services/achievementService';
import { publicRoomService } from '../services/publicRoomService';
import toast from 'react-hot-toast';

export function CreateRoom() {
  const [searchParams] = useSearchParams();
  const preselectedGame = searchParams.get('game') as GameType;

  const [name, setName] = useState(() => profileService.getProfile().name || '');
  const [step, setStep] = useState(1);
  const [isPublic, setIsPublic] = useState(true);
  const [showQR, setShowQR] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameType | null>(
    GAME_DEFINITIONS.some((g) => g.id === preselectedGame) ? preselectedGame : null
  );

  const createRoom = useRoomStore((state) => state.createRoom);
  const loading = useRoomStore((state) => state.loading);
  const room = useRoomStore((state) => state.room);
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (!name.trim() || !selectedGame) return;
    try {
      profileService.saveProfile({ name: name.trim() });
      achievementService.incrementCounter('roomsHosted', 1);
      const result = await createRoom(name.trim(), selectedGame);
      if (result?.room) {
        if (isPublic) {
          const gameDef = GAME_DEFINITIONS.find((g) => g.id === selectedGame);
          await publicRoomService.publishRoom({
            roomId: result.room.roomId,
            roomCode: result.room.roomCode,
            gameId: selectedGame,
            gameName: gameDef?.name || selectedGame,
            hostName: name.trim(),
            playerCount: 1,
            maxPlayers: gameDef?.maxPlayers || 8,
            status: 'waiting',
          });
        }
        setStep(3);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถสร้างห้องได้ กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleCopy = () => {
    if (room?.roomCode) {
      navigator.clipboard.writeText(room.roomCode);
      toast.success('คัดลอกรหัสห้องแล้ว');
    }
  };

  const handleShare = async () => {
    if (!room?.roomCode) return;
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
      toast.success('คัดลอกลิงก์ห้องแล้ว');
    }
  };

  const goToLobby = () => {
    if (room) {
      navigate(`/room/${room.roomCode}/lobby`);
    } else {
      navigate('/');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 min-h-[85vh]">
      <div className="bg-white rounded-3xl shadow-xl p-6 sm:p-8 w-full max-w-xl border border-slate-100">
        {step < 3 && (
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-2xl font-bold text-slate-900">สร้างห้องใหม่</h1>
            <div className="flex gap-2">
              <div className={`w-3 h-3 rounded-full ${step >= 1 ? 'bg-indigo-600' : 'bg-slate-200'}`} />
              <div className={`w-3 h-3 rounded-full ${step >= 2 ? 'bg-indigo-600' : 'bg-slate-200'}`} />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">ชื่อของคุณ (หัวหน้าห้อง)</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="เช่น แพนด้า, พีรพล, น้ำหวาน..."
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep(2)}
                className="text-lg py-3"
              />
            </div>
            <Button
              className="w-full text-lg py-6"
              onClick={() => setStep(2)}
              disabled={!name.trim()}
            >
              ต่อไป <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">เลือกเกมที่จะเล่น</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto pr-1">
                {GAME_DEFINITIONS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGame(g.id)}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                      selectedGame === g.id
                        ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        selectedGame === g.id ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Gamepad2 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className={`font-bold ${selectedGame === g.id ? 'text-indigo-900' : 'text-slate-700'}`}>
                        {g.name}
                      </div>
                      <div className="text-xs text-slate-500 line-clamp-1 mt-0.5">{g.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Public Room Toggle */}
            <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">เปิดเป็นห้องสาธารณะ (Public Room)</div>
                  <div className="text-[11px] text-slate-500">ให้ผู้เล่นอื่นค้นพบและเข้าร่วมจากหน้าห้องสาธารณะได้</div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex gap-3 mt-6 pt-4 border-t border-slate-100">
              <Button variant="outline" onClick={() => setStep(1)} className="w-1/3">
                <ArrowLeft className="mr-2 w-4 h-4" /> กลับ
              </Button>
              <Button onClick={handleCreate} isLoading={loading} disabled={!selectedGame || loading} className="flex-1">
                สร้างห้อง <CheckCircle2 className="ml-2 w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8 flex flex-col items-center text-center py-4">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-2">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2">สร้างห้องสำเร็จ!</h2>
              <p className="text-slate-500">บอกรหัสนี้ให้เพื่อนของคุณเพื่อเข้าร่วม</p>
            </div>

            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl p-6 w-full max-w-sm">
              <div className="text-5xl font-black text-indigo-600 tracking-[0.2em] mb-4">
                {room?.roomCode || 'A7K29P'}
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                <Button variant="outline" size="sm" onClick={() => setShowQR(true)} className="rounded-full bg-indigo-50 border-indigo-200 text-indigo-700 font-bold">
                  <QrCode className="w-4 h-4 mr-1.5" /> สแกน QR 📱
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopy} className="rounded-full bg-white">
                  <Copy className="w-4 h-4 mr-1" /> คัดลอกรหัส
                </Button>
                <Button variant="outline" size="sm" onClick={handleShare} className="rounded-full bg-white">
                  <Share2 className="w-4 h-4 mr-1" /> แชร์ลิงก์
                </Button>
              </div>
            </div>

            <QRCodeModal
              isOpen={showQR}
              onClose={() => setShowQR(false)}
              roomCode={room?.roomCode || ''}
              gameName={GAME_DEFINITIONS.find((g) => g.id === selectedGame)?.name || 'DuoPlay'}
            />

            <Button onClick={goToLobby} size="lg" className="w-full text-lg font-bold shadow-md mt-4 py-6">
              เข้าสู่ห้องล็อบบี้ <Play className="ml-2 w-5 h-5 fill-current" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
