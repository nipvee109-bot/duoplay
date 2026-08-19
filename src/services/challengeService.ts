import { profileService } from './profileService';
import { analytics } from './analyticsService';
import { sound } from '../utils/sound';

export interface FriendChallenge {
  challengeId: string;
  gameId: string;
  creatorPlayerId: string;
  creatorName: string;
  creatorAvatar: string;
  creatorScore: number;
  seed: number;
  createdAt: number;
  expiresAt: number;
  status: 'pending' | 'completed' | 'expired';
  opponentPlayerId?: string;
  opponentName?: string;
  opponentAvatar?: string;
  opponentScore?: number;
  winner?: 'creator' | 'opponent' | 'tie';
}

const CHALLENGES_STORAGE_KEY = 'duoplay_challenges';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function generateChallengeId(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let result = 'DPCH_';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export const challengeService = {
  async createChallenge(gameId: string, creatorScore: number): Promise<FriendChallenge> {
    const profile = profileService.getProfile();
    const challengeId = generateChallengeId();
    const now = Date.now();

    const challenge: FriendChallenge = {
      challengeId,
      gameId,
      creatorPlayerId: `p_${now}_${Math.random().toString(36).substring(2, 6)}`,
      creatorName: profile.name || 'ผู้เล่น',
      creatorAvatar: profile.avatar || '🐱',
      creatorScore,
      seed: Math.floor(Math.random() * 1000000),
      createdAt: now,
      expiresAt: now + SEVEN_DAYS_MS,
      status: 'pending',
    };

    // Save locally
    this.saveLocalChallenge(challenge);

    // Sync to Firebase if configured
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
        await set(ref(db, `challenges/${challengeId}`), challenge);
      }
    } catch {}

    analytics.track('CHALLENGE_CREATED', { challengeId, gameId, score: creatorScore });
    profileService.addXP(20, 'create_challenge');

    return challenge;
  },

  async getChallenge(challengeId: string): Promise<FriendChallenge | null> {
    const cleanId = challengeId.toUpperCase().trim();

    // Check Firebase first
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, get } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        const snapshot = await get(ref(db, `challenges/${cleanId}`));
        if (snapshot.exists()) {
          const val: FriendChallenge = snapshot.val();
          if (Date.now() > val.expiresAt) {
            val.status = 'expired';
          }
          this.saveLocalChallenge(val);
          analytics.track('CHALLENGE_OPENED', { challengeId: cleanId });
          return val;
        }
      }
    } catch {}

    // Fallback to local
    const local = this.getLocalChallenge(cleanId);
    if (local) {
      if (Date.now() > local.expiresAt) {
        local.status = 'expired';
      }
      return local;
    }

    return null;
  },

  async submitOpponentScore(challengeId: string, opponentScore: number): Promise<FriendChallenge | null> {
    const challenge = await this.getChallenge(challengeId);
    if (!challenge || challenge.status === 'expired') return null;

    const profile = profileService.getProfile();
    const opponentPlayerId = `p_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    let winner: 'creator' | 'opponent' | 'tie' = 'tie';
    if (opponentScore > challenge.creatorScore) winner = 'opponent';
    else if (opponentScore < challenge.creatorScore) winner = 'creator';

    const updated: FriendChallenge = {
      ...challenge,
      status: 'completed',
      opponentPlayerId,
      opponentName: profile.name || 'ผู้ท้าชิง',
      opponentAvatar: profile.avatar || '🐼',
      opponentScore,
      winner,
    };

    this.saveLocalChallenge(updated);

    // Sync to Firebase
    try {
      if (import.meta.env.VITE_FIREBASE_DATABASE_URL) {
        const { initializeApp } = await import('firebase/app');
        const { getDatabase, ref, update } = await import('firebase/database');
        const app = initializeApp({
          apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
          authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
          databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
          projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
          appId: import.meta.env.VITE_FIREBASE_APP_ID,
        });
        const db = getDatabase(app);
        await update(ref(db, `challenges/${challenge.challengeId}`), updated);
      }
    } catch {}

    profileService.addXP(20, 'complete_challenge');
    sound.playSuccess();
    analytics.track('CHALLENGE_COMPLETED', {
      challengeId: challenge.challengeId,
      winner,
      creatorScore: challenge.creatorScore,
      opponentScore,
    });

    return updated;
  },

  saveLocalChallenge(challenge: FriendChallenge): void {
    try {
      const raw = localStorage.getItem(CHALLENGES_STORAGE_KEY);
      const list: FriendChallenge[] = raw ? JSON.parse(raw) : [];
      const filtered = list.filter((c) => c.challengeId !== challenge.challengeId);
      localStorage.setItem(CHALLENGES_STORAGE_KEY, JSON.stringify([challenge, ...filtered].slice(0, 30)));
    } catch {}
  },

  getLocalChallenge(challengeId: string): FriendChallenge | null {
    try {
      const raw = localStorage.getItem(CHALLENGES_STORAGE_KEY);
      if (!raw) return null;
      const list: FriendChallenge[] = JSON.parse(raw);
      return list.find((c) => c.challengeId === challengeId) || null;
    } catch {
      return null;
    }
  },

  getShareUrl(challengeId: string): string {
    return `${window.location.origin}/challenge/${challengeId}`;
  },
};
