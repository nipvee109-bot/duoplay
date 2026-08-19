# 🎮 DUOPLAY — PHASE 61 GAME SESSION ARCHITECTURE

## 1. Game Session Lifecycle
1. **Initialization (`selectGame` / `playAgain`)**:
   - Resets round counter to 1.
   - Clears `currentQuestion`, `answers`, and `submittedPlayers`.
   - Resets per-match `scores` to 0.
   - Preserves `roomId`, `players`, `partyScores`, and `gameHistory`.
2. **Execution (`startGame` ➔ `nextRound`)**:
   - Host generates and synchronizes deterministic question / payload.
   - Players submit actions / answers.
3. **Termination (`finishGame`)**:
   - Calculates match winner.
   - Commits match result to `room.gameHistory`.
   - Appends match scores to `room.partyScores`.
   - Sets `room.status = 'finished'`.
