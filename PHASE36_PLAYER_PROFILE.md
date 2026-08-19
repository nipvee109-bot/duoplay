# 👤 DUOPLAY — PHASE 36 PLAYER PROFILE & IDENTITY REPORT

## 1. Feature Architecture (`src/services/profileService.ts`)
- **Data Model**: `GuestProfile` (Name, Avatar, Level, XP, Wins, WinStreak, SelectedTitle, Stats).
- **Avatars**: 18 curated emoji avatars (`AVATAR_OPTIONS`).
- **Titles**: 8 unlockable progression titles (`UNLOCKABLE_TITLES`).
- **Privacy Standard**: 0 collection of real names, emails, phone numbers, or addresses.
- **Persistence**: Instant local storage sync + cross-tab synchronization via `duoplay_profile_updated` custom event.
