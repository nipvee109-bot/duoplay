# 📱 DUOPLAY — PHASE 38 APP RESUME & BACKGROUND LIFECYCLE

## 1. Background / Sleep / Resume Handling
- **`visibilitychange` & `focus` Listeners**: When browser tab wakes up from sleep or user returns from app-switch, presence status is refreshed to `online` or `in_game`.
- **Session Integrity Check**: Validates whether current room was closed during background sleep; if closed, gracefully redirects to Lobby or Home with user notification.
