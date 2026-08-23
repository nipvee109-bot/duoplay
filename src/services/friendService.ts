import { profileService, GuestProfile } from './profileService';
import { notificationService } from './notificationService';
import { sound } from '../utils/sound';
import toast from 'react-hot-toast';
import { getSharedFirebase, cleanFirebasePayload } from './firebaseClient';
import { getCanonicalUserId, sanitizeFirebaseKey, sanitizeKey } from '../utils/identity';

export { getCanonicalUserId, sanitizeFirebaseKey, sanitizeKey };

export interface DuoUser {
  userId: string;
  name: string;
  avatar: string;
  level: number;
  updatedAt: number;
}

export interface FriendEntry {
  userId: string;
  name: string;
  avatar: string;
  level: number;
  status: 'online' | 'in_game' | 'in_lobby' | 'offline';
  addedAt: number;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  fromName: string;
  fromAvatar: string;
  fromLevel: number;
  toUserId: string;
  toName: string;
  timestamp: number;
}

const FRIENDS_STORAGE_KEY = 'duoplay_friends_list';
const REQUESTS_STORAGE_KEY = 'duoplay_friend_requests';
const REGISTERED_USERS_KEY = 'duoplay_registered_users';

let memoryFriends: FriendEntry[] = [];
let memoryRequests: FriendRequest[] = [];
let memoryRegisteredUsers: Record<string, DuoUser> = {};
let memorySentRequests: Record<string, boolean> = {};

function getFirebaseClient() {
  return getSharedFirebase();
}

