# 🔄 DUOPLAY — PHASE 61 MULTI-GAME FLOW & USER JOURNEY

## 1. Seamless In-Room Flow
```
CREATE ROOM
     │
     ▼
LOBBY (Persistent Room ID & Code)
     │
     ▼ [Host Starts]
PLAY GAME 1 (e.g. Thai Culture Quiz)
     │
     ▼ [Game Ends]
GAME RESULTS (Match Winner + Party Total Leaderboard)
     │
     ├──► [Play Again] ──────► Resets Game 1 ──────► REPLAY (Same Room)
     │
     ├──► [Change Game] ─────► Game Selector Modal ─► LOBBY (New Game Selected)
     │                                                     │
     │                                                     ▼ [Host Starts]
     │                                               PLAY GAME 2 (e.g. Target Rush)
     │
     ├──► [Random Next Game] ─► Selects Random ──► LOBBY (Random Game Selected)
     │
     └──► [Return to Lobby] ─► LOBBY (Shows Cumulative Party Scores & History)
```

## 2. Invariant Rules
- The **Room Code** NEVER changes between games.
- Guests do NOT need to re-scan QR codes or re-type room codes.
- All players transition together smoothly via real-time WebSocket / RTDB synchronization.
