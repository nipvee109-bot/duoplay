# 👤 DUOPLAY — PHASE 40 PLAYER IDENTITY 2.0

## 1. Unified Player Model
```typescript
interface GuestProfile {
  name: string;
  avatar: string;
  level: number;
  xp: number;
  wins: number;
  gamesPlayed: number;
  winStreak: number;
  selectedTitle?: string;
  stats: {
    totalPlayTimeMinutes: number;
    favoriteCategory: string;
    perfectRounds: number;
    rematchesPlayed: number;
  };
}
```
- **Progression**: Dynamic XP curve from Lv 1 to 100 with unlockable titles and emoji avatars.
- **Privacy by Design**: 0 PII stored; 100% client and guest friendly.
