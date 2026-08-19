import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, UserPlus, Search, Check, X, Shield, MessageCircle, Gamepad2, Sparkles, UserCheck, Clock, UserX } from 'lucide-react';
import { friendService, FriendEntry, FriendRequest } from '../services/friendService';
import { profileService, GuestProfile } from '../services/profileService';
import { partyService } from '../services/partyService';
import { analytics } from '../services/analyticsService';
import { sound } from '../utils/sound';
import { Button } from '../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export function Friends() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [friends, setFriends] = useState<FriendEntry[]>(() => friendService.getFriends());
  const [requests, setRequests] = useState<FriendRequest[]>(() => friendService.getFriendRequests());
  const [activeTab, setActiveTab] = useState<'list' | 'search' | 'requests'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [sentRequests, setSentRequests] = useState<Record<string, boolean>>({});

  useEffect(() => {
    analytics.track('PAGE_VIEW' as any, { page: 'friends' });

    const handleFriendsUpdate = (e: any) => {
      setFriends(e.detail || friendService.getFriends());
    };
    const handleRequestsUpdate = () => {
      setRequests(friendService.getFriendRequests());
    };

    window.addEventListener('duoplay_friends_updated', handleFriendsUpdate);
    window.addEventListener('duoplay_notifications_updated', handleRequestsUpdate);

    return () => {
      window.removeEventListener('duoplay_friends_updated', handleFriendsUpdate);
      window.removeEventListener('duoplay_notifications_updated', handleRequestsUpdate);
    };
  }, []);

  const handleSendRequest = (name: string) => {
    if (!name.trim()) return;
    const cleanName = name.trim();

    if (cleanName.toLowerCase() === profile.name.toLowerCase()) {
      toast.error('ไม่สามารถส่งคำขอเป็นเพื่อนให้ตัวเองได้');
      return;
    }

    if (friends.some((f) => f.name.toLowerCase() === cleanName.toLowerCase())) {
      toast.error('คุณเป็นเพื่อนกับผู้เล่นนี้อยู่แล้ว');
      return;
    }

    const success = friendService.sendFriendRequest(cleanName);
    if (success) {
      setSentRequests((prev) => ({ ...prev, [cleanName]: true }));
      analytics.track('FRIEND_REQUEST_SENT' as any, { targetPlayerName: cleanName });
    }
  };

  const handleAcceptRequest = (req: FriendRequest) => {
    sound.playSuccess();
    friendService.sendFriendRequest(req.fromName);
    const updated = requests.filter((r) => r.id !== req.id);
    setRequests(updated);
    toast.success(`ยอมรับคำขอจาก ${req.fromName} เรียบร้อยแล้ว! 🎉`);
    analytics.track('FRIEND_REQUEST_ACCEPTED' as any, { fromName: req.fromName });
  };

  const handleRejectRequest = (reqId: string) => {
    sound.playClick();
    const updated = requests.filter((r) => r.id !== reqId);
    setRequests(updated);
    toast.success('ปฏิเสธคำขอเรียบร้อยแล้ว');
  };

  const handleRemoveFriend = (name: string) => {
    if (window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบ "${name}" ออกจากรายชื่อเพื่อน?`)) {
      friendService.removeFriend(name);
      setFriends(friendService.getFriends());
      sound.playClick();
    }
  };

  const handleInviteToParty = (friendName: string) => {
    sound.playClick();
    const party = partyService.getCurrentParty() || partyService.createParty();
    toast.success(`ส่งคำเชิญเข้าปาร์ตี้ ${party.partyCode} ให้ ${friendName} แล้ว! 💌`);
    analytics.track('PARTY_INVITE_SENT' as any, { friendName, partyCode: party.partyCode });
  };

  const handleInviteToRoom = (friendName: string) => {
    sound.playClick();
    navigate('/create');
    toast.success(`เลือกเกมเพื่อสร้างห้องและชวน ${friendName} เล่นกัน! 🎮`);
  };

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
            เชื่อมต่อกับเพื่อน ดูสถานะออนไลน์ และชวนเข้าปาร์ตี้เล่นเกมด้วยกัน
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
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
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
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 ${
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
          className={`flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-2 relative ${
            activeTab === 'requests'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          คำขอ
          {requests.length > 0 && (
            <span className="w-5 h-5 bg-pink-500 text-white rounded-full text-[10px] font-black flex items-center justify-center">
              {requests.length}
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
                  ลองค้นหาชื่อเพื่อนหรือส่งคำขอเพื่อเพิ่มเพื่อนคนแรกของคุณ แล้วเริ่มเล่นเกมด้วยกัน!
                </p>
                <Button onClick={() => setActiveTab('search')} className="rounded-2xl">
                  <UserPlus className="w-4 h-4 mr-2" /> ค้นหาและเพิ่มเพื่อน
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {friends.map((friend) => (
                  <div
                    key={friend.name}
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
                        className="text-slate-300 hover:text-rose-500 p-2 rounded-xl transition-colors"
                        title="ลบเพื่อน"
                      >
                        <UserX className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-50">
                      <button
                        onClick={() => handleInviteToParty(friend.name)}
                        className="flex-1 py-2 px-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> ชวนเข้าปาร์ตี้
                      </button>
                      <button
                        onClick={() => handleInviteToRoom(friend.name)}
                        className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-black transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Gamepad2 className="w-3.5 h-3.5" /> ชวนเล่นเกม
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
                🔍 ค้นหาและส่งคำขอเป็นเพื่อน
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && searchQuery.trim()) {
                        handleSendRequest(searchQuery);
                      }
                    }}
                    placeholder="พิมพ์ชื่อของผู้เล่น เช่น เพื่อนสนิท, Ploy..."
                    className="w-full pl-11 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 focus:outline-hidden focus:border-indigo-500 focus:bg-white transition-all"
                  />
                </div>
                <Button
                  onClick={() => handleSendRequest(searchQuery)}
                  disabled={!searchQuery.trim()}
                  className="rounded-2xl px-6 font-black"
                >
                  <UserPlus className="w-4 h-4 mr-1.5" /> เพิ่มเพื่อน
                </Button>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-2">
                พิมพ์ชื่อผู้เล่นเพื่อส่งคำขอเป็นเพื่อนทันที
              </p>
            </div>

            {/* Quick Suggestions / Result */}
            {searchQuery.trim() && (
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs">
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">
                  ผลการค้นหา
                </h4>
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2 bg-white rounded-xl shadow-xs border border-slate-100">
                      🎮
                    </span>
                    <div>
                      <div className="text-sm font-black text-slate-900">{searchQuery}</div>
                      <div className="text-xs text-slate-500 font-medium">พร้อมรับคำขอเป็นเพื่อน</div>
                    </div>
                  </div>

                  {friends.some((f) => f.name.toLowerCase() === searchQuery.trim().toLowerCase()) ? (
                    <span className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-black flex items-center gap-1 border border-emerald-100">
                      <UserCheck className="w-4 h-4" /> เป็นเพื่อนแล้ว
                    </span>
                  ) : sentRequests[searchQuery.trim()] ? (
                    <span className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-black flex items-center gap-1 border border-indigo-100">
                      <Clock className="w-4 h-4" /> ส่งคำขอแล้ว
                    </span>
                  ) : (
                    <Button
                      onClick={() => handleSendRequest(searchQuery)}
                      className="rounded-xl text-xs font-black"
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
                <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-3xl flex items-center justify-center mx-auto mb-4">
                  <UserPlus className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-slate-800 mb-2">ไม่มีคำขอเป็นเพื่อนใหม่</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  เมื่อมีผู้เล่นส่งคำขอเป็นเพื่อนมา คุณจะสามารถกดตอบรับหรือปฏิเสธได้ที่นี่
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white border border-slate-100 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-3xl p-2 bg-slate-50 rounded-xl border border-slate-100">
                        {req.fromAvatar || '🐱'}
                      </span>
                      <div>
                        <div className="text-sm font-black text-slate-900">{req.fromName}</div>
                        <div className="text-xs text-slate-500 font-medium">ต้องการเป็นเพื่อนกับคุณ</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAcceptRequest(req)}
                        className="p-2 px-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black transition-colors flex items-center gap-1 shadow-xs"
                      >
                        <Check className="w-4 h-4" /> ยอมรับ
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req.id)}
                        className="p-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-black transition-colors flex items-center gap-1"
                      >
                        <X className="w-4 h-4" /> ปฏิเสธ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
