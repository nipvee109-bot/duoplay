# 🔔 DUOPLAY — PHASE 40 NOTIFICATION CENTER

## 1. Unified Notification Pipeline (`notificationService.ts`)
- **Notification Types**: `invite`, `friend_request`, `achievement`, `level_up`, `challenge`, `system`.
- **Badge Indicators**: Integrated dynamic counters in Navbar, BottomNav, and Friends tabs.
- **Deduplication**: In-memory and storage queue bounded to 30 items with mark-as-read acknowledgement.
