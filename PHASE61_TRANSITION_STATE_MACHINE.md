# ⚙️ DUOPLAY — PHASE 61 TRANSITION STATE MACHINE

## 1. State Machine Transitions
```
[WAITING] (In Lobby, Choosing Game, Ready Check)
    │
    ▼ (Host clicks Start Game)
[STARTING] (Countdown Animation)
    │
    ▼
[PLAYING] (Active Match)
    │
    ▼ (Round loop: Answering / Revealing)
[FINISHED] (Game Result & Leaderboard)
    │
    ├──► [Play Again] ──────► [STARTING] ──► [PLAYING]
    │
    ├──► [Select Game] ─────► [WAITING]
    │
    └──► [Return to Lobby] ──► [WAITING]
```

## 2. Transition Locks & Safety
- Transitions are protected by debounce locks to prevent double-clicks or race conditions.
- Direct jump from `FINISHED` to `PLAYING` without resetting game state is blocked.
