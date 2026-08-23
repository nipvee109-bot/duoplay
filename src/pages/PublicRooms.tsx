import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { publicRoomService, PublicRoomInfo } from '../services/publicRoomService';
import { useRoomStore } from '../store/roomStore';
import { profileService } from '../services/profileService';
import { Button } from '../components/ui/Button';
import { sound } from '../utils/sound';
import {
  Globe,
  Users,
  RefreshCw,
  Play,
  Eye,
  Lock,
  Search,
  Sparkles,
  PlusCircle,
  Clock,
  ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';

export function PublicRooms() {
  const [rooms, setRooms] = useState<PublicRoomInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'waiting' | 'playing'>('all');
  const [search, setSearch] = useState('');

  const navigate = useNavigate();
  const joinRoom = useRoomStore((state) => state.joinRoom);

  const fetchRooms = async () => {
    setLoading(true);
    const data = await publicRoomService.getPublicRooms();
    setRooms(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchRooms();

    const unsub = publicRoomService.subscribePublicRooms((data) => {
      setRooms(data);
      setLoading(false);
    });

    const handleLocalUpdate = () => {
      fetchRooms();
    };

    window.addEventListener('duoplay_public_rooms_updated', handleLocalUpdate);

    return () => {
      unsub();
      window.removeEventListener('duoplay_public_rooms_updated', handleLocalUpdate);
    };
  }, []);

  const filteredRooms = rooms.filter((r) => {
    if (filter === 'waiting' && r.status !== 'waiting') return false;
    if (filter === 'playing' && r.status !== 'playing') return false;
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      return r.gameName.toLowerCase().includes(q) || r.hostName.toLowerCase().includes(q) || r.roomCode.toLowerCase().includes(q);
    }
    return true;
  });

  const handleJoin = async (room: PublicRoomInfo) => {
    sound.playClick();
    const profile = profileService.getProfile();
    const currentRoom = useRoomStore.getState().room;

    console.log(`[PUBLIC_TARGET]
clickedRoomId=${room.roomId}
clickedRoomCode=${room.roomCode}
currentRoomId=${currentRoom?.roomId || 'none'}`);
    console.log(`[PUBLIC_ROOM][CLICK] roomId=${room.roomId} roomCode=${room.roomCode} hostName=${room.hostName}`);

    try {
      await joinRoom(room.roomId || room.roomCode, profile.name || 'ผู้เล่น');
      navigate(`/room/${room.roomCode}/lobby`);
    } catch (err: any) {
      console.error('[PUBLIC_ROOM][JOIN_FAILED]', {
        roomId: room.roomId,
        roomCode: room.roomCode,
        error: err.message,
      });
      toast.error(err.message || 'ไม่สามารถเข้าร่วมห้องนี้ได้');
      // DO NOT UNPUBLISH ROOM on client join errors. Room lifecycle is managed only by creator / server.
    }
  };

  return (
    <div className="flex flex-col items-center min-h-screen pt-4 pb-24 px-4 max-w-4xl mx-auto w-full">
      {/* Header */}
      <div className="w-full text-center mb-6">
        <span className="text-[11px] font-black text-indigo-600 bg-indigo-50 px-3.5 py-1 rounded-full uppercase inline-flex items-center gap-1.5 mb-2 shadow-2xs">
          <Globe className="w-3.5 h-3.5" /> LIVE COMMUNITY LOBBY
        </span>

        <h1 className="text-3xl font-black text-slate-900 mb-1">
          ห้องเล่นสาธารณะ (Public Rooms) 🏠
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
          เข้าร่วมห้องที่เปิดรอผู้เล่นอื่น หรือสร้างห้องสาธารณะของคุณเองได้ทันที
        </p>

        {/* Action Controls */}
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 max-w-2xl mx-auto">
          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อเกม, หัวหน้าห้อง, รหัส..."
              className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              onClick={() => navigate('/create')}
              size="sm"
              className="flex-1 sm:flex-initial rounded-xl py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <PlusCircle className="w-3.5 h-3.5 mr-1" /> สร้างห้องใหม่
            </Button>
            <Button
              onClick={fetchRooms}
              variant="outline"
              size="sm"
              className="rounded-xl py-2.5 text-xs font-bold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="w-full flex items-center justify-center gap-2 mb-6">
        {[
          { id: 'all', label: `ทั้งหมด (${rooms.length})` },
          { id: 'waiting', label: '🟡 กำลังรอผู้เล่น' },
          { id: 'playing', label: '🎮 กำลังเล่นเกม' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              sound.playClick();
              setFilter(tab.id as any);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filter === tab.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 max-w-md mx-auto w-full">
          <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <Globe className="w-7 h-7" />
          </div>
          <h3 className="text-base font-black text-slate-900 mb-1">ยังไม่มีห้องสาธารณะที่เปิดอยู่</h3>
          <p className="text-xs text-slate-400 mb-6">สร้างห้องของคุณแล้วชวนเพื่อนๆ หรือผู้เล่นคนอื่นเข้ามาสนุกด้วยกัน!</p>
          <Button onClick={() => navigate('/create')} size="sm">สร้างห้องแรกเลย ➔</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full">
          {filteredRooms.map((room) => {
            const isFull = room.playerCount >= room.maxPlayers;
            const isWaiting = room.status === 'waiting';

            return (
              <div
                key={room.roomId}
                className="bg-white rounded-3xl p-5 border border-slate-100 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-lg uppercase">
                      {room.roomCode}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        isWaiting ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isWaiting ? 'bg-amber-500' : 'bg-emerald-500 animate-ping'}`} />
                      {isWaiting ? 'รอผู้เล่น' : 'กำลังเล่น'}
                    </span>
                  </div>

                  <h3 className="text-base font-black text-slate-900 mb-1 truncate">{room.gameName}</h3>
                  <p className="text-xs text-slate-400 mb-3">หัวหน้าห้อง: <strong className="text-slate-700 font-bold">{room.hostName}</strong></p>
                </div>

                <div className="pt-3 border-t border-slate-50 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-indigo-500" /> {room.playerCount}/{room.maxPlayers} คน
                  </span>

                  <Button
                    onClick={() => handleJoin(room)}
                    size="sm"
                    disabled={isFull}
                    className="rounded-xl py-2 px-3 text-xs font-black shadow-xs bg-indigo-600 hover:bg-indigo-700"
                  >
                    {isFull ? 'ห้องเต็ม' : 'เข้าร่วม ➔'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
