# 🛡️ DUOPLAY — PHASE 37 SOCIAL SAFETY, BLOCK & REPORT REPORT

## 1. Safety Systems (`src/services/reportService.ts`)
- **Block System**:
  - `blockPlayer(playerId)` hides all messages and friend requests from the blocked user.
  - Synchronized via `duoplay_blocked_updated` custom event.
- **Report System**:
  - Categories: `spam`, `offensive`, `harassment`, `inappropriate_name`, `other`.
  - Stored in `/reports` with root `.read: false` lock in `database.rules.json` to preserve reporter confidentiality.
