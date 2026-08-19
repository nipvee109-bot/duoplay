import { profileService } from './profileService';
import { reportService } from './reportService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: number;
}

const CHAT_STORAGE_KEY = 'duoplay_room_chats';

export const chatService = {
  async sendMessage(roomId: string, text: string): Promise<ChatMessage | null> {
    const cleanText = text.trim().slice(0, 200);
    if (!cleanText) return null;

    const profile = profileService.getProfile();
    const message: ChatMessage = {
      id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      roomId,
      senderId: profile.name || 'player',
      senderName: profile.name || 'ผู้เล่น',
      senderAvatar: profile.avatar || '🐱',
      text: cleanText,
      timestamp: Date.now(),
    };

    // Save locally
    try {
      const raw = localStorage.getItem(`${CHAT_STORAGE_KEY}_${roomId}`);
      const list: ChatMessage[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem(`${CHAT_STORAGE_KEY}_${roomId}`, JSON.stringify([...list, message].slice(-50)));
    } catch {}

    // Sync to Firebase
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, set } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        await set(ref(db, `chats/${roomId}/${message.id}`), message);
      }
    } catch {}

    sound.playClick();
    analytics.track('ROOM_CHAT_SENT', { roomId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_chat_message', { detail: message }));
    }

    return message;
  },

  subscribeToMessages(roomId: string, onUpdate: (messages: ChatMessage[]) => void): () => void {
    let unsubscribeFirebase = () => {};

    // Initial local load
    const loadLocal = () => {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem(`${CHAT_STORAGE_KEY}_${roomId}`);
          const list: ChatMessage[] = raw ? JSON.parse(raw) : [];
          const filtered = list.filter((m) => !reportService.isBlocked(m.senderName));
          onUpdate(filtered);
        }
      } catch {}
    };

    loadLocal();

    const handleLocalEvent = (e: any) => {
      if (e.detail && e.detail.roomId === roomId) {
        loadLocal();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('duoplay_chat_message', handleLocalEvent);
    }

    // Firebase live listener
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        import('firebase/app').then(({ initializeApp }) => {
          import('firebase/database').then(({ getDatabase, ref, onValue, off }) => {
            const app = initializeApp({
              apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
              authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
              databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
              projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
              appId: import.meta.env.VITE_FIREBASE_APP_ID,
            });
            const db = getDatabase(app);
            const chatRef = ref(db, `chats/${roomId}`);

            const callback = (snapshot: any) => {
              if (snapshot.exists()) {
                const data = snapshot.val();
                const list: ChatMessage[] = Object.values(data);
                const filtered = list.filter((m) => !reportService.isBlocked(m.senderName));
                filtered.sort((a, b) => a.timestamp - b.timestamp);
                onUpdate(filtered.slice(-50));
              }
            };

            onValue(chatRef, callback);
            unsubscribeFirebase = () => off(chatRef, 'value', callback);
          });
        });
      }
    } catch {}

    return () => {
      window.removeEventListener('duoplay_chat_message', handleLocalEvent);
      unsubscribeFirebase();
    };
  },
};
