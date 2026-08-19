# 🟢 DUOPLAY — PHASE 37 REALTIME PRESENCE REPORT

## 1. Presence System Architecture (`src/services/presenceService.ts`)
- **Status States**:
  - `online`: Active on DuoPlay.
  - `in_lobby`: In room waiting lobby (`roomId` attached).
  - `in_game`: Actively playing (`roomId` & `gameId` attached).
  - `offline`: Session closed or tab unloaded.
- **Heartbeat & Disconnect**:
  - 30-second interval heartbeat keeps timestamp fresh.
  - Firebase `onDisconnect()` hook automatically sets status to `offline` upon abrupt network interruption.
