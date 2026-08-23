import { profileService } from './profileService';
import { gameDiscoveryService } from './gameDiscoveryService';

const ONBOARDING_KEY = 'duoplay_onboarding_completed';

export const NAME_PRESETS = [
  'Mint',
  'Beam',
  'Max',
  'Mook',
  'Tee',
  'June',
  'Game',
  'Boss',
  'Ploy',
  'Bank',
  'Fern',
  'Nut'
];

export interface FTUERecommendation {
  gameId: string;
  name: string;
  category: string;
  difficulty: string;
  duration: string;
  reason: string;
}

export const FTUE_RECOMMENDED_GAMES: FTUERecommendation[] = [
  {
    gameId: 'this-or-that',
    name: 'This or That (เลือกข้างไหน)',
    category: 'party',
    difficulty: 'easy',
    duration: '1-3m',
    reason: 'เล่นง่ายมาก เหมาะกับเปิดตี้และทำความรู้จัก'
  },
  {
    gameId: 'fastest-finger',
    name: 'Fastest Finger (นิ้วไวใจเร็ว)',
    category: 'speed',
    difficulty: 'easy',
    duration: '1-2m',
    reason: 'แข่งความไว แตะให้เร็วที่สุด สนุกลุ้นทุกวินาที'
  },
  {
    gameId: 'brain-rush',
    name: 'Brain Rush (สมองประลองไว)',
    category: 'brain',
    difficulty: 'normal',
    duration: '2-4m',
    reason: 'ตอบคำถามท้าทายความรู้ สะสมคะแนนรัวๆ'
  }
];

export const onboardingService = {
  hasSeenOnboarding(): boolean {
    if (typeof localStorage === 'undefined') return true;
    try {
      return localStorage.getItem(ONBOARDING_KEY) === 'true';
    } catch {
      return true;
    }
  },

  getRandomPresetName(): string {
    const idx = Math.floor(Math.random() * NAME_PRESETS.length);
    return NAME_PRESETS[idx];
  },

  validateName(name: string): { valid: boolean; error?: string; cleanName: string } {
    const cleanName = name.trim();
    if (!cleanName) {
      return { valid: false, error: 'กรุณากรอกชื่อเล่นของคุณ', cleanName: '' };
    }
    if (cleanName.length < 2) {
      return { valid: false, error: 'ชื่อต้องมีความยาวอย่างน้อย 2 ตัวอักษร', cleanName };
    }
    if (cleanName.length > 15) {
      return { valid: false, error: 'ชื่อต้องไม่เกิน 15 ตัวอักษร', cleanName };
    }
    return { valid: true, cleanName };
  },

  completeOnboarding(displayName?: string, avatar?: string): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ONBOARDING_KEY, 'true');
      } catch {}
    }

    if (displayName) {
      const { valid, cleanName } = this.validateName(displayName);
      if (valid) {
        profileService.saveProfile({
          name: cleanName,
          ...(avatar ? { avatar } : {})
        });
      }
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('duoplay_onboarding_completed'));
    }
  },

  skipOnboarding(): void {
    this.completeOnboarding();
  },

  getRecommendedGames(): FTUERecommendation[] {
    return FTUE_RECOMMENDED_GAMES;
  }
};
