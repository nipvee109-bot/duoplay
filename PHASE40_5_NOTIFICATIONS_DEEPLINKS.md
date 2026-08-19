# 🔔 DUOPLAY — PHASE 40.5 NOTIFICATIONS & DEEP LINKS AUDIT

## 1. Deep Link Routing
- `/room/:roomId/lobby`: Direct join into room lobby.
- `/friends`: Direct navigation into social friends manager.
- `/profile/:playerId`: Direct view of user profile and stats.
- `/admin/login`: Direct access to production admin portal.
- **Handling**: Invalid or expired codes route gracefully to `/join` with informative error toast.
