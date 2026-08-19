# 📦 DUOPLAY — PHASE 40.1 DATA SYNC & ADMIN INVENTORY REPORT

## 1. Realtime Sync & Admin Infrastructure Inventory
- **Realtime Sync Endpoints**:
  - `profileService.ts` / `/users/$uid`: Profile, XP, Level, Stats.
  - `friendService.ts` / `/friends/$uid`: Friends roster and incoming requests.
  - `partyService.ts` / `/parties/$partyCode`: Live party membership and owner state.
  - `presenceService.ts` / `/presence/$playerId`: Online, in-lobby, in-game, offline heartbeat.
  - `RoomService.ts` / `/rooms/$roomId`: Multi-player synchronized room state.
- **Admin Control Plane**:
  - `adminAuthService.ts`: Firebase Auth Custom Claims (`auth.token.admin === true`), role verification, session management.
  - `adminUserService.ts`: User Search, Suspend, Ban, Unban, Cascade Deletion.
  - `reportService.ts`: Player misconduct reporting & moderation queue.
  - `adminAuditLogs/`: Immutable action ledger recording admin actions, reasons, and timestamps.
