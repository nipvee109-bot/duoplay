// DuoPlay Feature Flag Management Service
// Allows progressive rollout, testing, and safe instant disable of new features

export type FeatureFlagKey =
  | 'FEATURE_PROFILES'
  | 'FEATURE_FAVORITES'
  | 'FEATURE_RECENTLY_PLAYED'
  | 'FEATURE_SEARCH'
  | 'FEATURE_ROOM_CUSTOMIZATION'
  | 'FEATURE_INVITES'
  | 'FEATURE_RESULTS_V2'
  | 'FEATURE_STATS'
  | 'FEATURE_ACHIEVEMENTS'
  | 'FEATURE_QUICK_PLAY';

const DEFAULT_FLAGS: Record<FeatureFlagKey, boolean> = {
  FEATURE_PROFILES: true,
  FEATURE_FAVORITES: true,
  FEATURE_RECENTLY_PLAYED: true,
  FEATURE_SEARCH: true,
  FEATURE_ROOM_CUSTOMIZATION: true,
  FEATURE_INVITES: true,
  FEATURE_RESULTS_V2: true,
  FEATURE_STATS: true,
  FEATURE_ACHIEVEMENTS: true,
  FEATURE_QUICK_PLAY: true,
};

const STORAGE_KEY = 'duoplay_feature_flags';
let memoryFlags: Record<FeatureFlagKey, boolean> = { ...DEFAULT_FLAGS };

export const featureFlagService = {
  getAllFlags(): Record<FeatureFlagKey, boolean> {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          return { ...DEFAULT_FLAGS, ...JSON.parse(raw) };
        }
      }
    } catch {}
    return { ...memoryFlags };
  },

  isEnabled(key: FeatureFlagKey): boolean {
    const flags = this.getAllFlags();
    return flags[key] ?? true;
  },

  setFlag(key: FeatureFlagKey, enabled: boolean): void {
    const current = this.getAllFlags();
    const updated = { ...current, [key]: enabled };
    memoryFlags = updated;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_feature_flags_updated', { detail: updated }));
      }
    } catch {}
  },

  resetDefaults(): void {
    memoryFlags = { ...DEFAULT_FLAGS };
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('duoplay_feature_flags_updated', { detail: DEFAULT_FLAGS }));
      }
    } catch {}
  },
};
