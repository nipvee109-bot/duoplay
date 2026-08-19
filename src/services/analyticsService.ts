// Privacy-friendly Real User Analytics for DuoPlay
// Tracks product usage metrics, feature adoption, and gameplay stats anonymously
// Zero personal information (PII), zero passwords, zero private answers collected

export type AnalyticsEvent =
  | 'PAGE_VIEW'
  | 'CREATE_ROOM'
  | 'JOIN_ROOM'
  | 'ROOM_CREATED'
  | 'ROOM_JOINED'
  | 'GAME_STARTED'
  | 'GAME_COMPLETED'
  | 'GAME_REPLAY'
  | 'GAME_NIGHT_STARTED'
  | 'GAME_NIGHT_COMPLETED'
  | 'QUICK_PLAY_USED'
  | 'RANDOM_GAME_USED'
  | 'GAME_FAVORITED'
  | 'GAME_UNFAVORITED'
  | 'QR_VIEWED'
  | 'QR_JOIN'
  | 'SHARE_ROOM'
  | 'SHARE_GAME'
  | 'CUSTOM_GAME_CREATED'
  | 'CUSTOM_GAME_IMPORTED'
  | 'ACHIEVEMENT_UNLOCKED'
  | 'REACTION_SENT'
  | 'HOST_MIGRATION'
  | 'RECONNECT'
  | 'DISCONNECT'
  | 'ERROR'
  // Phase 10 Retention & Engagement events
  | 'DAILY_CHALLENGE_VIEW'
  | 'DAILY_CHALLENGE_START'
  | 'DAILY_CHALLENGE_COMPLETE'
  | 'DAILY_STREAK_INCREASE'
  | 'DAILY_STREAK_RESET'
  | 'CHALLENGE_CREATED'
  | 'CHALLENGE_OPENED'
  | 'CHALLENGE_ACCEPTED'
  | 'CHALLENGE_COMPLETED'
  | 'CHALLENGE_SHARED'
  | 'CHALLENGE_EXPIRED'
  | 'RESULT_CARD_GENERATED'
  | 'RESULT_CARD_SHARED'
  | 'RESULT_CARD_DOWNLOADED'
  | 'XP_GAINED'
  | 'LEVEL_UP'
  | 'COUPLE_MODE_STARTED'
  | 'COUPLE_MODE_COMPLETED'
  | 'COUPLE_MODE_REPLAY'
  // Phase 11 Smart Discovery & Rating events
  | 'GAME_VIEW'
  | 'GAME_RATED'
  | 'TRENDING_VIEW'
  | 'TRENDING_GAME_CLICKED'
  | 'RECOMMENDATION_VIEW'
  | 'RECOMMENDATION_CLICKED'
  | 'GAME_SEARCH'
  | 'GAME_FILTER'
  | 'GAME_SORT'
  | 'SIMILAR_GAME_CLICKED'
  | 'GAME_DETAIL_VIEW'
  | 'WEEKLY_RANKING_VIEW'
  | 'WEEKLY_RANKING_GAME_CLICKED'
  // Phase 12 Live Presence & Social Community events
  | 'PRESENCE_ONLINE'
  | 'PRESENCE_OFFLINE'
  | 'ROOM_LIST_VIEW'
  | 'PUBLIC_ROOM_CREATED'
  | 'PUBLIC_ROOM_JOINED'
  | 'PUBLIC_ROOM_LEFT'
  | 'ROOM_CHAT_SENT'
  | 'PLAYER_CHALLENGED'
  | 'PLAYER_BLOCKED'
  | 'PLAYER_REPORTED'
  | 'SPECTATOR_JOINED'
  | 'SPECTATOR_LEFT'
  | 'LEADERBOARD_VIEW'
  | 'LEADERBOARD_CLICK'
  | 'PROFILE_VIEW'
  | 'PROFILE_CUSTOMIZED'
  // Phase 14 Monetization, Events, Moderation & Health events
  | 'ECONOMY_VIEW'
  | 'COINS_EARNED'
  | 'COINS_SPENT'
  | 'COIN_REWARD'
  | 'COIN_TRANSACTION_FAILED'
  | 'SHOP_VIEW'
  | 'ITEM_VIEW'
  | 'ITEM_PURCHASE'
  | 'ITEM_EQUIPPED'
  | 'ITEM_UNEQUIPPED'
  | 'EVENT_VIEW'
  | 'EVENT_JOIN'
  | 'EVENT_MISSION_START'
  | 'EVENT_MISSION_COMPLETE'
  | 'EVENT_REWARD_CLAIM'
  | 'EVENT_LEADERBOARD_VIEW'
  | 'MODERATION_REPORT'
  | 'MODERATION_WARNING'
  | 'MODERATION_MUTE'
  | 'MODERATION_BAN'
  | 'PROFILE_PRIVACY_CHANGED'
  | 'GAME_HEALTH_VIEW'
  // Phase 19 Real Device Gameplay & State Recovery events
  | 'GAME_STUCK_DETECTED'
  | 'GAME_RECOVERY_STARTED'
  | 'GAME_RECOVERY_SUCCESS'
  | 'GAME_RECOVERY_FAILED'
  | 'ROUND_TRANSITION_STARTED'
  | 'ROUND_TRANSITION_SUCCESS'
  | 'ROUND_TRANSITION_FAILED'
  | 'ROUND_TRANSITION_RETRY'
  | 'STATE_MISMATCH_DETECTED'
  | 'STATE_RESYNC_STARTED'
  | 'STATE_RESYNC_SUCCESS'
  | 'STATE_RESYNC_FAILED'
  | 'HOST_MIGRATION_DURING_GAME'
  | 'RECONNECT_DURING_ROUND'
  // Phase 20 Real Player UX & Game Polish events
  | 'GAME_INTRO_VIEW'
  | 'GAME_INSTRUCTIONS_VIEW'
  | 'GAME_STARTED_FROM_INTRO'
  | 'ANSWER_FEEDBACK_SHOWN'
  | 'ROUND_TRANSITION_VIEW'
  | 'GAME_RESULT_VIEW'
  | 'REMATCH_CLICKED'
  | 'NEW_GAME_CLICKED'
  | 'GAME_HELP_OPENED'
  | 'SOUND_TOGGLED'
  | 'HAPTIC_TOGGLED'
  // Phase 21 Player Experience, Polish & Launch Readiness events
  | 'HOME_SECTION_VIEW'
  | 'CONTINUE_GAME_CLICKED'
  | 'FRIEND_INVITE_SENT'
  | 'QUICK_REACTION_SENT'
  | 'ACHIEVEMENT_SHOWCASE_UPDATED'
  | 'PROFILE_VIEWED'
  | 'STREAK_PROTECTION_USED'
  | 'REWARD_ANIMATION_SHOWN'
  | 'GAME_INTRO_VIEWED'
  | 'GAME_INTRO_STARTED'
  | 'RECOVERY_BANNER_SHOWN'
  | 'RECOVERY_ACTION_USED'
  | 'SKELETON_VIEWED'
  // Phase 22 Real-World Reliability & QA events
  | 'ROUND_TRANSITION_RETRIED'
  | 'ROUND_TRANSITION_RECOVERED'
  | 'GAME_STUCK_DETECTED'
  | 'TIMER_AUTO_ADVANCED'
  | 'PLAYER_RECONNECTED_DURING_GAME'
  // Phase 23 Real-World Certification & Self-Healing events
  | 'GAME_ACTION_CLICKED'
  | 'ROUND_TRANSITION_TIMEOUT'
  | 'GAME_STATE_RECOVERED'
  | 'FIREBASE_WRITE_FAILED'
  | 'FIREBASE_STATE_MISMATCH'
  | 'HOST_MIGRATION_TRIGGERED'
  | 'GUEST_STATE_MISMATCH';

