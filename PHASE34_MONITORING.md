# 📡 DUOPLAY — PHASE 34 PRODUCTION MONITORING & OBSERVABILITY

## 1. Client-Side Error Interception (`src/services/errorMonitoring.ts`)
- Global `window.addEventListener('error')` and `window.addEventListener('unhandledrejection')` listeners capture unhandled runtime exceptions.
- Keeps an in-memory ring buffer (up to 20 entries) persisted in `localStorage` under `duoplay_error_logs` for instant diagnostic inspection.
- Production console silence: `console.error` logs are suppressed in production builds to maintain a clean browser console.

---

## 2. Telemetry & Metric Dispatching (`src/services/analyticsService.ts`)
- Captures game start, round transition latency, completion rates, error events, and rematch counts.
- Transmits lightweight event payloads without blocking UI threads.
