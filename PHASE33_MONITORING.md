# 📡 DUOPLAY — PHASE 33 MONITORING & OBSERVABILITY REPORT

## 1. Error Monitoring Architecture (`src/services/errorMonitoring.ts`)
- **Global Error Interception**: Automatically catches `window.addEventListener('error')` and `window.addEventListener('unhandledrejection')`.
- **In-Memory & Storage Ring Buffer**: Keeps the latest 20 sanitized error reports in client `localStorage` under `duoplay_error_logs` for diagnostic export.
- **Production Guarding**: Console logging restricted strictly to `import.meta.env.DEV` to keep production browser console clean of debug noise.
- **Telemetry Event Dispatching**: Transmits anonymized crash codes to `analyticsService.track('ERROR', ...)` for aggregation.

---

## 2. Telemetry & Analytics Surface (`src/services/analyticsService.ts`)
- **Game Lifecycle Events**: Tracks `GAME_START`, `ROUND_ADVANCE`, `GAME_FINISH`, `REMATCH_START`, `ROOM_LEAVE`.
- **Player Engagement**: Tracks session length, game archetype popularity, and error frequencies.
