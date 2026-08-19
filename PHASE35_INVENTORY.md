# 📦 DUOPLAY — PHASE 35 POST-LAUNCH MONITORING & ANALYTICS INVENTORY

## 1. System Topology & Observability Surface
- **Frontend Architecture**: React 19 + TypeScript + Vite 8 + TailwindCSS 4
- **Multiplayer Cloud Infrastructure**: Firebase Realtime Database (`time-banana` cluster, `asia-southeast1`)
- **Offline / Local Fallback**: `LocalRoomService.ts` (`BroadcastChannel` + `localStorage`)
- **57 Games Roster**: All 57 games operational across Groups A through K
- **Observability Layer**:
  - `errorMonitoring.ts`: Global runtime error and unhandled promise rejection interception with localStorage diagnostic ring buffer.
  - `analyticsService.ts`: Privacy-by-design anonymous event telemetry tracking lifecycle, game completions, retries, and errors.
  - `feedbackService.ts`: In-app user feedback pipeline (Bug, Gameplay, UX, Performance, Feature Request).
  - `reportService.ts` / `moderationService.ts`: Safety reporting and abusive player blocking.
  - `rateLimitService.ts`: Chat and room creation rate limiting.

---

## 2. Telemetry Event Taxonomy
- `session_start`
- `room_create` / `room_join` / `room_leave`
- `game_start` / `round_complete` / `game_complete` / `rematch`
- `player_disconnect` / `player_reconnect` / `host_migration`
- `error` / `feedback_submitted`

---

## 3. Privacy & Security Perimeter
- Zero collection of passwords, private chat transcripts, or sensitive personal data.
- User identity keyed via anonymous session UUIDs.
- Sensitive collections (`/reports`, `/moderation`, `/feedback`) protected with root `.read: false`.