export interface AnalyticsPayload {
  gameId?: string;
  gameCategory?: string;
  playerCount?: number;
  durationSeconds?: number;
  achievementId?: string;
  source?: string;
  errorCode?: string;
  rating?: number;
  roomId?: string;
  targetPlayerId?: string;
  reason?: string;
  amount?: number;
  balance?: number;
  itemId?: string;
  price?: number;
  category?: string;
  eventId?: string;
  missionId?: string;
  rewardCoins?: number;
  targetPlayerName?: string;
  action?: string;
  [key: string]: any;
}

const ANALYTICS_STORAGE_KEY = 'duoplay_analytics_events';
const MAX_STORED_EVENTS = 50;

class AnalyticsService {
  private sessionId: string;

  constructor() {
    this.sessionId = this.getOrCreateSessionId();
  }

  private getOrCreateSessionId(): string {
    try {
      let id = sessionStorage.getItem('duoplay_session_analytics_id');
      if (!id) {
        id = `s_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        sessionStorage.setItem('duoplay_session_analytics_id', id);
      }
      return id;
    } catch {
      return `s_${Date.now()}`;
    }
  }

  track(event: AnalyticsEvent, payload: AnalyticsPayload = {}) {
    const record = {
      event,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      url: typeof window !== 'undefined' && window.location ? window.location.pathname : '',
      payload,
    };

    // Store in local ring buffer for client-side stats
    try {
      const raw = localStorage.getItem(ANALYTICS_STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      list.unshift(record);
      if (list.length > MAX_STORED_EVENTS) list.pop();
      localStorage.setItem(ANALYTICS_STORAGE_KEY, JSON.stringify(list));
    } catch {}

    // Dispatch DOM event for listeners
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_analytics_event', { detail: record }));
    }
  }
}

export const analytics = new AnalyticsService();
export const trackEvent = (event: AnalyticsEvent, payload?: AnalyticsPayload) => analytics.track(event, payload);
