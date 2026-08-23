import { profileService } from './profileService';
import { notificationService } from './notificationService';
import { analytics } from './analyticsService';
import { getSharedFirebase, cleanFirebasePayload } from './firebaseClient';
import { getCanonicalUserId, sanitizeFirebaseKey } from '../utils/identity';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';

export interface DuoPlayInvite {
  inviteId: string;
  type: 'party' | 'play';
  fromUserId: string;
  fromName: string;
  fromAvatar?: string;
  toUserId: string;
  toName: string;
  roomId?: string;
  roomCode?: string;
  gameId?: string;
  gameName?: string;
  createdAt: number;
  expiresAt: number;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
}

const INVITES_STORAGE_KEY_PREFIX = 'duoplay_incoming_invites_';
let memoryInvitesByTargetKey: Record<string, DuoPlayInvite[]> = {};
let memorySentInvites: Record<string, number> = {};

export function filterFreshInvites(invites: DuoPlayInvite[]): DuoPlayInvite[] {
  const now = Date.now();
  if (!Array.isArray(invites)) return [];
  return invites.filter((inv) => {
    if (!inv || !inv.inviteId || !inv.fromUserId || !inv.toUserId) return false;
    if (inv.status !== 'pending') return false;
    return inv.expiresAt > now;
  }).sort((a, b) => b.createdAt - a.createdAt);
}

