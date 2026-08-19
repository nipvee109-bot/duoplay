# 📐 DUOPLAY — PHASE 36 PRODUCT ARCHITECTURE & FEATURE SPEC

## 1. Feature Specifications & Data Models

### 1.1 Player Profile (`profileService.ts`)
- **Model**: `GuestProfile` (Name, Avatar, Level, XP, Wins, GamesPlayed, Stats)
- **Validation**: Display name 1–25 characters, sanitized against XSS, avatar restricted to allowed emoji set.

### 1.2 Favorites (`favoriteService.ts`)
- **Model**: `string[]` list of unique `GameId`s.
- **Deduplication**: Enforced via Set/Array filtering before storage.

### 1.3 Recently Played (`recentGameService.ts`)
- **Model**: `string[]` ordered by timestamp with automatic 10-item cap.

### 1.4 Categories & Search
- **Taxonomy**: `all`, `couple`, `friends`, `group`, `quick`, `challenge`
- **Search Engine**: Case-insensitive Thai/English substring search with tag matching and instant debounce.

### 1.5 Room Customization
- **Model**: `RoomConfig` (MaxPlayers: 2–12, RoundCount: 3–20, TurnTime: 0–90s)
- **Authority**: Host-only mutation; guests receive read-only broadcast updates.

### 1.6 Invite System
- **Integration**: Web Share API, Clipboard copy, and direct URL join with QR modal.

### 1.7 Results 2.0 (`GameResult.tsx`)
- **Capabilities**: Podium animation, leaderboard, rematch CTA, return to lobby, victory fanfare.

### 1.8 Achievements (`achievementService.ts`)
- **Security**: Unlock conditions evaluated against trusted state events with anti-duplicate locks.

### 1.9 Quick Play
- **Flow**: Instant 1-click room creation with random popular game and quick invite.

### 1.10 Feature Flags (`featureFlagService.ts`)
- **Kill-Switch**: 1-click enable/disable for each of the 10 features without code rollback.
