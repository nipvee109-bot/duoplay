const HAPTIC_KEY = 'duoplay_haptic_enabled';

export type HapticType = 'light' | 'medium' | 'heavy' | 'success' | 'error' | 'warning';

class HapticService {
  private enabled: boolean = true;

  constructor() {
    try {
      const stored = localStorage.getItem(HAPTIC_KEY);
      this.enabled = stored === null ? true : stored === 'true';
    } catch {
      this.enabled = true;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    try {
      localStorage.setItem(HAPTIC_KEY, String(enabled));
      window.dispatchEvent(new CustomEvent('duoplay_haptic_toggle', { detail: enabled }));
    } catch {}
  }

  public trigger(type: HapticType = 'light'): void {
    if (!this.enabled) return;
    if (typeof window === 'undefined' || !('navigator' in window) || !('vibrate' in navigator)) {
      return;
    }

    try {
      switch (type) {
        case 'light':
          navigator.vibrate(15);
          break;
        case 'medium':
          navigator.vibrate(30);
          break;
        case 'heavy':
          navigator.vibrate(50);
          break;
        case 'success':
          navigator.vibrate([20, 40, 30]);
          break;
        case 'error':
          navigator.vibrate([50, 60, 50]);
          break;
        case 'warning':
          navigator.vibrate([30, 50, 30]);
          break;
      }
    } catch {
      // Ignore vibration errors gracefully
    }
  }
}

export const haptic = new HapticService();

export const hapticService = {
  light: () => haptic.trigger('light'),
  medium: () => haptic.trigger('medium'),
  heavy: () => haptic.trigger('heavy'),
  success: () => haptic.trigger('success'),
  error: () => haptic.trigger('error'),
  warning: () => haptic.trigger('warning'),
  trigger: (type: HapticType) => haptic.trigger(type),
};
