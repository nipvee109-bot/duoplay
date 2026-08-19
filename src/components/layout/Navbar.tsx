import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gamepad2, User, Sparkles, Volume2, VolumeX, Globe, Trophy, ShoppingBag, Calendar, Users } from 'lucide-react';
import { profileService, GuestProfile } from '../../services/profileService';
import { economyService } from '../../services/economyService';
import { friendService } from '../../services/friendService';
import { ProfileModal } from '../profile/ProfileModal';
import { sound } from '../../utils/sound';

export function Navbar() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [coins, setCoins] = useState(() => economyService.getBalance());
  const [friendRequestsCount, setFriendRequestsCount] = useState(() => friendService.getFriendRequests().length);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(() => sound.enabled);

  useEffect(() => {
    const handleProfileUpdate = () => setProfile(profileService.getProfile());
    const handleCoinUpdate = () => setCoins(economyService.getBalance());
    const handleRequestsUpdate = () => setFriendRequestsCount(friendService.getFriendRequests().length);

    window.addEventListener('duoplay_profile_updated', handleProfileUpdate);
    window.addEventListener('duoplay_coins_updated', handleCoinUpdate);
    window.addEventListener('duoplay_notifications_updated', handleRequestsUpdate);

    return () => {
      window.removeEventListener('duoplay_profile_updated', handleProfileUpdate);
      window.removeEventListener('duoplay_coins_updated', handleCoinUpdate);
      window.removeEventListener('duoplay_notifications_updated', handleRequestsUpdate);
    };
  }, []);

  const levelInfo = profileService.getLevelInfo(profile);

  return (
    <>
      <nav className="hidden md:flex items-center justify-between h-16 px-8 bg-white border-b border-slate-100 sticky top-0 z-40">
        <Link to="/" className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 transition-colors">
          <Gamepad2 className="w-8 h-8" />
          <span className="text-xl font-black tracking-tight">DuoPlay</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link
            to="/games"
            className={`text-sm font-bold transition-colors ${
              location.pathname === '/games' ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            คลังเกม
          </Link>

          <Link
            to="/friends"
            className={`text-sm font-bold transition-colors flex items-center gap-1.5 relative ${
              location.pathname === '/friends' ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4 text-pink-500" /> เพื่อน
            {friendRequestsCount > 0 && (
              <span className="w-4 h-4 bg-pink-500 text-white rounded-full text-[10px] font-black flex items-center justify-center -ml-0.5">
                {friendRequestsCount}
              </span>
            )}
          </Link>

          <Link
            to="/rooms"
            className={`text-sm font-bold transition-colors flex items-center gap-1 ${
              location.pathname === '/rooms' ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="w-4 h-4 text-indigo-500" /> ห้องสาธารณะ
          </Link>

          <Link
            to="/leaderboard"
            className={`text-sm font-bold transition-colors flex items-center gap-1 ${
              location.pathname === '/leaderboard' ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-500" /> อันดับโลก
          </Link>

          <Link
            to="/shop"
            className={`text-sm font-bold transition-colors flex items-center gap-1 ${
              location.pathname === '/shop' ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShoppingBag className="w-4 h-4 text-purple-500" /> ร้านค้า
          </Link>

          <Link
            to="/events"
            className={`text-sm font-bold transition-colors flex items-center gap-1 ${
              location.pathname.startsWith('/events') ? 'text-indigo-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-4 h-4 text-rose-500" /> กิจกรรม
          </Link>

          {/* Coin Badge */}
          <Link
            to="/shop"
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-black text-amber-700 hover:bg-amber-100 transition-colors"
          >
            <span>🪙</span> {coins}
          </Link>

          {isHome && (
            <Link
              to="/create"
              className="bg-indigo-600 text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm hover:shadow"
            >
              สร้างห้อง
            </Link>
          )}

          {/* Sound Toggle */}
          <button
            onClick={() => {
              const newState = sound.toggle();
              setIsSoundOn(newState);
            }}
            className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            title={isSoundOn ? 'ปิดเสียง' : 'เปิดเสียง'}
          >
            {isSoundOn ? <Volume2 className="w-4 h-4 text-indigo-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          {/* Profile Button */}
          <button
            onClick={() => {
              sound.playClick();
              setIsProfileOpen(true);
            }}
            className="flex items-center gap-2 pl-2 pr-3.5 py-1.5 bg-slate-50 hover:bg-slate-100 rounded-full border border-slate-200/80 transition-all cursor-pointer group"
          >
            <span className="text-xl select-none group-hover:scale-110 transition-transform">
              {profile.avatar}
            </span>
            <div className="flex flex-col text-left">
              <span className="text-xs font-bold text-slate-700 group-hover:text-indigo-600 leading-tight">
                {profile.name}
              </span>
              <span className="text-[10px] text-indigo-500 font-bold leading-none">
                {levelInfo.icon} Lv.{levelInfo.level}
              </span>
            </div>
          </button>
        </div>
      </nav>

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />
    </>
  );
}
