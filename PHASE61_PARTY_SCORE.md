# 🏆 DUOPLAY — PHASE 61 PARTY SCOREBOARD & SETTINGS

## 1. Score Modes
- **Per Game (`per_game`)**: Each match starts with a clean 0–0 slate.
- **Party Total (`party_total`)**: Points accumulate cumulatively across every game played in the room session.

## 2. Party Score Invariants
- When switching from Game A to Game B, Game A match points are archived into `room.gameHistory` and added to `room.partyScores`.
- Game B initializes with fresh match scores `scores = { [pId]: 0 }` so match-specific logic is never polluted by prior scores.