export const friendService = {
  // ─── USER REGISTRY ──────────────────────────────────────────────────
  async registerUser(profile?: GuestProfile): Promise<DuoUser> {
    const myProfile = profile || profileService.getProfile();
    const name = (myProfile.name || 'ผู้เล่นใหม่').trim();
    const userId = getCanonicalUserId(myProfile.userId || name);
    const userFirebaseKey = sanitizeFirebaseKey(userId);
    const nameFirebaseKey = sanitizeFirebaseKey(name);
    const levelInfo = profileService.getLevelInfo(myProfile);

    const duoUser: DuoUser = {
      userId,
      name,
      avatar: myProfile.avatar || '🐱',
      level: levelInfo.level || 1,
      updatedAt: Date.now(),
    };

    // Save in local cache
    memoryRegisteredUsers[userFirebaseKey] = duoUser;
    if (nameFirebaseKey) {
      memoryRegisteredUsers[nameFirebaseKey] = duoUser;
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = JSON.parse(localStorage.getItem(REGISTERED_USERS_KEY) || '{}');
        stored[userFirebaseKey] = duoUser;
        if (nameFirebaseKey) {
          stored[nameFirebaseKey] = duoUser;
        }
        localStorage.setItem(REGISTERED_USERS_KEY, JSON.stringify(stored));
      }
    } catch {}

    // Save to Firebase users registry across both user ID and name key
    try {
      const fb = getFirebaseClient();
      if (fb) {
        console.log(`[PROFILE_UPDATE]
userId=${userId}
oldName=${memoryRegisteredUsers[userFirebaseKey]?.name || 'none'}
newName=${name}`);

        console.log(`[PROFILE_UPDATE_WRITE]
path=users/${userFirebaseKey}
value=${name}`);

        await Promise.all([
          fb.set(fb.ref(fb.db, `users/${userFirebaseKey}`), cleanFirebasePayload(duoUser)),
          nameFirebaseKey && nameFirebaseKey !== userFirebaseKey ? fb.set(fb.ref(fb.db, `users/${nameFirebaseKey}`), cleanFirebasePayload(duoUser)) : Promise.resolve(),
        ]);

        const verifySnap = await fb.get(fb.ref(fb.db, `users/${userFirebaseKey}`));
        console.log(`[PROFILE_VERIFY]
userId=${userId}
path=users/${userFirebaseKey}
firebaseName=${verifySnap.exists() ? verifySnap.val()?.name : 'none'}`);
      }
    } catch (err) {
      console.warn('Register user Firebase error:', err);
    }

    return duoUser;
  },

  async searchUser(query: string): Promise<DuoUser | null> {
    const cleanQuery = (query || '').trim();
    if (!cleanQuery) return null;

    const myProfile = profileService.getProfile();
    const myCanonicalId = getCanonicalUserId(myProfile.userId || myProfile.name || '');
    const searchCanonicalId = getCanonicalUserId(cleanQuery);
    const searchFirebaseKey = sanitizeFirebaseKey(searchCanonicalId);
    const myFirebaseKey = sanitizeFirebaseKey(myCanonicalId);
    const myNameKey = sanitizeFirebaseKey(myProfile.name || '');

    // Prevent searching for oneself
    if (searchFirebaseKey === myFirebaseKey || searchFirebaseKey === myNameKey) {
      return null;
    }

    // 1. Search in Firebase `users/${searchFirebaseKey}`
    try {
      const fb = getFirebaseClient();
      if (fb) {
        const snapshot = await fb.get(fb.ref(fb.db, `users/${searchFirebaseKey}`));
        if (snapshot.exists()) {
          const val = snapshot.val();
          if (val && val.name) {
            return {
              userId: getCanonicalUserId(val.userId || val.name || searchCanonicalId),
              name: val.name,
              avatar: val.avatar || '🐱',
              level: val.level || 1,
              updatedAt: val.updatedAt || Date.now(),
            };
          }
        }

        // 3. Check fallback `presence/${searchFirebaseKey}`
        const pSnap = await fb.get(fb.ref(fb.db, `presence/${searchFirebaseKey}`));
        if (pSnap.exists()) {
          const pVal = pSnap.val();
          if (pVal && pVal.name) {
            return {
              userId: getCanonicalUserId(pVal.playerId || pVal.name || searchCanonicalId),
              name: pVal.name,
              avatar: pVal.avatar || '🐱',
              level: pVal.level || 1,
              updatedAt: pVal.lastSeen || Date.now(),
            };
          }
        }
      }
    } catch (err) {
      console.warn('Firebase searchUser error:', err);
    }

    // 4. Check local registered user cache
    if (memoryRegisteredUsers[searchFirebaseKey]) {
      return memoryRegisteredUsers[searchFirebaseKey];
    }
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = JSON.parse(localStorage.getItem(REGISTERED_USERS_KEY) || '{}');
        if (stored[searchFirebaseKey]) {
          return stored[searchFirebaseKey];
        }
      }
    } catch {}

    // Not found
    return null;
  },

  // ─── FRIENDS & REQUESTS ─────────────────────────────────────────────
  getFriends(): FriendEntry[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(FRIENDS_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {}
    return memoryFriends;
  },

  getFriendRequests(): FriendRequest[] {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(REQUESTS_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {}
    return memoryRequests;
  },

  async fetchRemoteFriends(playerName?: string): Promise<FriendEntry[]> {
    const profile = profileService.getProfile();
    const myName = playerName || profile.name;
    if (!myName) return this.getFriends();

    try {
      const fb = getFirebaseClient();
      if (fb) {
        const key = sanitizeFirebaseKey(myName);
        const snapshot = await fb.get(fb.ref(fb.db, `friends/${key}`));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: FriendEntry[] = Object.values(data);
          memoryFriends = list;
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(list));
            }
          } catch {}
          return list;
        }
      }
    } catch {}
    return this.getFriends();
  },

  async fetchRemoteFriendRequests(playerName?: string): Promise<FriendRequest[]> {
    const profile = profileService.getProfile();
    const myName = playerName || profile.name;
    if (!myName) return this.getFriendRequests();

    try {
      const fb = getFirebaseClient();
      if (fb) {
        const key = sanitizeFirebaseKey(myName);
        const snapshot = await fb.get(fb.ref(fb.db, `friendRequests/${key}`));
        if (snapshot.exists()) {
          const data = snapshot.val();
          const list: FriendRequest[] = Object.values(data);
          memoryRequests = list;
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(list));
            }
          } catch {}
          return list;
        } else {
          memoryRequests = [];
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify([]));
            }
          } catch {}
          return [];
        }
      }
    } catch {}
    return this.getFriendRequests();
  },

  subscribeFriends(playerName: string, callback: (friends: FriendEntry[]) => void): () => void {
    const key = sanitizeFirebaseKey(playerName);
    if (!key) return () => {};

    const fb = getFirebaseClient();
    if (!fb) {
      callback(this.getFriends());
      return () => {};
    }

    let friendProfileUnsubs: Record<string, () => void> = {};
    let currentRawFriends: FriendEntry[] = [];
    let resolvedProfiles: Record<string, { name: string; avatar: string; level: number }> = {};

    const emitResolvedFriends = () => {
      const updatedList: FriendEntry[] = currentRawFriends.map((f) => {
        const friendKey = sanitizeFirebaseKey(f.userId || f.name);
        const resolved = resolvedProfiles[friendKey];
        const storedName = f.name;
        const profileName = resolved?.name || storedName;
        const finalDisplayName = profileName;

        console.log(`[FRIEND_DISPLAY_RESOLVE]
userId=${f.userId}
storedName=${storedName}
profileName=${profileName}
finalDisplayName=${finalDisplayName}`);

        return {
          ...f,
          name: finalDisplayName,
          avatar: resolved?.avatar || f.avatar || '🐱',
          level: resolved?.level !== undefined ? resolved.level : f.level || 1,
        };
      });

      memoryFriends = updatedList;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(updatedList));
        }
      } catch {}

      callback(updatedList);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_friends_updated', { detail: updatedList }));
      }
    };

    const updateProfileListeners = (friendsList: FriendEntry[]) => {
      const activeFriendKeys = new Set<string>();

      friendsList.forEach((f) => {
        const friendKey = sanitizeFirebaseKey(f.userId || f.name);
        if (!friendKey) return;
        activeFriendKeys.add(friendKey);

        if (!friendProfileUnsubs[friendKey]) {
          const userProfileRef = fb.ref(fb.db, `users/${friendKey}`);
          console.log(`[FRIENDS_PROFILE_LISTENER]
exists=true
path=users/${friendKey}`);

          let prevName = f.name;
          const userListener = (snap: any) => {
            if (snap.exists()) {
              const val = snap.val();
              if (val && val.name) {
                if (prevName && prevName !== val.name) {
                  console.log(`[FRIEND_PROFILE_CHANGED]
userId=${f.userId}
oldName=${prevName}
newName=${val.name}`);
                  prevName = val.name;
                }
                resolvedProfiles[friendKey] = {
                  name: val.name,
                  avatar: val.avatar || f.avatar || '🐱',
                  level: val.level || f.level || 1,
                };
                emitResolvedFriends();
              }
            }
          };
          fb.onValue(userProfileRef, userListener);
          friendProfileUnsubs[friendKey] = () => {
            try {
              fb.off(userProfileRef, 'value', userListener);
            } catch {}
          };
        }
      });

      // Clean up listeners for removed friends
      Object.keys(friendProfileUnsubs).forEach((k) => {
        if (!activeFriendKeys.has(k)) {
          if (friendProfileUnsubs[k]) {
            friendProfileUnsubs[k]();
            delete friendProfileUnsubs[k];
          }
          delete resolvedProfiles[k];
        }
      });
    };

    const friendsRef = fb.ref(fb.db, `friends/${key}`);
    const listener = (snapshot: any) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const list: FriendEntry[] = Object.values(data);
        currentRawFriends = list;
        updateProfileListeners(list);
        emitResolvedFriends();
      } else {
        currentRawFriends = [];
        updateProfileListeners([]);
        emitResolvedFriends();
      }
    };
    fb.onValue(friendsRef, listener);

    return () => {
      try {
        fb.off(friendsRef, 'value', listener);
        Object.values(friendProfileUnsubs).forEach((unsub) => unsub());
        friendProfileUnsubs = {};
      } catch {}
    };
  },

  subscribeFriendRequests(userIdOrName: string, callback: (requests: FriendRequest[]) => void): () => void {
    const profile = profileService.getProfile();
    const primaryKey = sanitizeFirebaseKey(userIdOrName || profile.userId || profile.name || '');
    const nameKey = sanitizeFirebaseKey(profile.name || '');
    if (!primaryKey) return () => {};

    console.log(`[FRIEND_REQUEST_LISTENER_START]
userId=${primaryKey}
path=friendRequests/${primaryKey}`);

    const fb = getFirebaseClient();
    if (!fb) {
      callback(this.getFriendRequests());
      return () => {};
    }

    let primaryMap: Record<string, FriendRequest> = {};
    let nameMap: Record<string, FriendRequest> = {};

    const emitMerged = () => {
      const mergedObj = { ...nameMap, ...primaryMap };
      const list: FriendRequest[] = Object.values(mergedObj);
      list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

      const requestIds = list.map((r) => r.id);
      list.forEach((req) => {
        console.log(`[FRIEND_REQUEST_RECEIVED]
userId=${primaryKey}
requestId=${req.id}
fromUserId=${req.fromUserId}
fromName=${req.fromName}
toUserId=${req.toUserId}`);
      });

      console.log(`[FRIEND_REQUEST_UI]
requestCount=${list.length}
requestIds=[${requestIds.join(',')}]
renderedCount=${list.length}`);

      memoryRequests = list;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(list));
        }
      } catch {}

      callback(list);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_notifications_updated', { detail: list }));
      }
    };

    const reqRef = fb.ref(fb.db, `friendRequests/${primaryKey}`);
    const listenerPrimary = (snapshot: any) => {
      if (snapshot.exists()) {
        primaryMap = snapshot.val() || {};
      } else {
        primaryMap = {};
      }
      emitMerged();
    };
    fb.onValue(reqRef, listenerPrimary);

    let listenerName: any = null;
    let nameRef: any = null;
    if (nameKey && nameKey !== primaryKey) {
      nameRef = fb.ref(fb.db, `friendRequests/${nameKey}`);
      listenerName = (snapshot: any) => {
        if (snapshot.exists()) {
          nameMap = snapshot.val() || {};
        } else {
          nameMap = {};
        }
        emitMerged();
      };
      fb.onValue(nameRef, listenerName);
    }

    return () => {
      try {
        fb.off(reqRef, 'value', listenerPrimary);
        if (nameRef && listenerName) {
          fb.off(nameRef, 'value', listenerName);
        }
      } catch {}
    };
  },

  async sendFriendRequest(target: string | DuoUser): Promise<boolean> {
    const profile = profileService.getProfile();
    const myName = (profile.name || 'ผู้เล่น').trim();
    const myCanonicalId = getCanonicalUserId(profile.userId || myName);
    const myFirebaseKey = sanitizeFirebaseKey(myCanonicalId);
    const myNameKey = sanitizeFirebaseKey(myName);
    const myLevel = profileService.getLevelInfo(profile).level;

    let targetUser: DuoUser;
    if (typeof target === 'string') {
      const cleanName = target.trim();
      const found = await this.searchUser(cleanName);
      if (found) {
        targetUser = found;
      } else {
        const targetCanonicalId = getCanonicalUserId(cleanName);
        targetUser = {
          userId: targetCanonicalId,
          name: cleanName,
          avatar: '🐱',
          level: 1,
          updatedAt: Date.now(),
        };
      }
    } else {
      targetUser = {
        ...target,
        userId: getCanonicalUserId(target.userId || target.name),
      };
    }

    const targetUserId = targetUser.userId;
    const targetName = targetUser.name;
    const targetFirebaseKey = sanitizeFirebaseKey(targetUserId);
    const targetNameKey = sanitizeFirebaseKey(targetName);

    console.log(`[FRIEND_ADD_ENTRY]
fromUserId=${myCanonicalId}
fromName=${myName}
toUserId=${targetUserId}
toName=${targetName}`);

    const sameUser = targetFirebaseKey === myFirebaseKey || targetNameKey === myNameKey;
    const existingFriends = this.getFriends();
    const alreadyFriends = existingFriends.some((f) => sanitizeFirebaseKey(f.userId) === targetFirebaseKey || f.name.toLowerCase() === targetName.toLowerCase());
    const existingReqs = this.getFriendRequests();
    const alreadyPending = existingReqs.some((r) => sanitizeFirebaseKey(r.toUserId) === targetFirebaseKey || r.toName.toLowerCase() === targetName.toLowerCase()) || Boolean(memorySentRequests[targetFirebaseKey]);

    console.log(`[FRIEND_ADD_VALIDATION]
fromUserId=${myCanonicalId}
toUserId=${targetUserId}
sameUser=${sameUser}
alreadyFriends=${alreadyFriends}
alreadyPending=${alreadyPending}
result=${sameUser || alreadyFriends || alreadyPending ? 'REJECTED' : 'VALID'}`);

    if (sameUser) {
      toast.error('ไม่สามารถส่งคำขอเป็นเพื่อนให้ตัวเองได้');
      return false;
    }
    if (alreadyFriends) {
      toast.error('คุณเป็นเพื่อนกับผู้เล่นนี้อยู่แล้ว');
      return false;
    }
    if (alreadyPending) {
      toast.error('ส่งคำขอเป็นเพื่อนไปแล้ว');
      return false;
    }

    memorySentRequests[targetFirebaseKey] = true;
    memorySentRequests[targetNameKey] = true;

    const reqId = `req_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const newReq: FriendRequest = {
      id: reqId,
      fromUserId: myCanonicalId,
      fromName: myName,
      fromAvatar: profile.avatar || '🐱',
      fromLevel: myLevel,
      toUserId: targetUserId,
      toName: targetName,
      timestamp: Date.now(),
    };

    const primaryPath = `friendRequests/${targetFirebaseKey}/${reqId}`;
    const listenPath = `friendRequests/${targetFirebaseKey}`;

    console.log(`[FRIEND_REQUEST_PATH]
sender=${myCanonicalId}
receiver=${targetUserId}
writePath=${primaryPath}
listenPath=${listenPath}`);

    console.log(`[FRIEND_ADD_WRITE]
path=${primaryPath}
payload=${JSON.stringify(newReq)}`);

    try {
      const fb = getFirebaseClient();
      if (fb) {
        await fb.set(fb.ref(fb.db, primaryPath), cleanFirebasePayload(newReq));

        if (targetNameKey && targetNameKey !== targetFirebaseKey) {
          await fb.set(fb.ref(fb.db, `friendRequests/${targetNameKey}/${reqId}`), cleanFirebasePayload(newReq)).catch(() => {});
        }

        console.log(`[FRIEND_ADD_WRITE_RESULT]
success=true
errorCode=none
errorMessage=none`);

        const verifySnap = await fb.get(fb.ref(fb.db, primaryPath));
        console.log(`[FRIEND_ADD_VERIFY]
path=${primaryPath}
exists=${verifySnap.exists()}
value=${verifySnap.exists() ? JSON.stringify(verifySnap.val()) : 'none'}`);
      }
    } catch (err: any) {
      console.log(`[FRIEND_ADD_WRITE_RESULT]
success=false
errorCode=${err?.code || 'WRITE_ERROR'}
errorMessage=${err?.message || 'Failed to write friend request'}`);
      toast.error('ไม่สามารถส่งคำขอได้ กรุณาลองใหม่อีกครั้ง');
      return false;
    }

    sound.playSuccess();
    toast.success(`ส่งคำขอเป็นเพื่อนให้ "${targetName}" แล้ว! 👥`);
    notificationService.addNotification({
      type: 'friend_request',
      title: 'ส่งคำขอเป็นเพื่อน',
      message: `ส่งคำขอเป็นเพื่อนให้ ${targetName} แล้ว`,
      icon: '👥',
    });

    return true;
  },

  async acceptFriendRequest(req: FriendRequest): Promise<void> {
    const profile = profileService.getProfile();
    const myName = (profile.name || 'ผู้เล่น').trim();
    const myCanonicalId = getCanonicalUserId(profile.userId || myName);
    const myFirebaseKey = sanitizeFirebaseKey(myCanonicalId);
    const myLevel = profileService.getLevelInfo(profile).level;
    const now = Date.now();

    const senderCanonicalId = getCanonicalUserId(req.fromUserId || req.fromName);
    const senderFirebaseKey = sanitizeFirebaseKey(senderCanonicalId);

    console.log(`[FRIEND_ACCEPT]
requestId=${req.id}
fromUserId=${senderCanonicalId}
toUserId=${myCanonicalId}`);

    const senderEntry: FriendEntry = {
      userId: senderCanonicalId,
      name: req.fromName,
      avatar: req.fromAvatar || '🐱',
      level: req.fromLevel || 1,
      status: 'online',
      addedAt: now,
    };

    const myEntry: FriendEntry = {
      userId: myCanonicalId,
      name: myName,
      avatar: profile.avatar || '🐱',
      level: myLevel,
      status: 'online',
      addedAt: now,
    };

    // Save locally
    const existing = this.getFriends();
    if (!existing.some((f) => sanitizeFirebaseKey(f.userId) === senderFirebaseKey || f.name.toLowerCase() === req.fromName.toLowerCase())) {
      const updated = [senderEntry, ...existing];
      memoryFriends = updated;
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(updated));
        }
      } catch {}
    }

    // Remove from local requests
    const remainingReqs = this.getFriendRequests().filter((r) => r.id !== req.id);
    memoryRequests = remainingReqs;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(remainingReqs));
      }
    } catch {}

    const primaryAcceptPath = `friends/${myFirebaseKey}/${senderFirebaseKey}`;
    console.log(`[FRIEND_CREATE]
userA=${senderCanonicalId}
userAName=${req.fromName}
userB=${myCanonicalId}
userBName=${myName}`);

    console.log(`[FRIEND_CREATE_WRITE]
path=${primaryAcceptPath}
payload=${JSON.stringify(senderEntry)}`);

    console.log(`[FRIEND_ACCEPT_WRITE]
path=${primaryAcceptPath}
success=true`);

    try {
      const fb = getFirebaseClient();
      if (fb) {
        await Promise.all([
          fb.set(fb.ref(fb.db, primaryAcceptPath), cleanFirebasePayload(senderEntry)),
          fb.set(fb.ref(fb.db, `friends/${senderFirebaseKey}/${myFirebaseKey}`), cleanFirebasePayload(myEntry)),
          fb.remove(fb.ref(fb.db, `friendRequests/${myFirebaseKey}/${req.id}`)),
          fb.remove(fb.ref(fb.db, `friendRequests/${sanitizeFirebaseKey(myName)}/${req.id}`)).catch(() => {}),
        ]);
      }
    } catch (err) {
      console.warn('Firebase acceptFriendRequest error:', err);
    }

    sound.playSuccess();
    toast.success(`เป็นเพื่อนกับ "${req.fromName}" แล้ว! 🎉`);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_friends_updated', { detail: memoryFriends }));
      window.dispatchEvent(new CustomEvent('duoplay_notifications_updated', { detail: memoryRequests }));
    }
  },

  async rejectFriendRequest(reqId: string): Promise<void> {
    const profile = profileService.getProfile();
    const myFirebaseKey = sanitizeFirebaseKey(profile.userId || profile.name || 'ผู้เล่น');

    const remaining = this.getFriendRequests().filter((r) => r.id !== reqId);
    memoryRequests = remaining;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(REQUESTS_STORAGE_KEY, JSON.stringify(remaining));
      }
    } catch {}

    try {
      const fb = getFirebaseClient();
      if (fb) {
        await fb.remove(fb.ref(fb.db, `friendRequests/${myFirebaseKey}/${reqId}`));
      }
    } catch {}

    sound.playClick();
    toast.success('ปฏิเสธคำขอเป็นเพื่อนแล้ว');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_notifications_updated', { detail: remaining }));
    }
  },

  async removeFriend(identifier: string): Promise<void> {
    const targetCanonicalId = getCanonicalUserId(identifier);
    const targetFirebaseKey = sanitizeFirebaseKey(targetCanonicalId);
    const friends = this.getFriends();
    const remaining = friends.filter((f) => sanitizeFirebaseKey(f.userId) !== targetFirebaseKey && f.name.toLowerCase() !== identifier.toLowerCase());
    memoryFriends = remaining;

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(FRIENDS_STORAGE_KEY, JSON.stringify(remaining));
      }
    } catch {}

    const profile = profileService.getProfile();
    const myFirebaseKey = sanitizeFirebaseKey(profile.userId || profile.name || '');

    try {
      const fb = getFirebaseClient();
      if (fb) {
        await fb.remove(fb.ref(fb.db, `friends/${myFirebaseKey}/${targetFirebaseKey}`));
        await fb.remove(fb.ref(fb.db, `friends/${targetFirebaseKey}/${myFirebaseKey}`));
      }
    } catch {}

    toast.success(`ลบเพื่อนเรียบร้อยแล้ว`);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_friends_updated', { detail: remaining }));
    }
  },

  getSentRequests(): Record<string, boolean> {
    return memorySentRequests;
  }
};
