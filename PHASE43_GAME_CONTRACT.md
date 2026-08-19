# 📜 DUOPLAY — PHASE 43 UNIVERSAL GAME CONTRACT SPECIFICATION

## 1. Game State Lifecycle Contract
1. **Definition & Metadata**: `id`, `name`, `desc`, `category`, `minPlayers`, `maxPlayers`, `tags`, `archetype`.
2. **Lifecycle Methods**:
   - `createState(gameId, options)`
   - `startRound(roomId, roundIndex)`
   - `submitAction(roomId, playerId, actionPayload)`
   - `resolveRound(roomId)`
   - `buildResults(scores, roundHistory)`
   - `rematch(roomId)`
   - `recoverState(roomId, playerId)`
3. **Safety Guarantee**: 100% pure function state transformations without side-effect state leakage.
