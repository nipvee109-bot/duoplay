import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, UserPlus, Search, Gamepad2, Sparkles, UserCheck, Clock, UserX, Loader2, Mail, CheckCircle2, XCircle } from 'lucide-react';
import { friendService, FriendEntry, FriendRequest, DuoUser } from '../services/friendService';
import { inviteService, DuoPlayInvite } from '../services/inviteService';
import { profileService, GuestProfile } from '../services/profileService';
import { getCanonicalUserId } from '../utils/identity';
import { useRoomStore } from '../store/roomStore';
import { analytics } from '../services/analyticsService';
import { sound } from '../utils/sound';
import { Button } from '../components/ui/Button';
import { GameSelectorModal } from '../components/room/GameSelectorModal';
import { GAME_DEFINITIONS } from '../games/gameDefinitions';
import type { GameType } from '../types';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { debugTracer } from '../services/debugTracer';

export function Friends() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [friends, setFriends] = useState<FriendEntry[]>(() => friendService.getFriends());
  const [requests, setRequests] = useState<FriendRequest[]>(() => friendService.getFriendRequests());
  const [invites, setInvites] = useState<DuoPlayInvite[]>(() => inviteService.getIncomingInvites());
  const [activeTab, setActiveTab] = useState<'list' | 'search' | 'requests'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<DuoUser | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isInviting, setIsInviting] = useState<Record<string, boolean>>({});
  const [sentRequests, setSentRequests] = useState<Record<string, boolean>>({});

  const [isGameSelectorOpen, setIsGameSelectorOpen] = useState(false);
  const [targetFriendForPlay, setTargetFriendForPlay] = useState<FriendEntry | null>(null);

  const room = useRoomStore((state) => state.room);
  const createRoom = useRoomStore((state) => state.createRoom);
  const joinRoom = useRoomStore((state) => state.joinRoom);

  useEffect(() => {
    analytics.track('PAGE_VIEW' as any, { page: 'friends' });

    // Register active user in user registry
    friendService.registerUser(profile);

    const canonicalMyId = getCanonicalUserId(profile.userId || profile.name || '');

    // Initial fetch from remote
    if (canonicalMyId) {
      friendService.fetchRemoteFriends(canonicalMyId).then((list) => {
        if (list && list.length > 0) setFriends(list);
      });
      friendService.fetchRemoteFriendRequests(canonicalMyId).then((reqList) => {
        if (reqList) setRequests(reqList);
      });
      inviteService.fetchRemoteInvites(canonicalMyId).then((invList) => {
        if (invList) setInvites(invList);
      });
    }

    // Realtime subscriptions
    const unsubFriends = friendService.subscribeFriends(canonicalMyId, (list) => {
      setFriends(list);
    });
    const unsubRequests = friendService.subscribeFriendRequests(canonicalMyId, (reqList) => {
      setRequests(reqList);
    });
    const unsubInvites = inviteService.subscribeInvites(canonicalMyId, (invList) => {
      setInvites(invList);
    });

    const handleFriendsUpdate = (e: any) => {
      setFriends(e.detail || friendService.getFriends());
    };
    const handleRequestsUpdate = () => {
      setRequests(friendService.getFriendRequests());
    };
    const handleInvitesUpdate = (e: any) => {
      setInvites(e.detail || inviteService.getIncomingInvites());
    };

    window.addEventListener('duoplay_friends_updated', handleFriendsUpdate);
    window.addEventListener('duoplay_notifications_updated', handleRequestsUpdate);
    window.addEventListener('duoplay_invites_updated', handleInvitesUpdate);

    return () => {
      unsubFriends();
      unsubRequests();
      unsubInvites();
      window.removeEventListener('duoplay_friends_updated', handleFriendsUpdate);
      window.removeEventListener('duoplay_notifications_updated', handleRequestsUpdate);
      window.removeEventListener('duoplay_invites_updated', handleInvitesUpdate);
    };
  }, [profile.userId, profile.name]);

  useEffect(() => {
    const myCanonicalId = getCanonicalUserId(profile.userId || profile.name || '');
    console.log(`[FRIENDS_LIST_LOAD]
currentUserId=${myCanonicalId}
friendsCount=${friends.length}`);

    friends.forEach((f) => {
      console.log(`[FRIEND_LIST_ITEM]
friendUserId=${f.userId}
friendName=${f.name}
source=friendService.subscribeFriends`);
    });
  }, [friends, profile.userId, profile.name]);

  const handleSearch = async (queryToSearch: string) => {
    const clean = queryToSearch.trim();
    if (!clean) {
      setSearchResult(null);
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    try {
      const found = await friendService.searchUser(clean);
      setSearchResult(found);
      setHasSearched(true);
    } catch {
      setSearchResult(null);
      setHasSearched(true);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (target: DuoUser) => {
    if (!target || !target.name) return;

    const myProfile = profileService.getProfile();
    const myCanonicalId = getCanonicalUserId(myProfile.userId || myProfile.name || '');

    console.log(`[FRIEND_ADD_CALLER]
file=Friends.tsx
function=handleSendRequest
line=117
caller=Friends.tsx:handleSendRequest
fromUserId=${myCanonicalId}
toUserId=${target.userId}
fromName=${myProfile.name}
toName=${target.name}`);

    console.log(`[FRIEND_IDENTITY]
device=${typeof navigator !== 'undefined' && navigator.userAgent.includes('Mobile') ? 'Mobile' : 'PC'}
profileUserId=${myProfile.userId || 'none'}
playerId=${useRoomStore.getState().playerId || 'none'}
displayName=${myProfile.name}`);

    if (target.name.toLowerCase() === (profile.name || '').toLowerCase() || target.userId === myCanonicalId) {
      toast.error('ไม่สามารถส่งคำขอเป็นเพื่อนให้ตัวเองได้');
      return;
    }

    if (friends.some((f) => f.userId === target.userId || f.name.toLowerCase() === target.name.toLowerCase())) {
      toast.error('คุณเป็นเพื่อนกับผู้เล่นนี้อยู่แล้ว');
      return;
    }

    const success = await friendService.sendFriendRequest(target);
    if (success) {
      setSentRequests((prev) => ({ ...prev, [target.userId]: true }));
      analytics.track('FRIEND_REQUEST_SENT' as any, { targetPlayerName: target.name });
    }
  };

  const handleAcceptRequest = async (req: FriendRequest) => {
    await friendService.acceptFriendRequest(req);
    analytics.track('FRIEND_REQUEST_ACCEPTED' as any, { fromName: req.fromName });
  };

  const handleRejectRequest = async (reqId: string) => {
    await friendService.rejectFriendRequest(reqId);
  };

  const handleRemoveFriend = async (name: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบ "${name}" ออกจากรายชื่อเพื่อน?`)) {
      await friendService.removeFriend(name);
      sound.playClick();
    }
  };

  const handleInviteToParty = async (friend: FriendEntry) => {
    sound.playClick();
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[INVITE][1][CLICK] Action=Party friend=${friend.userId} (${friend.name})`);
    }
    setIsInviting((prev) => ({ ...prev, [`party_${friend.userId}`]: true }));

    try {
      let targetRoomCode = room?.roomCode;
      let targetRoomId = room?.roomId;

      // If sender is not in an active waiting room yet, create fresh party room
      if (!targetRoomCode || !targetRoomId || room?.status !== 'waiting') {
        const myName = (profile.name || 'ผู้เล่น').trim();
        const created = await createRoom(myName, 'spin-picker');
        if (created?.room) {
          targetRoomCode = created.room.roomCode;
          targetRoomId = created.room.roomId;
        }
      }

      if (targetRoomCode) {
        await inviteService.sendInvite({
          type: 'party',
          toUser: { userId: getCanonicalUserId(friend.userId || friend.name), name: friend.name },
          roomId: targetRoomId,
          roomCode: targetRoomCode,
        });
        navigate(`/room/${targetRoomCode}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถส่งคำเชิญเข้าปาร์ตี้ได้');
    } finally {
      setIsInviting((prev) => ({ ...prev, [`party_${friend.userId}`]: false }));
    }
  };

  const handleOpenPlayInviteModal = (friend: FriendEntry) => {
    sound.playClick();
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[INVITE][1][CLICK] Action=Play_OpenModal friend=${friend.userId} (${friend.name})`);
    }
    setTargetFriendForPlay(friend);
    setIsGameSelectorOpen(true);
  };

  const handleGameSelectedForPlay = async (gameId: GameType) => {
    if (!targetFriendForPlay) return;
    const friend = targetFriendForPlay;
    setIsGameSelectorOpen(false);
    sound.playClick();
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[INVITE][1][CLICK] Action=Play_GameChosen gameId=${gameId} friend=${friend.userId}`);
    }
    setIsInviting((prev) => ({ ...prev, [`play_${friend.userId}`]: true }));

    try {
      const selectedDef = GAME_DEFINITIONS.find((g) => g.id === gameId);
      const gameName = selectedDef?.name || gameId;
      const myName = (profile.name || 'ผู้เล่น').trim();

      const created = await createRoom(myName, gameId);
      if (created?.room) {
        await inviteService.sendInvite({
          type: 'play',
          toUser: { userId: getCanonicalUserId(friend.userId || friend.name), name: friend.name },
          roomId: created.room.roomId,
          roomCode: created.room.roomCode,
          gameId: gameId,
          gameName: gameName,
        });
        navigate(`/room/${created.room.roomCode}/lobby`);
      }
    } catch (err: any) {
      toast.error(err.message || 'ไม่สามารถส่งคำเชิญเล่นเกมได้');
    } finally {
      setIsInviting((prev) => ({ ...prev, [`play_${friend.userId}`]: false }));
      setTargetFriendForPlay(null);
    }
  };

  const handleAcceptInvite = async (inv: DuoPlayInvite) => {
    sound.playSuccess();
    const result = await inviteService.acceptInvite(inv);
    if (!result.success) return;

    const targetIdentifier = inv.roomId || inv.roomCode;
    if (targetIdentifier) {
      const currentRoom = room;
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

      try {
        const myName = (profile.name || 'ผู้เล่น').trim();
        const joinRes = await joinRoom(targetIdentifier, myName);
        const codeToNav = joinRes?.room?.roomCode || inv.roomCode || targetIdentifier;

        console.log(`[FRIEND_JOIN][AFTER]
joinedRoomId=${joinRes?.room?.roomId}
joinedRoomCode=${codeToNav}
playerId=${joinRes?.playerId}`);

        debugTracer.update({
          joinedRoomId: joinRes?.room?.roomId,
          joinedRoomCode: codeToNav,
          playerId: joinRes?.playerId,
        });

        navigate(`/room/${codeToNav}/lobby`);
      } catch (err: any) {
        toast.error(err.message || 'ห้องนี้หมดอายุหรือถูกปิดแล้ว');
      }
    }
  };

  const handleDeclineInvite = async (inv: DuoPlayInvite) => {
    await inviteService.declineInvite(inv);
  };

  const totalNotifications = requests.length + invites.length;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-3">
            <span className="p-2.5 bg-indigo-100 text-indigo-600 rounded-2xl">
              <Users className="w-7 h-7" />
            </span>
            เพื่อนของฉัน (Friends)
          </h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            เชื่อมต่อกับเพื่อน ดูสถานะออนไลน์ ชวนเข้าปาร์ตี้ และร่วมเล่นเกมแบบเรียลไทม์
          </p>
        </div>

        {/* My ID Card */}
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-100 rounded-2xl p-3 px-4 flex items-center gap-3 w-full sm:w-auto">
          <span className="text-2xl">{profile.avatar}</span>
          <div>
            <div className="text-xs text-indigo-500 font-bold">ชื่อในเกมของคุณ</div>
            <div className="text-sm font-black text-slate-800">{profile.name}</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1 mb-8 max-w-md">
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('list');
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'list'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Users className="w-4 h-4" />
          เพื่อน ({friends.length})
        </button>

        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('search');
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'search'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Search className="w-4 h-4" />
          ค้นหาเพื่อน
        </button>

        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('requests');
          }}
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 relative cursor-pointer ${
            activeTab === 'requests'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          คำขอ
          {totalNotifications > 0 && (
            <span className="w-5 h-5 bg-pink-500 text-white rounded-full text-[10px] font-black flex items-center justify-center">
              {totalNotifications}
            </span>
          )}
        </button>
      </div>

      {/* Tab Contents */}
      <AnimatePresence mode="wait">
        {/* TAB 1: FRIENDS LIST */}
        {activeTab === 'list' && (
          <motion.div
            key="list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {friends.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center shadow-xs">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-3xl flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-slate-800 mb-2">ยังไม่มีเพื่อนในรายชื่อ</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto mb-6">
                  ลองค้นหาชื่อเพื่อนหรือส่งคำขอเพื่อเพิ่มเพื่อนคนแรกของคุณ แล้วเริ่มชวนเล่นเกมด้วยกัน!
                </p>
                <Button onClick={() => setActiveTab('search')} className="rounded-2xl">
                  <UserPlus className="w-4 h-4 mr-2" /> ค้นหาและเพิ่มเพื่อน
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {friends.map((friend) => (
                  <div
                    key={friend.userId || friend.name}
                    className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-indigo-100 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <span className="text-3xl p-2 bg-slate-50 rounded-2xl block border border-slate-100">
                            {friend.avatar || '🐼'}
                          </span>
                          <span
                            className={`w-3.5 h-3.5 rounded-full absolute -bottom-1 -right-1 border-2 border-white ${
                              friend.status === 'online'
                                ? 'bg-emerald-500'
                                : friend.status === 'in_game'
                                ? 'bg-indigo-500'
                                : 'bg-slate-400'
                            }`}
                          />
                        </div>
                        <div>
                          <div className="text-base font-black text-slate-900 flex items-center gap-1.5">
                            {friend.name}
                            <span className="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-700 font-bold rounded-md border border-amber-100">
                              Lv.{friend.level || 1}
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-slate-400 flex items-center gap-1 mt-0.5">
                            {friend.status === 'online' && <span className="text-emerald-600 font-bold">🟢 ออนไลน์</span>}
                            {friend.status === 'in_game' && <span className="text-indigo-600 font-bold">🔵 กำลังเล่นเกม</span>}
                            {friend.status === 'in_lobby' && <span className="text-amber-600 font-bold">🟡 อยู่ในห้องรอ</span>}
                            {friend.status === 'offline' && <span>⚫ ออฟไลน์</span>}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRemoveFriend(friend.name)}
                        className="text-slate-300 hover:text-rose-500 p-2 rounded-xl transition-colors cursor-pointer"
                        title="ลบเพื่อน"
                      >
                        <UserX className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-50">
                      <button
                        onClick={() => handleInviteToParty(friend)}
                        disabled={isInviting[`party_${friend.userId}`]}
                        className="flex-1 py-2.5 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isInviting[`party_${friend.userId}`] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" />
                        )}
                        ชวนเข้าปาร์ตี้
                      </button>
                      <button
                        onClick={() => handleOpenPlayInviteModal(friend)}
                        disabled={isInviting[`play_${friend.userId}`]}
                        className="flex-1 py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {isInviting[`play_${friend.userId}`] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Gamepad2 className="w-3.5 h-3.5" />
                        )}
                        ชวนเล่น
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: SEARCH & ADD FRIEND */}
        {activeTab === 'search' && (
          <motion.div
            key="search"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Search Input Box */}
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
              <label className="block text-sm font-black text-slate-800 mb-2">
                🔍 ค้นหาผู้ใช้ DuoPlay
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (!e.target.value.trim()) {
                        setSearchResult(null);
                        setHasSearched(false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim()) {
                        handleSearch(searchQuery);
                      }
                    }}
                    placeholder="พิมพ์ชื่อของผู้เล่น เช่น Player_Bob..."
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>
                <Button
                  onClick={() => handleSearch(searchQuery)}
                  disabled={!searchQuery.trim() || isSearching}
                  className="rounded-2xl px-6 font-black cursor-pointer"
                >
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
                  ) : (
                    <Search className="w-4 h-4 mr-1.5" />
                  )}
                  ค้นหา
                </Button>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-2">
                ระบบจะค้นหาผู้เล่นที่มีบัญชีอยู่ใน DuoPlay เท่านั้น
              </p>
            </div>

            {/* User Not Found State */}
            {hasSearched && !searchResult && (
              <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center shadow-xs">
                <div className="w-12 h-12 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                  <UserX className="w-6 h-6" />
                </div>
                <h4 className="text-base font-black text-slate-800 mb-1">ไม่พบผู้ใช้</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  ไม่พบบัญชีผู้เล่น &ldquo;{searchQuery}&rdquo; ในระบบ DuoPlay กรุณาตรวจสอบชื่อและลองใหม่อีกครั้ง
                </p>
              </div>
            )}

            {/* Real User Found Card */}
            {searchResult && (
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">
                  ผลการค้นหา
                </h4>
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2 bg-white rounded-xl shadow-xs border border-slate-100">
                      {searchResult.avatar || '🐼'}
                    </span>
                    <div>
                      <div className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                        {searchResult.name}
                        <span className="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-700 font-bold rounded-md border border-amber-100">
                          Lv.{searchResult.level || 1}
                        </span>
                      </div>
                      <div className="text-xs text-indigo-600 font-bold">ผู้ใช้ DuoPlay</div>
                    </div>
                  </div>

                  {friends.some((f) => f.userId === searchResult.userId || f.name.toLowerCase() === searchResult.name.toLowerCase()) ? (
                    <span className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-black flex items-center gap-1 border border-emerald-100">
                      <UserCheck className="w-4 h-4" /> เป็นเพื่อนแล้ว
                    </span>
                  ) : sentRequests[searchResult.userId] ? (
                    <span className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-black flex items-center gap-1 border border-indigo-100">
                      <Clock className="w-4 h-4" /> ส่งคำขอแล้ว
                    </span>
                  ) : (
                    <Button
                      onClick={() => handleSendRequest(searchResult)}
                      className="rounded-xl text-xs font-black cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4 mr-1" /> + เพิ่มเพื่อน
                    </Button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 3: FRIEND REQUESTS */}
        {activeTab === 'requests' && (
          <motion.div
            key="requests"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {requests.length === 0 ? (
              <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center shadow-xs">
                <div className="w-16 h-16 bg-pink-50 text-pink-500 rounded-3xl flex items-center justify-center mx-auto mb-4">
                  <UserPlus className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-slate-800 mb-1">ไม่มีคำขอเป็นเพื่อน</h3>
                <p className="text-sm text-slate-500">
                  เมื่อมีเพื่อนส่งคำขอมา จะแสดงรายการให้คุณยอมรับที่นี่
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-100 rounded-3xl p-5 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl p-2 bg-slate-50 rounded-2xl block border border-slate-100">
                        {req.fromAvatar || '🐱'}
                      </span>
                      <div>
                        <div className="text-base font-black text-slate-900 flex items-center gap-1.5">
                          {req.fromName}
                          <span className="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-700 font-bold rounded-md border border-amber-100">
                            Lv.{req.fromLevel || 1}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 font-medium">
                          ส่งคำขอเมื่อ {new Date(req.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleAcceptRequest(req)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4 mr-1" /> ยอมรับ
                      </Button>
                      <button
                        onClick={() => handleRejectRequest(req.id)}
                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                        title="ปฏิเสธ"
                      >
                        <UserX className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Selector Modal for Play Invite */}
      <GameSelectorModal
        isOpen={isGameSelectorOpen}
        onClose={() => {
          setIsGameSelectorOpen(false);
          setTargetFriendForPlay(null);
        }}
        onSelectGame={handleGameSelectedForPlay}
      />
    </div>
  );
}
