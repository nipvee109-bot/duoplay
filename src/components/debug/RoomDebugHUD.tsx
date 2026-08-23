import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { debugTracer, DebugTracerState } from '../../services/debugTracer';
import { useRoomStore } from '../../store/roomStore';
import { profileService } from '../../services/profileService';
import { publicRoomService } from '../../services/publicRoomService';

export function RoomDebugHUD() {
  const location = useLocation();
  const [debugState, setDebugState] = useState<DebugTracerState>(() => debugTracer.getState());
  const [isEnabled, setIsEnabled] = useState(false);
  const [isExpanded, setIsExpanded] = useState(true);

  const room = useRoomStore((state) => state.room);
  const playerId = useRoomStore((state) => state.playerId);
  const isHost = useRoomStore((state) => state.isHost);
  const connectionStatus = useRoomStore((state) => state.connectionStatus);
  const storeError = useRoomStore((state) => state.error);

  // Check URL or storage activation
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlDebug = params.get('debugRoom') === '1';

    if (urlDebug) {
      sessionStorage.setItem('duoplay_debug_room', '1');
      setIsEnabled(true);
    } else if (sessionStorage.getItem('duoplay_debug_room') === '1') {
      setIsEnabled(true);
    }
  }, [location.search]);

  // Subscribe to debugTracer
  useEffect(() => {
    return debugTracer.subscribe((state) => {
      setDebugState(state);
    });
  }, []);

  // Sync route and store states
  useEffect(() => {
    const profile = profileService.getProfile();
    const playerExistsInRoom = Boolean(room && playerId && room.players && room.players[playerId]);

    debugTracer.update({
      currentRoute: location.pathname,
      profileUserId: profile.userId || profile.name || 'none',
      roomId: room?.roomId || debugState.roomId || 'none',
      roomCode: room?.roomCode || debugState.roomCode || 'none',
      roomStatus: room?.status || 'none',
      playerId: playerId || debugState.playerId || 'none',
      roomStoreStatus: room ? 'connected' : connectionStatus,
      playerExists: playerExistsInRoom,
      errorMessage: storeError || debugState.errorMessage || '',
    });
  }, [location.pathname, room, playerId, isHost, connectionStatus, storeError]);

  // Sync public room count
  useEffect(() => {
    if (!isEnabled) return;
    publicRoomService.getPublicRooms().then((rooms) => {
      debugTracer.update({
        publicRoomCount: rooms.length,
        publicRoomExists: Boolean(room && rooms.some((r) => r.roomId === room.roomId)),
      });
    }).catch(() => {});
  }, [isEnabled, room, location.pathname]);

  if (!isEnabled) {
    return (
      <button
        onClick={() => {
          sessionStorage.setItem('duoplay_debug_room', '1');
          setIsEnabled(true);
        }}
        className="fixed bottom-20 right-3 z-50 bg-slate-900/80 text-amber-300 text-[10px] font-mono px-2 py-1 rounded-md shadow-md hover:bg-slate-800 border border-slate-700/50 backdrop-blur-xs flex items-center gap-1"
        title="Open Debug HUD"
      >
        🐞 HUD
      </button>
    );
  }

  const pExists = room && playerId && room.players?.[playerId];
  const membershipStatus = pExists ? 'confirmed' : debugState.membership;

  return (
    <aside
      aria-label="Runtime Debug HUD"
      className="fixed bottom-16 right-2 sm:right-4 z-50 w-[94vw] max-w-sm bg-slate-950/95 text-slate-200 border border-indigo-500/40 rounded-2xl shadow-2xl backdrop-blur-md font-mono text-[11px] overflow-hidden"
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-900/90 to-purple-900/90 px-3 py-2 flex items-center justify-between border-b border-indigo-500/30">
        <div className="flex items-center gap-1.5 font-bold text-amber-300">
          <span className="animate-pulse">🔴</span>
          <span>DUOPLAY RUNTIME HUD</span>
          <span className="text-[9px] bg-indigo-800 text-indigo-200 px-1.5 py-0.5 rounded-sm">
            {debugState.buildVersion}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-slate-300 hover:text-white px-1.5 py-0.5 text-[10px] bg-slate-800/80 rounded"
          >
            {isExpanded ? '▼ ย่อ' : '▲ ขยาย'}
          </button>
          <button
            onClick={() => {
              sessionStorage.removeItem('duoplay_debug_room');
              setIsEnabled(false);
            }}
            className="text-rose-300 hover:text-rose-100 px-1.5 py-0.5 text-[10px] bg-rose-950/60 rounded"
          >
            ✕ ปิด
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-3 max-h-[70vh] overflow-y-auto space-y-2.5">
          {/* Main Key-Value Grid */}
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 bg-slate-900/80 p-2.5 rounded-xl border border-slate-800">
            <div>
              <span className="text-slate-400">SERVICE:</span>{' '}
              <span className="text-emerald-400 font-bold">{debugState.service}</span>
            </div>
            <div>
              <span className="text-slate-400">PROJECT:</span>{' '}
              <span className="text-indigo-300">{debugState.firebaseProject}</span>
            </div>

            <div>
              <span className="text-slate-400">HOST:</span>{' '}
              <span className="text-slate-300">{debugState.host}:{debugState.port}</span>
            </div>
            <div>
              <span className="text-slate-400">ROUTE:</span>{' '}
              <span className="text-amber-300">{debugState.currentRoute}</span>
            </div>

            <div className="col-span-2 border-t border-slate-800 pt-1">
              <span className="text-slate-400">AUTH UID:</span>{' '}
              <span className="text-sky-300">{debugState.authUid}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400">PROFILE USER ID:</span>{' '}
              <span className="text-sky-200">{debugState.profileUserId}</span>
            </div>
            <div className="col-span-2">
              <span className="text-slate-400">PLAYER ID:</span>{' '}
              <span className="text-purple-300 font-bold">{playerId || debugState.playerId}</span>
            </div>

            <div className="col-span-2 border-t border-slate-800 pt-1">
              <span className="text-slate-400">CURRENT ROOM:</span>{' '}
              <span className="text-yellow-300 font-bold">{room?.roomId || debugState.currentRoomId || debugState.roomId}</span>
              <span className="text-amber-400 font-bold ml-2">({room?.roomCode || debugState.currentRoomCode || debugState.roomCode})</span>
            </div>

            <div className="col-span-2">
              <span className="text-slate-400">TARGET ROOM:</span>{' '}
              <span className="text-sky-300 font-bold">{debugState.targetRoomId}</span>
              <span className="text-sky-400 font-bold ml-2">({debugState.targetRoomCode})</span>
            </div>

            <div className="col-span-2">
              <span className="text-slate-400">JOINED ROOM:</span>{' '}
              <span className="text-emerald-300 font-bold">{debugState.joinedRoomId}</span>
              <span className="text-emerald-400 font-bold ml-2">({debugState.joinedRoomCode})</span>
            </div>

            <div className="col-span-2">
              <span className="text-slate-400">ROOM STATUS:</span>{' '}
              <span className={`font-bold ${room?.status === 'waiting' ? 'text-emerald-400' : room?.status === 'playing' ? 'text-sky-400' : 'text-slate-400'}`}>
                {room?.status || debugState.roomStatus}
              </span>
            </div>

            <div className="border-t border-slate-800 pt-1">
              <span className="text-slate-400">ROOM STORE:</span>{' '}
              <span className={room ? 'text-emerald-400' : 'text-rose-400'}>
                {room ? 'connected' : debugState.roomStoreStatus}
              </span>
            </div>
            <div className="border-t border-slate-800 pt-1">
              <span className="text-slate-400">MEMBERSHIP:</span>{' '}
              <span className={membershipStatus === 'confirmed' ? 'text-emerald-400 font-bold' : membershipStatus === 'pending' ? 'text-amber-400 animate-pulse' : 'text-slate-400'}>
                {membershipStatus}
              </span>
            </div>

            <div>
              <span className="text-slate-400">PLAYER EXISTS:</span>{' '}
              <span className={Boolean(pExists) ? 'text-emerald-400 font-bold' : 'text-rose-400'}>
                {Boolean(pExists) ? 'true' : 'false'}
              </span>
            </div>
            <div>
              <span className="text-slate-400">JOIN RESULT:</span>{' '}
              <span className={debugState.joinResult === 'success' ? 'text-emerald-400 font-bold' : debugState.joinResult === 'failed' ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                {debugState.joinResult}
              </span>
            </div>

            <div>
              <span className="text-slate-400">ROOM READ:</span>{' '}
              <span className={debugState.roomRead ? 'text-emerald-400' : 'text-slate-500'}>
                {debugState.roomRead ? 'true' : 'false'}
              </span>
            </div>
            <div>
              <span className="text-slate-400">PLAYER WRITE:</span>{' '}
              <span className={debugState.playerWrite ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                {debugState.playerWrite ? 'true' : 'false'}
              </span>
            </div>

            <div>
              <span className="text-slate-400">PUBLIC EXISTS:</span>{' '}
              <span className={debugState.publicRoomExists ? 'text-emerald-400' : 'text-slate-400'}>
                {debugState.publicRoomExists ? 'true' : 'false'}
              </span>
            </div>
            <div>
              <span className="text-slate-400">PUBLIC COUNT:</span>{' '}
              <span className="text-indigo-300 font-bold">{debugState.publicRoomCount}</span>
            </div>
          </div>

          {/* Error Banner if any */}
          {(debugState.errorMessage || debugState.errorCode) && (
            <div className="bg-rose-950/80 border border-rose-600/50 p-2 rounded-xl text-rose-200">
              <div className="font-bold text-rose-400">ERROR: {debugState.errorCode || 'RUNTIME_ERROR'}</div>
              <div className="text-[10px] break-all">{debugState.errorMessage}</div>
            </div>
          )}

          {/* Step Trace Log (Last 10 events) */}
          <div className="bg-slate-900/90 p-2.5 rounded-xl border border-slate-800">
            <div className="text-slate-400 font-bold mb-1.5 text-[10px] flex justify-between">
              <span>STEP TRACE (LAST 10):</span>
              <span className="text-slate-500">{debugState.events.length} logs</span>
            </div>
            <div className="space-y-1 font-mono text-[10px] max-h-36 overflow-y-auto">
              {debugState.events.length === 0 ? (
                <div className="text-slate-600 italic">No events recorded yet</div>
              ) : (
                debugState.events.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex items-start gap-1.5 py-0.5 border-b border-slate-800/50 ${
                      ev.status === 'SUCCESS'
                        ? 'text-emerald-300'
                        : ev.status === 'FAIL'
                        ? 'text-rose-300 font-bold'
                        : ev.status === 'WARN'
                        ? 'text-amber-300'
                        : 'text-slate-300'
                    }`}
                  >
                    <span className="text-slate-500 shrink-0">{ev.time}</span>
                    <span className="font-bold text-indigo-400 shrink-0">[{ev.type}]</span>
                    <span className="break-all">{ev.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
