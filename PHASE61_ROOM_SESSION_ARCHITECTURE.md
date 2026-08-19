# 🏛️ DUOPLAY — PHASE 61 ROOM SESSION ARCHITECTURE

## 1. Room Session vs Game Session
DuoPlay cleanly separates the persistent **Room Session** from the transient **Game Session**:

### Room Session (Persistent Across Matches)
- `roomId`: Permanent UUID for the party.
- `roomCode`: 6-character room code shared with friends.
- `hostId`: Current room leader (supports seamless host migration if leader disconnects).
- `players`: Map of connected players, avatars, and party memberships.
- `scoreMode`: `'per_game'` (resets match points) or `'party_total'` (accumulates overall party points).
- `partyScores`: Map of lifetime accumulated points across all games in this room session.
- `gameHistory`: List of past games, winners, scores, and completion timestamps.

### Game Session (Transient per Match)
- `gameType`: Active game archetype (e.g. `target-rush`).
- `currentRound` & `maxRounds`: Round counters for the active match.
- `currentQuestion`: Dynamic or procedural question payload.
- `answers` & `submittedPlayers`: Active round submission maps.
- `scores`: Match-specific scoreboard.
- `gamePhase`: `waiting` ➔ `starting` ➔ `playing` ➔ `answering` ➔ `revealing` ➔ `finished`.
