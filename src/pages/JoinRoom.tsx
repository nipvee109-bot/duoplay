import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useRoomStore } from '../store/roomStore';
import { achievementService } from '../services/achievementService';
import { profileService } from '../services/profileService';
import { debugTracer } from '../services/debugTracer';
import { getSharedFirebase } from '../services/firebaseClient';
import toast from 'react-hot-toast';
import { ArrowLeft, Users, LogIn } from 'lucide-react';

export function JoinRoom() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const urlCode = searchParams.get('code') || searchParams.get('room') || '';

  const [code, setCode] = useState(urlCode.toUpperCase());
  const [name, setName] = useState(() => profileService.getProfile().name || localStorage.getItem('duoplay_player_name') || '');

  const joinRoom = useRoomStore((state) => state.joinRoom);
  const loading = useRoomStore((state) => state.loading);
  const currentRoom = useRoomStore((state) => state.room);
  const navigate = useNavigate();

  useEffect(() => {
    const activeRoom = useRoomStore.getState().room;
    if (activeRoom) {
      console.log(`[JOIN_PAGE][MOUNT] Active room ${activeRoom.roomId} found, leaving room for clean join slate`);
      useRoomStore.getState().leaveRoom();
    }

    console.log(`[JOIN_PAGE][MOUNT]
pathname=${location.pathname}
search=${location.search}
roomCodeFromUrl=${urlCode || 'none'}
currentRoomId=none`);
  }, []);

  useEffect(() => {
    if (urlCode) {
      setCode(urlCode.toUpperCase());
    }
  }, [urlCode]);

  useEffect(() => {
    console.log(`[JOIN_PAGE][STATE]
inputRoomCode=${code || 'none'}
currentRoomId=${currentRoom?.roomId || 'none'}
isJoining=${loading}`);
  }, [code, currentRoom?.roomId, loading]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim().toUpperCase();
    const cleanName = name.trim();

    if (!cleanCode || !cleanName) return;

    console.log(`[JOIN_PAGE_TARGET]
enteredCode=${cleanCode}
currentRoomId=${currentRoom?.roomId || 'none'}
targetRoomCode=${cleanCode}`);

    // Section 6: Direct test on same Firebase instance
    try {
      const fb = getSharedFirebase();
      if (fb) {
        const codeSnap = await fb.get(fb.ref(fb.db, `roomCodes/${cleanCode}`));
        const indexExists = codeSnap.exists();
        const resolvedRoomId = indexExists ? codeSnap.val() : 'none';
        let roomExists = false;
        let roomStatus = 'none';
        let rCode = 'none';
        let hostId = 'none';
        if (indexExists && resolvedRoomId) {
          const rSnap = await fb.get(fb.ref(fb.db, `rooms/${resolvedRoomId}`));
          roomExists = rSnap.exists();
          if (roomExists) {
            const val = rSnap.val();
            roomStatus = val?.status || 'unknown';
            rCode = val?.roomCode || 'unknown';
            hostId = val?.hostId || 'unknown';
          }
        }
        console.log(`[TARGET_DIRECT_TEST]
roomCode=${cleanCode}
indexExists=${indexExists}
resolvedRoomId=${resolvedRoomId}
roomExists=${roomExists}
roomStatus=${roomStatus}
roomCode=${rCode}
hostId=${hostId}
errorCode=none
errorMessage=none`);
      }
    } catch (directErr: any) {
      console.log(`[TARGET_DIRECT_TEST]
roomCode=${cleanCode}
indexExists=error
resolvedRoomId=none
roomExists=false
roomStatus=none
roomCode=none
hostId=none
errorCode=${directErr?.code || 'ERROR'}
errorMessage=${directErr?.message}`);
    }

    console.log(`[JOIN_PAGE][CLICK]
inputRoomCode=${cleanCode}`);

    console.log(`[JOIN_PAGE][CALL_JOIN]
inputRoomCode=${cleanCode}`);

    console.log(`[JOIN_PAGE][INPUT]
roomCode=${cleanCode}`);

    debugTracer.update({
      targetRoomCode: cleanCode,
      targetRoomId: cleanCode,
      joinResult: 'loading',
      roomRead: false,
      playerWrite: false,
    });

    try {
      localStorage.setItem('duoplay_player_name', cleanName);
      profileService.saveProfile({ name: cleanName });
      achievementService.incrementCounter('roomsJoined', 1);
      const result = await joinRoom(cleanCode, cleanName);
      if (result?.room) {
        console.log(`[JOIN_PAGE][TARGET_RESOLVED]
roomCode=${result.room.roomCode}
roomId=${result.room.roomId}`);
        console.log(`[JOIN_PAGE][RESULT]
success=true
roomId=${result.room.roomId}
roomCode=${result.room.roomCode}
error=none`);
        console.log(`[JOIN_PAGE][JOIN_RESULT]
success=true
roomId=${result.room.roomId}`);
        const navCode = result.room.roomCode || cleanCode;
        toast.success(`เข้าร่วมห้อง ${navCode} สำเร็จ!`);
        navigate(`/room/${navCode}/lobby`);
      }
    } catch (err: any) {
      console.log(`[JOIN_PAGE][RESULT]
success=false
roomId=none
roomCode=${cleanCode}
error=${err.message}`);
      console.log(`[JOIN_PAGE][JOIN_RESULT]
success=false
roomId=none
error=${err.message}`);
      toast.error(err.message || 'ไม่สามารถเข้าร่วมห้องได้ กรุณาตรวจสอบรหัสห้อง');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[75vh] p-4">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 sm:p-8 w-full max-w-md">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> กลับหน้าแรก
        </button>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">เข้าร่วมห้อง</h1>
          <p className="text-slate-500 text-sm">กรอกรหัสห้อง 6 ตัวอักษรและชื่อของคุณ</p>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <Input
            label="รหัสห้อง (Room Code)"
            placeholder="เช่น A7K29P"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={6}
            autoFocus={!urlCode}
            required
            className="text-center font-mono tracking-widest text-xl uppercase font-bold"
          />
          <Input
            label="ชื่อของคุณ"
            placeholder="ชื่อที่จะแสดงในห้องเกม"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            autoFocus={!!urlCode}
            required
            className="text-base"
          />

          <Button
            type="submit"
            className="w-full mt-6 py-6 text-lg"
            size="lg"
            isLoading={loading}
            disabled={code.trim().length < 6 || !name.trim() || loading}
          >
            <LogIn className="w-5 h-5 mr-2" />
            เข้าร่วมห้อง
          </Button>
        </form>
      </div>
    </div>
  );
}
