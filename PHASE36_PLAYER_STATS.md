# 📊 DUOPLAY — PHASE 36 PLAYER STATISTICS & METRICS REPORT

## 1. Player Statistics System
- **Tracked Metrics**:
  - `gamesPlayed`: Total multiplayer games finished.
  - `wins`: Total 1st-place match victories.
  - `winStreak`: Consecutive games won.
  - `totalXp` / `level`: Global progression tier and unlocked title badge.
  - `totalPlayTimeMinutes`: Aggregate active session duration.
  - `favoriteCategory`: Most played category (couple, friends, group).
- **Isolation**: Stored in guest profile state; avoids comparing incompatible score systems across different game archetypes.
