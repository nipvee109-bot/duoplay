# 🔒 DUOPLAY — PHASE 61 CROSS-GAME ISOLATION & CLEANUP

## 1. Isolation Guarantees
- **No Canvas Stroke Leakage**: Drawing canvas buffers and data URLs are cleared on unmount.
- **No Ghost Timers**: All `setInterval` / `setTimeout` references are cleared in component cleanup hooks (`useEffect` cleanup return functions).
- **No Input Field Carryover**: Answer submission inputs and textareas are reset on game transition.
- **No Audio Loop Carryover**: Sound playback instances are stopped when routing away from a game.
- **Dedicated Game Router**: `src/pages/games/GameRouter.tsx` loads the exact matching game component based on `room.gameType` and unmounts the previous component cleanly.
