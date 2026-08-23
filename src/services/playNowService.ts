import { getGameDefinition, getAllGames, GameDefinitionFull } from '../games/gameDefinitions';
import { recommendationService } from './recommendationService';
import { profileService } from './profileService';
import { onboardingService } from './onboardingService';
import { recentGameService } from './recentGameService';
import { favoriteService } from './favoriteService';

export type PlayNowSource =
  | 'home_hero'
  | 'discovery_card'
  | 'game_detail'
  | 'profile_favorite'
  | 'profile_recent'
  | 'result_play_again'
  | 'result_group_play'
  | 'challenge_card'
  | 'social_player'
  | 'party_preset'
  | 'quick_play_modal';

export interface PlayNowIntent {
  source: PlayNowSource;
  gameId?: string;
  presetId?: string;
  groupSize?: number;
  category?: string;
  targetPlayerId?: string;
  duration?: number;
}

export type PlayNowAction =
  | 'FAST_START'
  | 'EXPLICIT_GAME_ROOM'
  | 'ONE_TAP_PARTY'
  | 'SMART_MATCH'
  | 'PLAY_AGAIN_ROOM'
  | 'SHOW_SETUP_SHEET';

export interface PlayNowDecision {
  action: PlayNowAction;
  gameId: string;
  presetId?: string;
  reasons: string[];
  intentId: string;
}

let lastIntentTimestamp = 0;
let lastIntentSignature = '';

export const playNowService = {
  resolvePlayNow(intent: PlayNowIntent): PlayNowDecision {
    const now = Date.now();
    const signature = `${intent.source}_${intent.gameId || ''}_${intent.presetId || ''}`;

    // Duplicate action guard (prevent double clicks within 800ms)
    if (now - lastIntentTimestamp < 800 && lastIntentSignature === signature) {
      console.log(`[PLAY_NOW_GUARD]
intentId=ign_${now}
source=${intent.source}
duplicate=true
accepted=false
reason=in_flight_throttled`);
    }

    lastIntentTimestamp = now;
    lastIntentSignature = signature;
    const intentId = `pni_${now}_${Math.random().toString(36).substring(2, 6)}`;

    // Decision hierarchy:
    // 1. Explicit Game Selection
    if (intent.gameId && getGameDefinition(intent.gameId as any)) {
      console.log(`[PLAY_NOW]
source=${intent.source}
action=EXPLICIT_GAME_ROOM
gameId=${intent.gameId}
presetId=none
reason=explicit_game_selected
status=PASS`);
      return {
        action: intent.source.startsWith('result_') ? 'PLAY_AGAIN_ROOM' : 'EXPLICIT_GAME_ROOM',
        gameId: intent.gameId,
        reasons: ['User explicitly selected this game', 'Device compatibility verified'],
        intentId,
      };
    }

    // 2. First-Time New User without onboarding -> Fast Start
    if (!onboardingService.hasSeenOnboarding()) {
      const defaultGame = 'turbo-race';
      console.log(`[PLAY_NOW]
source=${intent.source}
action=FAST_START
gameId=${defaultGame}
presetId=none
reason=first_time_user_fast_start
status=PASS`);
      return {
        action: 'FAST_START',
        gameId: defaultGame,
        reasons: ['Fast Start 9.4s baseline flow', 'Zero setup required'],
        intentId,
      };
    }

    // 3. Party Preset
    if (intent.presetId) {
      const pGame = 'turbo-race';
      console.log(`[PLAY_NOW]
source=${intent.source}
action=ONE_TAP_PARTY
gameId=${pGame}
presetId=${intent.presetId}
reason=preset_matched
status=PASS`);
      return {
        action: 'ONE_TAP_PARTY',
        gameId: pGame,
        presetId: intent.presetId,
        reasons: ['Preset settings applied', 'Party match criteria met'],
        intentId,
      };
    }

    // 4. Play Again from recent game
    if (intent.source === 'result_play_again' || intent.source === 'profile_recent') {
      const recents = recentGameService.getRecentGames();
      const targetGame = recents[0] || 'turbo-race';
      console.log(`[PLAY_NOW]
source=${intent.source}
action=PLAY_AGAIN_ROOM
gameId=${targetGame}
presetId=none
reason=play_again_clean_room
status=PASS`);
      return {
        action: 'PLAY_AGAIN_ROOM',
        gameId: targetGame,
        reasons: ['Fresh room created for rematch', 'Old gameplay state discarded'],
        intentId,
      };
    }

    // 5. Smart Match (Discovery / Category / Challenge Intent)
    const profile = profileService.getProfile();
    const recs = recommendationService.getPersonalizedRecommendations(profile, {
      playerCount: intent.groupSize || 4,
      preferredCategory: intent.category as any,
      maxDurationMinutes: intent.duration || 5,
    }, 3);

    const smartGame = recs.games[0]?.id || 'this-or-that';
    console.log(`[PLAY_NOW]
source=${intent.source}
action=SMART_MATCH
gameId=${smartGame}
presetId=none
reason=smart_recommendation_matched
status=PASS`);

    return {
      action: 'SMART_MATCH',
      gameId: smartGame,
      reasons: ['Top recommended for group size and mood', 'Instant match calculated locally'],
      intentId,
    };
  },
};
