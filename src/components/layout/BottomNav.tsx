import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Gamepad2, Users, User, Wrench, Globe, Trophy, ShoppingBag } from 'lucide-react';
import { profileService, GuestProfile } from '../../services/profileService';
import { ProfileModal } from '../profile/ProfileModal';
import { sound } from '../../utils/sound';

import { friendService } from '../../services/friendService';
import { inviteService } from '../../services/inviteService';

export function BottomNav() {
  const location = useLocation();
  const [profile, setProfile] = useState<GuestProfile>(() => profileService.getProfile());
  const [friendRequestsCount, setFriendRequestsCount] = useState(
    () => friendService.getFriendRequests().length + inviteService.getIncomingInvites().length
  );
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  useEffect(() => {
    const handleProfileUpdate = () => {
      setProfile(profileService.getProfile());
    };
    const handleRequestsUpdate = () => {
      setFriendRequestsCount(
        friendService.getFriendRequests().length + inviteService.getIncomingInvites().length
      );
    };

    window.addEventListener('duoplay_profile_updated', handleProfileUpdate);
    window.addEventListener('duoplay_notifications_updated', handleRequestsUpdate);
    window.addEventListener('duoplay_invites_updated', handleRequestsUpdate);

    return () => {
      window.removeEventListener('duoplay_profile_updated', handleProfileUpdate);
      window.removeEventListener('duoplay_notifications_updated', handleRequestsUpdate);
      window.removeEventListener('duoplay_invites_updated', handleRequestsUpdate);
    };
  }, []);

  // Hide bottom nav on game screens to save space
  if (location.pathname.includes('/game/') || location.pathname.includes('/lobby')) {
    return null;
  }

  const links = [
    { to: '/', icon: Home, label: 'หน้าแรก' },
    { to: '/games', icon: Gamepad2, label: 'คลังเกม' },
    { to: '/friends', icon: Users, label: 'เพื่อน', badge: friendRequestsCount },
    { to: '/rooms', icon: Globe, label: 'ห้องสด' },
  ];

  return (
    <>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 pb-safe z-40 shadow-lg">
        <div className="flex items-center justify-around h-16 px-1">
          {links.map(({ to, icon: Icon, label, badge }) => {
            const isActive = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center w-full h-full gap-0.5 transition-colors relative ${
                  isActive ? 'text-indigo-600 font-bold' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'fill-indigo-50' : ''}`} />
                  {badge && badge > 0 ? (
                    <span className="w-3.5 h-3.5 bg-pink-500 text-white rounded-full text-[9px] font-black absolute -top-1 -right-2 flex items-center justify-center">
                      {badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] font-medium">{label}</span>
              </Link>
            );
          })}

          {/* Profile Tab in BottomNav */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setIsProfileOpen(true);
            }}
            className="flex flex-col items-center justify-center w-full h-full gap-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer"
          >
            <span className="text-lg leading-none">{profile.avatar}</span>
            <span className="text-[10px] font-medium">โปรไฟล์</span>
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
