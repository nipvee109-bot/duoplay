import { profileService } from './profileService';
import { notificationService } from './notificationService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface FriendEntry {
  name: string;
  avatar: string;
  level: number;
  status: 'online' | 'in_game' | 'in_lobby' | 'offline';
  addedAt: number;
}

export interface FriendRequest {
  id: string;
  fromName: string;
  fromAvatar: string;
  fromLevel: number;
  toName: string;
  timestamp: number;
}

const FRIENDS_STORAGE_KEY = 'duoplay_friends_list';
const REQUESTS_STORAGE_KEY = 'duoplay_friend_requests';
let memoryFriends: FriendEntry[] = [];
let memoryRequests: FriendRequest[] = [];

export const friendService = {
  getFriends(): FriendEntry[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(FRIENDS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryFriends;
  },

  getFriendRequests(): FriendRequest[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
      }
    } catch {}
    return memoryRequests;
  },

  sendFriendRequest(targetPlayerName: string): boolean {
    const cleanName = targetPlayerName.trim();
    const profile = profileService.getProfile();

    if (!cleanName || cleanName === profile.name) {
      toast.error('ไม่สามารถส่งคำขอเป็นเพื่อนให้ตัวเองได้');
      return false;
    }

    const friends = this.getFriends();
    if (friends.some((f) => f.name.toLowerCase() === cleanName.toLowerCase())) {
      toast.error('คุณเป็นเพื่อนกับผู้เล่นนี้อยู่แล้ว');
      return false;
    }

    // Auto-add or mock request for guest mode
    const newFriend: FriendEntry = {
      name: cleanName,
      avatar: '🐼',
      level: 5,
      status: 'online',
      addedAt: Date.now(),
    };

    const updated = [newFriend, ...friends];
    memoryFriends = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {}

    sound.playSuccess();
    toast.success(`เพิ่ม "${cleanName}" เป็นเพื่อนแล้ว! 👥`);
    notificationService.addNotification({
      type: 'friend_request',
      title: 'เพื่อนใหม่',
      message: `คุณได้เชื่อมต่อกับ ${cleanName} แล้ว`,
      icon: '👥',
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_friends_updated', { detail: updated }));
    }
    return true;
  },

  removeFriend(name: string): void {
    const friends = this.getFriends();
    const updated = friends.filter((f) => f.name !== name);
    memoryFriends = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(updated));
      }
    } catch {}
    toast.success(`ลบเพื่อน "${name}" แล้ว`);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_friends_updated', { detail: updated }));
    }
  },
};
