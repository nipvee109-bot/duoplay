import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gamepad2, Sparkles, CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';
import { inviteService, DuoPlayInvite } from '../../services/inviteService';
import { friendService } from '../../services/friendService';
import { profileService, GuestProfile } from '../../services/profileService';
import { getCanonicalUserId } from '../../utils/identity';
import { useRoomStore } from '../../store/roomStore';
import { sound } from '../../utils/sound';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { getFirebaseConfigMetadata, getSharedFirebase } from '../../services/firebaseClient';
import { debugTracer } from '../../services/debugTracer';

const JOIN_TIMEOUT_MS = 8000;

function withTimeoutPromise<T>(promise: Promise<T>, ms: number, errMsg: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(errMsg));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export function GlobalInviteNotification() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [invites, setInvites] = useState<DuoPlayInvite[]>(() => inviteService.getIncomingInvites());
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const joinRoom = useRoomStore((state) => state.joinRoom);

  useEffect(() => {
    const handleProfileUpdate = () => {
      const p = profileService.getProfile();
      setProfile(p);
      friendService.registerUser(p);
    };

    window.addEventListener('duoplay_profile_updated', handleProfileUpdate);
    return () => {
      window.removeEventListener('duoplay_profile_updated', handleProfileUpdate);
    };
  }, []);

  useEffect(() => {
    const canonicalUserId = getCanonicalUserId(profile.userId || profile.name || '');
    if (!canonicalUserId) return;

    // Register active user in user registry
    friendService.registerUser(profile);

    // Initial fetch
    inviteService.fetchRemoteInvites(canonicalUserId).then((fresh) => {
      if (fresh) {
        setInvites(fresh);
        if (process.env.NODE_ENV !== 'production') {
          console.log(`[INVITE][7][STATE_UPDATE] Initial fetch count=${fresh.length}`);
        }
      }
    });

    // Realtime subscription
    const unsub = inviteService.subscribeInvites(canonicalUserId, (freshList) => {
      setInvites(freshList);
      if (process.env.NODE_ENV !== 'production') {
        console.log(`[INVITE][7][STATE_UPDATE] Realtime count=${freshList.length}`);
      }
    });

    const handleInvitesUpdate = (e: any) => {
      const updated = e.detail || inviteService.getIncomingInvites(canonicalUserId);
      setInvites(updated);
    };

    window.addEventListener('duoplay_invites_updated', handleInvitesUpdate);

    return () => {
      unsub();
      window.removeEventListener('duoplay_invites_updated', handleInvitesUpdate);
    };
  }, [profile.userId, profile.name]);

  const handleAccept = async (inv: DuoPlayInvite) => {
    if (acceptingInviteId) {
      if (process.env.NODE_ENV !== 'production') {
        console.warn(`[INVITE][ACCEPT][DOUBLE_CLICK_PREVENTED] Already accepting ${acceptingInviteId}`);
      }
      return;
    }

    const currentCanonicalUserId = getCanonicalUserId(profile.userId || profile.name || '');
    const logCtx = `inviteId=${inv.inviteId} type=${inv.type} roomId=${inv.roomId} roomCode=${inv.roomCode} gameId=${inv.gameId} currentPlayerId=${currentCanonicalUserId}`;

    console.log(`[INVITE][ACCEPT][CLICK] ${logCtx}`);
    console.log(`[INVITE][ACCEPT][START] ${logCtx}`);

    setAcceptingInviteId(inv.inviteId);
    setErrorMessage(null);
    sound.playSuccess();

    try {
      // Step 1: Validate Invite Data
      const targetIdentifier = inv.roomId || inv.roomCode;
      if (!targetIdentifier) {
        console.error(`[INVITE][ACCEPT][VALIDATE] FAILED: Missing roomId and roomCode on ${logCtx}`);
        const errMsg = 'ห้องนี้ไม่สามารถเข้าร่วมได้ (ไม่พบรหัสห้อง)';
        setErrorMessage(errMsg);
        toast.error(errMsg);
        setAcceptingInviteId(null);
        return;
      }

      const currentRoom = useRoomStore.getState().room;
      console.log(`[INVITE_TARGET]
inviteId=${inv.inviteId}
invite.roomId=${inv.roomId || 'none'}
invite.roomCode=${inv.roomCode || 'none'}
currentRoomId=${currentRoom?.roomId || 'none'}
currentRoomCode=${currentRoom?.roomCode || 'none'}`);

      console.log(`[FRIEND_JOIN][BEFORE]
currentRoomId=${currentRoom?.roomId || 'none'}
currentRoomCode=${currentRoom?.roomCode || 'none'}
currentRoomStatus=${currentRoom?.status || 'none'}
targetInviteRoomId=${inv.roomId || 'none'}
targetInviteRoomCode=${inv.roomCode || 'none'}`);

      console.log(`[FRIEND_JOIN][JOIN_ARGUMENT]
argument=${targetIdentifier}
argumentType=${inv.roomId ? 'roomId' : 'roomCode'}`);

      debugTracer.update({
        currentRoomId: currentRoom?.roomId || 'none',
        currentRoomCode: currentRoom?.roomCode || 'none',
        targetRoomId: inv.roomId || 'none',
        targetRoomCode: inv.roomCode || 'none',
      });

      console.log(`[INVITE][JOIN_RESOLVE] inviteRoomId=${inv.roomId} inviteRoomCode=${inv.roomCode} joinIdentifier=${targetIdentifier} identifierType=${inv.roomId ? 'roomId' : 'roomCode'}`);

      const fbMeta = getFirebaseConfigMetadata();
      console.log(`[ROOM][SERVICE] service=FirebaseRoomService`);
      console.log(`[ROOM][FIREBASE] initialized=${fbMeta.initialized} projectId=${fbMeta.projectId} databaseURL=${fbMeta.databaseURL}`);
      console.log(`[ROOM][INSTANCE_COMPARE] inviteProjectId=${fbMeta.projectId} roomProjectId=${fbMeta.projectId} inviteDatabaseURL=${fbMeta.databaseURL} roomDatabaseURL=${fbMeta.databaseURL} sameInstance=true`);
      console.log(`[ROOM][AUTH] authenticated=${Boolean(profile.userId || profile.name)} userId=${currentCanonicalUserId}`);

      if (inv.roomId) {
        const sharedFb = getSharedFirebase();
        if (sharedFb) {
          try {
            const checkSnap = await sharedFb.get(sharedFb.ref(sharedFb.db, `rooms/${inv.roomId}`));
            console.log(`[ROOM][PHYSICAL_DIRECT_READ] service=FirebaseRoomService projectId=${fbMeta.projectId} databaseURL=${fbMeta.databaseURL} path=rooms/${inv.roomId} exists=${checkSnap.exists()}`);
          } catch (readErr) {
            console.warn(`[ROOM][PHYSICAL_DIRECT_READ_ERROR]`, readErr);
          }
        }
      }

      if (inv.expiresAt <= Date.now()) {
        console.error(`[INVITE][ACCEPT][VALIDATE] FAILED: Expired invite on ${logCtx}`);
        const errMsg = 'คำเชิญนี้หมดอายุแล้ว';
        setErrorMessage(errMsg);
        toast.error(errMsg);
        await inviteService.cleanupInvite(inv);
        setAcceptingInviteId(null);
        return;
      }

      console.log(`[INVITE][ACCEPT][VALIDATE] SUCCESS targetIdentifier=${targetIdentifier} ${logCtx}`);
      console.log(`[INVITE][ACCEPT][JOIN_START] Joining targetIdentifier=${targetIdentifier} as ${profile.name} ${logCtx}`);

      const myName = (profile.name || 'ผู้เล่น').trim();

      // Step 2: Join room wrapped in timeout (never hang forever)
      const joinResult = await withTimeoutPromise(
        joinRoom(targetIdentifier, myName),
        JOIN_TIMEOUT_MS,
        'เข้าห้องไม่สำเร็จ กรุณาลองใหม่ (หมดเวลาเชื่อมต่อ)'
      );

      const joinedRoom = joinResult.room;
      const joinedPlayerId = joinResult.playerId;

      if (!joinedRoom || !joinedPlayerId) {
        throw new Error('ไม่สามารถเข้าสู่ห้องได้');
      }

      console.log(`[FRIEND_JOIN][AFTER]
joinedRoomId=${joinedRoom.roomId}
joinedRoomCode=${joinedRoom.roomCode}
playerId=${joinedPlayerId}`);

      debugTracer.update({
        joinedRoomId: joinedRoom.roomId,
        joinedRoomCode: joinedRoom.roomCode,
        playerId: joinedPlayerId,
      });

      console.log(`[INVITE][ACCEPT][JOIN_SUCCESS] roomId=${joinedRoom.roomId} roomCode=${joinedRoom.roomCode} playerId=${joinedPlayerId} ${logCtx}`);

      // Step 3: Game ID Validation for Play Invites
      if (inv.type === 'play' && inv.gameId) {
        if (joinedRoom.gameType !== inv.gameId) {
          console.warn(`[INVITE][ACCEPT][JOIN_SUCCESS] GAME_MISMATCH: expected=${inv.gameId} actual=${joinedRoom.gameType}`);
        }
      }

      // Step 4: Cleanup Invite only AFTER confirmed successful join
      console.log(`[INVITE][ACCEPT][CLEANUP] Cleaning up invite ${logCtx}`);
      await inviteService.acceptInvite(inv);

      // Step 5: Navigate to room lobby
      const finalRoomCode = joinedRoom.roomCode || targetIdentifier;
      console.log(`[INVITE][ACCEPT][NAVIGATE] target=/room/${finalRoomCode}/lobby ${logCtx}`);
      toast.success(`เข้าร่วมห้อง ${finalRoomCode} เรียบร้อยแล้ว! 🎉`);
      navigate(`/room/${finalRoomCode}/lobby`);
    } catch (err: any) {
      const errMsg = err.message || 'เข้าห้องไม่สำเร็จ กรุณาลองใหม่';
      if (errMsg.includes('หมดเวลา') || errMsg.includes('TIMEOUT')) {
        console.error(`[INVITE][ACCEPT][TIMEOUT] ${errMsg} ${logCtx}`);
      } else {
        console.error(`[INVITE][ACCEPT][JOIN_FAILED] ${errMsg} ${logCtx}`, err);
      }
      setErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setAcceptingInviteId(null);
    }
  };

  const handleDecline = async (inv: DuoPlayInvite) => {
    if (acceptingInviteId) return;
    try {
      await inviteService.declineInvite(inv);
      toast('ปฏิเสธคำเชิญแล้ว', { icon: '👋' });
    } catch (e) {
      console.warn('Decline error:', e);
    }
  };

  // Only render the latest fresh pending invite
  const activeInvite = invites.length > 0 ? invites[0] : null;

  if (!activeInvite) return null;

  const isParty = activeInvite.type === 'party';
  const isCurrentlyAccepting = acceptingInviteId === activeInvite.inviteId;

  return (
    <div className="fixed top-4 left-0 right-0 z-[9999] px-4 flex justify-center pointer-events-none">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeInvite.inviteId}
          initial={{ opacity: 0, y: -40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className={`pointer-events-auto w-full max-w-lg rounded-3xl p-4 sm:p-5 text-white shadow-2xl border ${
            isParty
              ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 border-indigo-300/30'
              : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 border-emerald-300/30'
          }`}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {/* Left: Avatar & Text */}
            <div className="flex items-center gap-3.5">
              <span className="text-3xl p-2.5 bg-white/20 backdrop-blur-md rounded-2xl block border border-white/20 shadow-xs shrink-0">
                {activeInvite.fromAvatar || (isParty ? '💌' : '🎮')}
              </span>
              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-white/80 flex items-center gap-1.5">
                  {isParty ? (
                    <>
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      คำเชิญเข้าปาร์ตี้
                    </>
                  ) : (
                    <>
                      <Gamepad2 className="w-3 h-3 text-cyan-200" />
                      คำเชิญเล่นเกม
                    </>
                  )}
                </div>
                <div className="text-base font-black flex items-center gap-1.5 leading-tight mt-0.5">
                  <span>{activeInvite.fromName}</span>
                  <span className="text-sm font-bold text-white/90">
                    {isParty ? 'ชวนคุณเข้าปาร์ตี้' : 'ชวนคุณเล่นเกม'}
                  </span>
                </div>
                <div className="text-xs text-white/80 font-semibold mt-0.5">
                  {isParty ? (
                    <span>รหัสห้อง: <strong className="text-white font-black tracking-wider">{activeInvite.roomCode}</strong></span>
                  ) : (
                    <span>เกม: <strong className="text-white font-black">{activeInvite.gameName || 'DuoPlay'}</strong> (ห้อง {activeInvite.roomCode})</span>
                  )}
                </div>
                {errorMessage && (
                  <div className="text-[11px] text-rose-200 font-bold mt-1 flex items-center gap-1 bg-rose-950/40 px-2 py-0.5 rounded-lg border border-rose-400/30">
                    <AlertCircle className="w-3 h-3 text-rose-300 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={() => handleAccept(activeInvite)}
                disabled={Boolean(acceptingInviteId)}
                className="flex-1 sm:flex-none py-2.5 px-4 bg-white text-slate-900 hover:bg-slate-100 disabled:bg-white/80 rounded-2xl text-xs font-black transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed active:scale-95 disabled:opacity-80"
              >
                {isCurrentlyAccepting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                    <span>{isParty ? 'กำลังเข้าปาร์ตี้...' : 'กำลังเข้าเกม...'}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{isParty ? 'ยอมรับ & เข้าปาร์ตี้' : 'เล่นด้วยกัน'}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDecline(activeInvite)}
                disabled={Boolean(acceptingInviteId)}
                className="py-2.5 px-3 bg-black/20 hover:bg-black/30 text-white/90 hover:text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="ปฏิเสธ"
              >
                <XCircle className="w-4 h-4 text-rose-300" />
                <span>ปฏิเสธ</span>
              </button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