export const inviteService = {
  getIncomingInvites(userIdOrName?: string): DuoPlayInvite[] {
    const profile = profileService.getProfile();
    const canonicalUserId = getCanonicalUserId(userIdOrName || profile.userId || profile.name || '');
    const firebaseKey = sanitizeFirebaseKey(canonicalUserId);
    if (!firebaseKey) return [];

    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(`${INVITES_STORAGE_KEY_PREFIX}${firebaseKey}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          return filterFreshInvites(parsed);
        }
      }
    } catch {}
    return filterFreshInvites(memoryInvitesByTargetKey[firebaseKey] || []);
  },

  async fetchRemoteInvites(userIdOrName?: string): Promise<DuoPlayInvite[]> {
    const profile = profileService.getProfile();
    const canonicalUserId = getCanonicalUserId(userIdOrName || profile.userId || profile.name || '');
    const firebaseKey = sanitizeFirebaseKey(canonicalUserId);
    if (!firebaseKey) return this.getIncomingInvites();

    try {
      const fb = getSharedFirebase();
      if (fb) {
        const snapshot = await fb.get(fb.ref(fb.db, `friendInvites/${firebaseKey}`));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: DuoPlayInvite[] = Object.values(data);
          const fresh = filterFreshInvites(list);
          memoryInvitesByTargetKey[firebaseKey] = fresh;
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(`${INVITES_STORAGE_KEY_PREFIX}${firebaseKey}`, JSON.stringify(fresh));
            }
          } catch {}
          return fresh;
        } else {
          memoryInvitesByTargetKey[firebaseKey] = [];
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(`${INVITES_STORAGE_KEY_PREFIX}${firebaseKey}`, JSON.stringify([]));
            }
          } catch {}
          return [];
        }
      }
    } catch (err) {
      console.warn('[INVITE] fetchRemoteInvites error:', err);
    }
    return this.getIncomingInvites(canonicalUserId);
  },

  subscribeInvites(userIdOrName: string, callback: (invites: DuoPlayInvite[]) => void): () => void {
    const canonicalUserId = getCanonicalUserId(userIdOrName);
    const targetFirebaseKey = sanitizeFirebaseKey(canonicalUserId);
    if (!targetFirebaseKey) return () => {};

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[INVITE][SUBSCRIBE_PATH] canonicalUserId=${canonicalUserId} firebaseTargetKey=${targetFirebaseKey} path=friendInvites/${targetFirebaseKey}`);
    }

    const fb = getSharedFirebase();
    if (!fb) {
      // Offline fallback
      callback(this.getIncomingInvites(canonicalUserId));
      return () => {};
    }

    const invitesRef = fb.ref(fb.db, `friendInvites/${targetFirebaseKey}`);
    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list: DuoPlayInvite[] = Object.values(data);
        const fresh = filterFreshInvites(list);
        memoryInvitesByTargetKey[targetFirebaseKey] = fresh;
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(`${INVITES_STORAGE_KEY_PREFIX}${targetFirebaseKey}`, JSON.stringify(fresh));
          }
        } catch {}

        if (process.env.NODE_ENV !== 'production') {
          console.log(`[INVITE][6][FIREBASE_RECEIVE] userId=${targetFirebaseKey} count=${fresh.length}`);
          fresh.forEach((inv) => {
            console.log(`[INVITE][6][FIREBASE_RECEIVE] type=${inv.type} inviteId=${inv.inviteId} from=${inv.fromUserId} to=${inv.toUserId} roomCode=${inv.roomCode} gameId=${inv.gameId}`);
          });
        }

        callback(fresh);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('duoplay_invites_updated', { detail: fresh }));
        }
      } else {
        memoryInvitesByTargetKey[targetFirebaseKey] = [];
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(`${INVITES_STORAGE_KEY_PREFIX}${targetFirebaseKey}`, JSON.stringify([]));
          }
        } catch {}
        callback([]);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('duoplay_invites_updated', { detail: [] }));
        }
      }
    };

    fb.onValue(invitesRef, listener);
    return () => {
      try {
        fb.off(invitesRef, 'value', listener);
      } catch {}
    };
  },

  async sendInvite(params: {
    type: 'party' | 'play';
    toUser: { userId: string; name: string };
    roomId?: string;
    roomCode?: string;
    gameId?: string;
    gameName?: string;
  }): Promise<{ success: boolean; invite?: DuoPlayInvite; error?: string }> {
    const profile = profileService.getProfile();
    const fromName = (profile.name || 'ผู้เล่น').trim();
    const canonicalFrom = getCanonicalUserId(profile.userId || fromName);
    const canonicalTo = getCanonicalUserId(params.toUser?.userId || params.toUser?.name || '');
    const targetFirebaseKey = sanitizeFirebaseKey(canonicalTo);
    const senderFirebaseKey = sanitizeFirebaseKey(canonicalFrom);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[INVITE][IDENTITY] canonicalFrom=${canonicalFrom} canonicalTo=${canonicalTo} firebaseTargetKey=${targetFirebaseKey}`);
    }

    if (!canonicalTo || !targetFirebaseKey) {
      return { success: false, error: 'INVALID_USER' };
    }

    if (targetFirebaseKey === senderFirebaseKey) {
      toast.error('ไม่สามารถส่งคำเชิญให้ตัวเองได้');
      return { success: false, error: 'SELF_INVITE' };
    }

    if (params.type === 'play' && (!params.gameId || !params.gameId.trim())) {
      toast.error('กรุณาระบุเกมที่ต้องการชวนเล่น');
      return { success: false, error: 'MISSING_GAME_ID' };
    }

    // Duplicate prevention: check active sent invite cache
    const duplicateKey = `${senderFirebaseKey}_${targetFirebaseKey}_${params.type}_${params.roomCode || ''}`;
    const lastSent = memorySentInvites[duplicateKey];
    if (lastSent && Date.now() - lastSent < 60000) {
      toast.error('คุณส่งคำเชิญนี้ไปแล้ว กรุณารอสักครู่');
      return { success: false, error: 'DUPLICATE_INVITE' };
    }

    const inviteId = `inv_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000; // 5 minutes expiration

    const invite: DuoPlayInvite = {
      inviteId,
      type: params.type,
      fromUserId: canonicalFrom,
      fromName: fromName,
      fromAvatar: profile.avatar || '🐱',
      toUserId: canonicalTo,
      toName: params.toUser.name || canonicalTo,
      roomId: params.roomId,
      roomCode: params.roomCode,
      gameId: params.gameId,
      gameName: params.gameName,
      createdAt: now,
      expiresAt,
      status: 'pending',
    };

    console.log(`[INVITE_TARGET]
targetPlayerId=${canonicalTo}
targetPlayerName=${params.toUser.name || canonicalTo}
roomId=${params.roomId || params.roomCode || 'none'}`);

    console.log(`[INVITE_WRITE]
targetPlayerId=${canonicalTo}
targetPlayerName=${params.toUser.name || canonicalTo}
path=friendInvites/${targetFirebaseKey}/${inviteId}
payload=${JSON.stringify(invite)}`);

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[INVITE][PATH] senderCanonical=${canonicalFrom} targetCanonical=${canonicalTo} targetFirebaseKey=${targetFirebaseKey} path=friendInvites/${targetFirebaseKey}/${inviteId}`);
    }

    // Store in memory cache
    memorySentInvites[duplicateKey] = now;
    const currentTargetList = memoryInvitesByTargetKey[targetFirebaseKey] || [];
    memoryInvitesByTargetKey[targetFirebaseKey] = [invite, ...currentTargetList.filter((i) => i.inviteId !== inviteId)];
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(`${INVITES_STORAGE_KEY_PREFIX}${targetFirebaseKey}`, JSON.stringify(memoryInvitesByTargetKey[targetFirebaseKey]));
      }
    } catch {}

    // Send to Firebase with clean payload to avoid 'undefined' field errors
    try {
      const fb = getSharedFirebase();
      if (fb) {
        const cleanPayload = cleanFirebasePayload(invite);
        await fb.set(fb.ref(fb.db, `friendInvites/${targetFirebaseKey}/${inviteId}`), cleanPayload);
        if (process.env.NODE_ENV !== 'production') {
          console.log(`[INVITE][4][FIREBASE_WRITE] path=friendInvites/${targetFirebaseKey}/${inviteId} success=true`);
        }
      }
    } catch (err) {
      console.error('[INVITE][4][FIREBASE_WRITE] error:', err);
    }

    sound.playSuccess();
    if (params.type === 'party') {
      toast.success(`ส่งคำเชิญเข้าปาร์ตี้ให้ "${params.toUser.name || canonicalTo}" แล้ว! 💌`);
    } else {
      toast.success(`ส่งคำเชิญเล่น "${params.gameName || 'เกม'}" ให้ "${params.toUser.name || canonicalTo}" แล้ว! 🎮`);
    }

    analytics.track('FRIEND_INVITE_SENT' as any, {
      type: params.type,
      toUserId: canonicalTo,
      gameId: params.gameId,
      roomCode: params.roomCode,
    });

    notificationService.addNotification({
      type: 'invite',
      title: params.type === 'party' ? 'ส่งคำเชิญปาร์ตี้' : 'ส่งคำเชิญเล่นเกม',
      message: `ส่งคำเชิญให้ ${params.toUser.name || canonicalTo} แล้ว`,
      icon: params.type === 'party' ? '💌' : '🎮',
    });

    return { success: true, invite };
  },

  async acceptInvite(invite: DuoPlayInvite): Promise<{ success: boolean; error?: string }> {
    if (invite.expiresAt <= Date.now()) {
      toast.error('คำเชิญนี้หมดอายุแล้ว');
      await this.cleanupInvite(invite);
      return { success: false, error: 'EXPIRED' };
    }

    // Clean up in Firebase
    await this.cleanupInvite(invite);

    sound.playSuccess();
    toast.success(`ยอมรับคำเชิญจาก "${invite.fromName}" เรียบร้อยแล้ว! 🎉`);
    return { success: true };
  },

  async declineInvite(invite: DuoPlayInvite): Promise<void> {
    await this.cleanupInvite(invite);
    sound.playClick();
    toast.success('ปฏิเสธคำเชิญแล้ว');
  },

  async cleanupInvite(invite: DuoPlayInvite): Promise<void> {
    const profile = profileService.getProfile();
    const canonicalUserId = getCanonicalUserId(profile.userId || profile.name || '');
    const myFirebaseKey = sanitizeFirebaseKey(canonicalUserId);
    const targetFirebaseKey = sanitizeFirebaseKey(invite.toUserId || canonicalUserId);

    // Remove from local memory for both target and active user keys
    for (const key of [targetFirebaseKey, myFirebaseKey]) {
      if (!key) continue;
      const currentList = memoryInvitesByTargetKey[key] || [];
      memoryInvitesByTargetKey[key] = currentList.filter((i) => i.inviteId !== invite.inviteId);
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(`${INVITES_STORAGE_KEY_PREFIX}${key}`, JSON.stringify(memoryInvitesByTargetKey[key]));
        }
      } catch {}
    }

    // Remove from Firebase under target key
    try {
      const fb = getSharedFirebase();
      if (fb && targetFirebaseKey) {
        await fb.remove(fb.ref(fb.db, `friendInvites/${targetFirebaseKey}/${invite.inviteId}`));
      }
    } catch (err) {
      console.warn('[INVITE] cleanupInvite error:', err);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_invites_updated', { detail: memoryInvitesByTargetKey[targetFirebaseKey] || [] }));
    }
  },
};
