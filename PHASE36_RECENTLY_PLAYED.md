# 🕒 DUOPLAY — PHASE 36 RECENTLY PLAYED GAMES REPORT

## 1. Feature Architecture (`src/services/recentGameService.ts`)
- **Capacity**: Strict 10-game maximum cap (`MAX_RECENT = 10`).
- **Ordering**: Least-Recently-Used (LRU) sorting — most recently played game is placed at index 0.
- **Deduplication**: Automatically removes prior instances before prepending fresh entry.
- **Event Bus**: Dispatches `duoplay_recent_updated` for real-time Home and Games catalog updates.
