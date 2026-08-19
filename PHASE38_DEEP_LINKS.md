# 🔗 DUOPLAY — PHASE 38 DEEP LINKING & URL ROUTING REPORT

## 1. Supported Deep Link Handlers
- **`/join?code=XXXXXX`**: Direct room join with pre-populated 6-char room code.
- **`/friends`**: Opens Friends Hub directly.
- **`/profile/:playerId`**: Inspects specific player profile stats.
- **`/games/:gameId`**: Opens game details with direct "สร้างห้อง" launcher.
- **`/custom/:id`**: Loads custom community game cards directly into game engine.
- **Validation**: Invalid or expired codes route gracefully to `/` or display descriptive error toasts.
