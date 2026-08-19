# 🔌 DUOPLAY — PHASE 61 RECONNECT & MULTIPLAYER RESILIENCE

## 1. Reconnection During Multi-Game Transitions
- If a player's network drops during:
  - **Results Screen**: Reconnecting player automatically syncs to latest room state and sees the match leaderboard.
  - **Game Selection in Lobby**: Reconnecting player sees the newly selected game and can click "Ready".
  - **Starting Countdown**: Reconnecting player catches the countdown timer and joins the match immediately.
- **Host Disconnection**: If the Host leaves or drops off, Host Migration automatically assigns the next active player as Host, enabling the party to select the next game without interruption.
