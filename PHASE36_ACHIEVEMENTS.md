# 🎖️ DUOPLAY — PHASE 36 ACHIEVEMENTS & REWARDS SYSTEM REPORT

## 1. Achievement Engine Architecture (`src/services/achievementService.ts`)
- **Total Registered Achievements**: 30+ across 4 tiers (`common`, `rare`, `epic`, `legendary`).
- **Idempotency & Anti-Duplicate Unlock**: `unlock(id)` checks current unlock ledger prior to dispatching XP or UI toast rewards.
- **Progression Hooks**:
  - `checkAll()` monitors games played, win streak, reaction count, custom game creation, and game night victories.
  - Automatically awards XP and triggers level-up fanfare when requirements are satisfied.
