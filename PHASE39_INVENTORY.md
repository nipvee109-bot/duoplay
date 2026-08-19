# 📦 DUOPLAY — PHASE 39 SCALE & INFRASTRUCTURE INVENTORY

## 1. Capacity & Resource Inventory
- **Frontend Architecture**: React 19 + TypeScript + Vite 8. All non-home routes lazy loaded.
- **Firebase Infrastructure**: Firebase Realtime Database with granular security rules (`database.rules.json`).
- **Realtime Listener Surface**:
  - `/rooms/$roomId`: Scoped strictly to active room participants.
  - `/chats/$roomId`: Ephemeral chat stream scoped to active room.
  - `/presence/$playerId`: Dedicated presence heartbeat node.
- **Local Fallback Engine**: `LocalRoomService.ts` utilizing `BroadcastChannel` for zero-cost multi-tab synchronization.
- **Quotas & Boundaries**: Write-only reports, scoped presence, rate-limited room creation.
