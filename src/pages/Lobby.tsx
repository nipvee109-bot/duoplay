import type { Player } from '../types';
import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomStore } from '../store/roomStore';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import {
  gameDiscoveryService,
  GameDiscoveryMetadata
} from '../services/gameDiscoveryService';
import {
  LogOut,
  Copy,
  Share2,
  Play,
  Users,
  CheckCircle2,
  Clock,
  Gamepad2,
  AlertCircle,
  QrCode,
  Shuffle,
  Trophy,
  History,
  Info,
  Smartphone,
  Monitor,
  Tablet,
  Sparkles,
  Flame,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Smile,
  UserPlus
} from 'lucide-react';
import { QRCodeModal } from '../components/ui/QRCodeModal';
import { GameSelectorModal } from '../components/room/GameSelectorModal';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

interface FloatingLobbyEmoji {
  id: string;
  emoji: string;
  x: number;
}

const LOBBY_REACTIONS = ['😂', '🔥', '😱', '❤️', '👀', '🎉'];

export function Lobby() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isRestoring = useRoomStore((state) => state.isRestoring);
  const loading = useRoomStore((state) => state.loading);
  const isHost = useRoomStore((state) => state.isHost);
  const connectionStatus = useRoomStore((state) => state.connectionStatus);
  const setReady = useRoomStore((state) => state.setReady);
  const startGame = useRoomStore((state) => state.startGame);
  const selectGame = useRoomStore((state) => state.selectGame);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);

  const [showQR, setShowQR] = useState(false);
  const [showGameSelector, setShowGameSelector] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showRules, setShowRules] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [activeEmojis, setActiveEmojis] = useState<FloatingLobbyEmoji[]>([]);
  const lastReactionTimeRef = useRef<number>(0);

  const prevPlayerIdsRef = useRef<string[]>([]);
  const prevHostIdRef = useRef<string | null>(null);
  const prevReadyMapRef = useRef<Record<string, boolean>>({});

  // Room Header Log
  useEffect(() => {
    if (!room) return;
    const pIds = Object.keys(room.players || {});
    console.log(`[ROOM_HEADER]\nroomId=${room.roomId}\nroomCode=${room.roomCode}\ngameId=${room.gameType}\ngameName=${GAME_DEFINITIONS.find((g) => g.id === room.gameType)?.name || room.gameType}\nhostId=${room.hostId}\nstatus=${room.status}`);
  }, [room?.players, room?.roomId, room?.hostId, room?.gameType, room?.roomCode, room?.status]);

  // Live Room Event Feedback (Join, Leave, Ready, Host Change)
  useEffect(() => {
    if (!room?.players) return;
    const currentIds = Object.keys(room.players);
    const prevIds = prevPlayerIdsRef.current;
    const prevHost = prevHostIdRef.current;
    const prevReadyMap = prevReadyMapRef.current;

    if (prevIds.length > 0) {
      // 1. Join
      const joined = currentIds.filter((id) => !prevIds.includes(id));
      joined.forEach((id) => {
        const name = room.players[id]?.name || 'ผู้เล่นใหม่';
        toast.success(`${name} เข้าร่วมห้องแล้ว 🎉`, { id: `join-${id}`, duration: 2500 });
        sound.playReaction();
      });

      // 2. Leave
      const left = prevIds.filter((id) => !currentIds.includes(id));
      left.forEach((id) => {
        toast(`${id === prevHost ? '👑 หัวหน้าห้อง' : 'ผู้เล่น'} ออกจากห้องแล้ว 🚪`, { id: `leave-${id}`, duration: 2500 });
      });

      // 3. Ready Toggle
      currentIds.forEach((id) => {
        const p = room.players[id];
        if (p && !p.isHost && prevReadyMap[id] !== undefined && prevReadyMap[id] !== p.ready) {
          if (p.ready) {
            toast.success(`${p.name} พร้อมแล้ว ✅`, { id: `ready-${id}`, duration: 2000 });
            sound.playClick();
          }
        }
      });

      // 4. Host Migration
      if (prevHost && room.hostId && prevHost !== room.hostId) {
        const newHostName = room.players[room.hostId]?.name || 'ผู้เล่น';
        toast(`👑 ${newHostName} เป็นหัวหน้าห้องคนใหม่แล้ว`, { id: 'host-change', duration: 3000 });
        sound.playSuccess();
      }
    }

    prevPlayerIdsRef.current = currentIds;
    prevHostIdRef.current = room.hostId;
    const nextReadyMap: Record<string, boolean> = {};
    currentIds.forEach((id) => {
      if (room.players[id]) nextReadyMap[id] = !!room.players[id].ready;
    });
    prevReadyMapRef.current = nextReadyMap;
  }, [room?.players, room?.hostId]);

  // Reconnection / navigation guards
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

  // Keyboard navigation for desktop: Space/Enter = Ready, Esc = Close QR/Selector
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowQR(false);
        setShowGameSelector(false);
      } else if ((e.key === ' ' || e.key === 'Enter') && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'INPUT') {
        if (!isHost && room && playerId && room.players[playerId]) {
          e.preventDefault();
          const current = room.players[playerId];
          setReady(!current.ready);
          sound.playClick();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isHost, room, playerId, setReady]);

  if (isRestoring || loading || !room || !playerId) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] p-4 text-center">
        <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-3xl flex items-center justify-center mb-3 animate-pulse">
          <Gamepad2 className="w-7 h-7" />
        </div>
        <h3 className="text-base font-black text-slate-800">กำลังเชื่อมต่อห้อง DuoPlay...</h3>
        <p className="text-xs text-slate-500 mt-1">กรุณารอสักครู่ ระบบกำลังตรวจสอบข้อมูลห้องและผู้เล่น</p>
      </div>
    );
  }

  const playersMap = room.players || {};
  const currentPlayer = playersMap[playerId];
  const allPlayers = Object.values(playersMap) as Player[];
  const nonHostPlayers = allPlayers.filter((p) => !p.isHost);
  const allNonHostReady = nonHostPlayers.length > 0 ? nonHostPlayers.every((p) => p.ready) : true;
  const readyCount = nonHostPlayers.filter((p) => p.ready).length;

  const gameDef = GAME_DEFINITIONS.find((g) => g.id === room.gameType);
  const discoveryMeta = gameDiscoveryService.getMetadata(room.gameType);
  const minPlayers = gameDef?.minPlayers || discoveryMeta?.minPlayers || 2;
  const maxPlayers = gameDef?.maxPlayers || discoveryMeta?.maxPlayers || 8;
  const canStart = allPlayers.length >= minPlayers && !isStarting;

  // Calculate Empty Slots
  const emptySlotsCount = Math.max(0, maxPlayers - allPlayers.length);

  const handleCopyCode = () => {
    sound.playClick();
    navigator.clipboard.writeText(room.roomCode);
    setCopied(true);
    toast.success('คัดลอกรหัสห้องแล้ว! 📋');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    sound.playClick();
    const url = `${window.location.origin}/join?code=${room.roomCode}`;
    const shareSupported = typeof navigator !== 'undefined' && !!navigator.share;

    console.log(`[ROOM_INVITE]\nroomCode=${room.roomCode}\nshareSupported=${shareSupported}\nshareUrl=${url}\nfallback=copyLink\nstatus=READY`);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `🎮 มาร่วมเล่น "${gameDef?.name || 'DuoPlay'}" กัน!`,
          text: `เข้าห้องด้วยรหัส: ${room.roomCode}`,
          url
        });
      } catch (err) {
        // Cancelled share
      }
    } else {
      navigator.clipboard.writeText(url);
      toast.success('คัดลอกลิงก์ชวนเพื่อนแล้ว! 🔗');
    }
  };

  const handleToggleReady = async () => {
    if (!currentPlayer) return;
    sound.playClick();
    const nextReady = !currentPlayer.ready;
    console.log(`[ROOM_READY]\nplayerId=${playerId}\nready=${nextReady}\naccepted=true\nreason=player_toggle`);
    await setReady(nextReady);
  };

  const handleSendReaction = (emoji: string) => {
    const now = Date.now();
    if (now - lastReactionTimeRef.current < 400) {
      console.log(`[LOBBY_REACTION]\nplayerId=${playerId}\nreaction=${emoji}\naccepted=false\nthrottled=true\nexpired=false`);
      return;
    }
    lastReactionTimeRef.current = now;

    sound.playReaction();
    const randomX = Math.random() * 65 + 15;
    const newId = `${now}-${Math.random()}`;

    setActiveEmojis((prev) => [...prev.slice(-8), { id: newId, emoji, x: randomX }]);
    console.log(`[LOBBY_REACTION]\nplayerId=${playerId}\nreaction=${emoji}\naccepted=true\nthrottled=false\nexpired=false`);

    setTimeout(() => {
      setActiveEmojis((prev) => prev.filter((item) => item.id !== newId));
    }, 2000);
  };

  const handleStartGame = async () => {
    if (!isHost || !canStart || isStarting) return;
    setIsStarting(true);
    sound.playSuccess();

    console.log(`[ROOM_START]\nhostId=${playerId}\nplayerCount=${allPlayers.length}\nminPlayers=${minPlayers}\nreadyCount=${readyCount}\ncanStart=true\nreason=host_initiated`);

    try {
      await startGame();
    } catch (err: any) {
      setIsStarting(false);
      toast.error(err.message || 'ไม่สามารถเริ่มเกมได้');
    }
  };

  const handleLeave = async () => {
    sound.playClick();
    if (window.confirm('คุณแน่ใจหรือไม่ว่าต้องการออกจากห้อง?')) {
      await leaveRoom();
      navigate('/');
    }
  };

  return (
    <div className="flex flex-col items-center p-3 sm:p-6 pt-2 pb-28 min-h-[92vh] max-w-7xl mx-auto w-full relative">
      {/* ─── FLOATING LIVE REACTIONS LAYER ────────────────── */}
      <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
        <AnimatePresence>
          {activeEmojis.map((item) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 1, y: '85vh', scale: 0.6, x: `${item.x}vw` }}
              animate={{
                opacity: [1, 1, 0],
                y: '15vh',
                scale: [0.8, 1.4, 1.1],
                rotate: [0, (Math.random() - 0.5) * 40]
              }}
              transition={{ duration: 2.0, ease: 'easeOut' }}
              className="absolute text-4xl sm:text-5xl select-none filter drop-shadow-lg"
            >
              {item.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ─── TOP BAR: LEAVE ROOM + CONNECTION STATUS ───────── */}
      <div className="w-full flex items-center justify-between mb-4 px-1">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLeave}
          className="text-slate-500 hover:text-rose-600 font-bold rounded-2xl cursor-pointer hover:bg-rose-50 transition-all"
        >
          <LogOut className="w-4 h-4 mr-1.5" /> ออกจากห้อง
        </Button>

        <div className="flex items-center gap-2">
          {/* Connection Status indicator */}
          <div
            className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border shadow-2xs ${
              connectionStatus === 'connected'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : connectionStatus === 'connecting'
                ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            }`}
          >
            {connectionStatus === 'connected' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                <span className="hidden sm:inline">ออนไลน์</span>
              </>
            ) : connectionStatus === 'connecting' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
                <span>กำลังเชื่อมต่อ...</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                <span>ออฟไลน์</span>
              </>
            )}
          </div>

          <div className="text-xs font-bold text-slate-600 bg-white border border-slate-200 px-3 py-1 rounded-full flex items-center shadow-2xs">
            <Users className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            <span>{allPlayers.length} / {maxPlayers} คน</span>
          </div>
        </div>
      </div>

      {/* ─── MAIN LOBBY GRID LAYOUT (RESPONSIVE: 1 COL / 2 COL / 3 COL) ─── */}
      <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 items-start">
        
        {/* ─── COLUMN 1: ROOM CODE & PARTY REACTIONS ───────── */}
        <div className="w-full space-y-4">
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 p-5 sm:p-6 text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-indigo-500 to-purple-600" />
            
            <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest block mb-1">
              รหัสเข้าร่วมห้อง (Room Code)
            </span>

            <div className="text-4xl sm:text-5xl font-black tracking-widest text-indigo-700 bg-indigo-50/60 py-3 sm:py-4 rounded-2xl mb-4 border border-indigo-100 border-dashed font-mono">
              {room.roomCode}
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowQR(true)}
                className="rounded-2xl bg-indigo-50 border-indigo-200 text-indigo-700 font-bold hover:bg-indigo-100 cursor-pointer text-xs"
              >
                <QrCode className="w-4 h-4 mr-1.5" /> สแกน QR 📱
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyCode}
                className={`rounded-2xl font-bold transition-all cursor-pointer text-xs ${
                  copied ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : ''
                }`}
              >
                {copied ? <Check className="w-4 h-4 mr-1 text-emerald-600" /> : <Copy className="w-4 h-4 mr-1" />}
                {copied ? 'คัดลอกแล้ว!' : 'คัดลอกรหัส'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleShare}
                className="rounded-2xl font-bold cursor-pointer text-xs"
              >
                <Share2 className="w-4 h-4 mr-1" /> แชร์ชวนเพื่อน
              </Button>
            </div>
          </div>

          {/* Quick Reactions Bar in Lobby */}
          <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-2xs text-center">
            <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider block mb-2 flex items-center justify-center gap-1">
              <Smile className="w-3.5 h-3.5 text-amber-500" /> ส่งเสียงทักทายในห้อง (Party Reactions)
            </span>
            <div className="flex items-center justify-center gap-2">
              {LOBBY_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleSendReaction(emoji)}
                  className="w-10 h-10 bg-slate-50 hover:bg-indigo-50 active:scale-125 rounded-2xl text-xl flex items-center justify-center transition-all cursor-pointer border border-slate-100 shadow-2xs hover:border-indigo-200"
                  aria-label={`ส่ง reaction ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Party Scoreboard (if available) */}
          {room.partyScores && Object.keys(room.partyScores).length > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-black text-amber-900 text-xs flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-600" /> คะแนนสะสม Party Total
                </h4>
                <span className="text-[10px] font-bold text-amber-700">
                  {room.gameHistory?.length || 0} แมตช์
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(room.partyScores).map(([pId, score]) => (
                  <div
                    key={pId}
                    className="bg-white px-2.5 py-1 rounded-xl border border-amber-200 text-xs font-bold text-slate-800 flex items-center gap-1 shadow-2xs"
                  >
                    <span className="truncate max-w-[90px]">{room.players[pId]?.name || 'ผู้เล่น'}</span>
                    <span className="text-amber-600 font-black">{score}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ─── COLUMN 2: PLAYERS LIST & READY STATES ───────── */}
        <div className="w-full bg-white rounded-3xl shadow-sm border border-slate-200/80 p-5 sm:p-6 flex flex-col justify-between min-h-[420px]">
          <div>
            {/* Header & Ready Progress */}
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-black text-base sm:text-lg text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" /> รายชื่อผู้เล่น ({allPlayers.length}/{maxPlayers})
              </h3>
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                พร้อมแล้ว: {readyCount}/{nonHostPlayers.length}
              </span>
            </div>

            {/* Ready Progress Bar */}
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-4">
              <motion.div
                className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full rounded-full"
                initial={{ width: 0 }}
                animate={{
                  width: nonHostPlayers.length > 0 ? `${(readyCount / nonHostPlayers.length) * 100}%` : '100%'
                }}
                transition={{ duration: 0.3 }}
              />
            </div>

            {/* All Ready Status Banner */}
            {allNonHostReady && nonHostPlayers.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-2xl mb-3 text-center flex items-center justify-center gap-1.5"
              >
                <Flame className="w-4 h-4 text-emerald-600 fill-emerald-500" />
                <span className="text-xs font-black text-emerald-900">ทุกคนพร้อมลุยแล้ว! 🔥</span>
              </motion.div>
            )}

            {/* Player Cards & Empty Slots */}
            <div className="space-y-2.5 mb-4 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
              {allPlayers.map((player) => {
                const isMe = player.playerId === playerId;
                return (
                  <motion.div
                    key={player.playerId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-center p-3 rounded-2xl transition-all border ${
                      isMe
                        ? 'bg-indigo-50/80 border-indigo-200 shadow-2xs'
                        : 'bg-slate-50 border-slate-100 hover:bg-slate-100/70'
                    }`}
                  >
                    <Avatar name={player.name} size="sm" className="mr-3 shadow-2xs shrink-0" />
                    
                    <div className="flex-1 min-w-0 mr-2">
                      <span className={`font-black text-sm block truncate ${isMe ? 'text-indigo-950' : 'text-slate-800'}`}>
                        {player.name} {isMe && <span className="text-[11px] font-bold text-indigo-600">(คุณ)</span>}
                      </span>
                    </div>

                    {player.isHost ? (
                      <span className="text-[11px] font-black bg-amber-100 text-amber-800 px-3 py-1 rounded-full flex items-center gap-1 shrink-0 border border-amber-200/80 shadow-2xs">
                        <Crown className="w-3.5 h-3.5 fill-amber-500 text-amber-600" /> HOST
                      </span>
                    ) : (
                      <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full flex items-center gap-1 shrink-0 border transition-all ${
                          player.ready
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                            : 'bg-slate-200 text-slate-600 border-slate-300'
                        }`}
                      >
                        {player.ready ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Clock className="w-3.5 h-3.5 text-slate-500" />}
                        {player.ready ? 'พร้อมแล้ว' : 'กำลังรอ'}
                      </span>
                    )}
                  </motion.div>
                );
              })}

              {/* Waiting Empty Slots */}
              {Array.from({ length: Math.min(emptySlotsCount, 3) }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="flex items-center p-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 text-slate-400 text-xs font-bold"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3 text-slate-300">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <span>+ กำลังรอเพื่อนเข้าร่วม...</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Button: Start Game for Host / Ready Toggle for Player */}
          <div className="pt-3 border-t border-slate-100">
            {isHost ? (
              <div className="space-y-2.5">
                {allPlayers.length < minPlayers ? (
                  <div className="flex items-center text-amber-700 text-xs font-bold bg-amber-50 p-2.5 rounded-2xl border border-amber-200">
                    <AlertCircle className="w-4 h-4 mr-1.5 shrink-0 text-amber-500" />
                    <span>ต้องการผู้เล่นอย่างน้อย {minPlayers} คนเพื่อเริ่มเกม (ขาดอีก {minPlayers - allPlayers.length} คน)</span>
                  </div>
                ) : !allNonHostReady && nonHostPlayers.length > 0 ? (
                  <div className="flex items-center text-indigo-700 text-xs font-bold bg-indigo-50 p-2.5 rounded-2xl border border-indigo-200">
                    <Clock className="w-4 h-4 mr-1.5 shrink-0 text-indigo-500" />
                    <span>รอให้เพื่อนกดพร้อมก่อนเริ่มเกม หรือกดเริ่มทันทีได้เลย</span>
                  </div>
                ) : null}

                <Button
                  className={`w-full text-base font-black py-4 sm:py-5 shadow-md rounded-2xl cursor-pointer transition-all ${
                    allNonHostReady && allPlayers.length >= minPlayers
                      ? 'bg-gradient-to-r from-emerald-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white ring-2 ring-emerald-400/40'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                  size="lg"
                  onClick={handleStartGame}
                  disabled={!canStart}
                  isLoading={isStarting}
                >
                  <Play className="w-5 h-5 mr-2 fill-current" />
                  {isStarting ? 'กำลังเริ่มเกม...' : `เริ่มเกม (${gameDef?.name || room.gameType})`}
                </Button>

                {/* Game Night Series Launcher */}
                <div className="pt-2 border-t border-slate-100">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1.5 text-center">
                    หรือเล่นแบบซีรีส์สะสมคะแนน
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSuccess();
                        useRoomStore.getState().startGameNight(3);
                      }}
                      className="py-2.5 px-3 text-xs font-black rounded-xl bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 transition-all cursor-pointer text-center"
                    >
                      🎉 ซีรีส์ 3 เกม
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playSuccess();
                        useRoomStore.getState().startGameNight(5);
                      }}
                      className="py-2.5 px-3 text-xs font-black rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 hover:bg-indigo-100 transition-all cursor-pointer text-center"
                    >
                      🔥 ซีรีส์ 5 เกม
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Button
                className={`w-full text-base font-black py-4 sm:py-5 shadow-md transition-all rounded-2xl cursor-pointer ${
                  currentPlayer?.ready
                    ? 'bg-slate-800 hover:bg-slate-900 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
                size="lg"
                onClick={handleToggleReady}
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

        {/* ─── COLUMN 3: GAME PREVIEW & RULES PANEL ─────────── */}
        <div className="w-full space-y-4">
          {/* Selected Game Card */}
          <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-purple-900 text-white rounded-3xl p-5 shadow-md relative overflow-hidden border border-indigo-700/60">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/15 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/20">
                  <Gamepad2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase text-indigo-200 bg-white/10 px-2 py-0.5 rounded-md border border-white/10">
                    {discoveryMeta?.primaryCategory || gameDef?.category}
                  </span>
                  <h3 className="font-black text-lg text-white mt-0.5">{gameDef?.name || room.gameType}</h3>
                </div>
              </div>

              {isHost && (
                <button
                  onClick={() => setShowGameSelector(true)}
                  className="px-3 py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-black rounded-xl backdrop-blur-xs transition-all cursor-pointer shrink-0"
                >
                  เปลี่ยนเกม 🔄
                </button>
              )}
            </div>

            <p className="text-xs text-indigo-200 line-clamp-2 leading-relaxed mb-3">
              {discoveryMeta?.desc || gameDef?.desc}
            </p>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="bg-white/15 px-2.5 py-1 rounded-xl">
                👥 {minPlayers}–{maxPlayers} คน
              </span>
              <span className="bg-white/15 px-2.5 py-1 rounded-xl">
                ⏱️ {discoveryMeta?.estimatedDuration || '3-5 min'}
              </span>
              <span className="bg-white/15 px-2.5 py-1 rounded-xl">
                {discoveryMeta?.difficulty === 'easy' ? '🟢 ง่าย' : discoveryMeta?.difficulty === 'normal' ? '🟡 ปานกลาง' : '🔴 ท้าทาย'}
              </span>
            </div>
          </div>

          {/* Game Rules & How to Play Panel */}
          {discoveryMeta && (
            <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
              <div
                onClick={() => setShowRules(!showRules)}
                className="flex items-center justify-between cursor-pointer user-select-none"
              >
                <h4 className="text-xs font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                  <Info className="w-4 h-4 text-indigo-600" /> วิธีการเล่น & กติกา
                </h4>
                <button className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                  {showRules ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {showRules && (
                <div className="space-y-3 pt-1 text-xs text-slate-600 border-t border-slate-100">
                  <p className="leading-relaxed bg-indigo-50/60 p-3 rounded-2xl text-indigo-950">
                    {discoveryMeta.howToPlay}
                  </p>

                  {discoveryMeta.rules && discoveryMeta.rules.length > 0 && (
                    <ul className="space-y-1.5">
                      {discoveryMeta.rules.map((rule, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {discoveryMeta.controls && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-500">
                      <span className="text-slate-400">อุปกรณ์:</span>
                      {discoveryMeta.controls.mobileSupported && <span className="bg-slate-100 px-2 py-0.5 rounded-md">📱 มือถือ</span>}
                      {discoveryMeta.controls.desktopSupported && <span className="bg-slate-100 px-2 py-0.5 rounded-md">💻 คอมพิวเตอร์</span>}
                      {discoveryMeta.controls.tabletSupported && <span className="bg-slate-100 px-2 py-0.5 rounded-md">📲 แท็บเล็ต</span>}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── MODALS ────────────────────────────────────────── */}
      <QRCodeModal
        isOpen={showQR}
        onClose={() => setShowQR(false)}
        roomCode={room.roomCode}
        gameName={gameDef?.name || 'DuoPlay'}
      />

      <GameSelectorModal
        isOpen={showGameSelector}
        onClose={() => setShowGameSelector(false)}
        currentGameId={room.gameType}
        onSelectGame={(newGameId) => {
          selectGame(newGameId);
          toast.success(`เปลี่ยนเกมเป็น "${GAME_DEFINITIONS.find((g) => g.id === newGameId)?.name || newGameId}" แล้ว! 🎮`);
        }}
      />
    </div>
  );
}
