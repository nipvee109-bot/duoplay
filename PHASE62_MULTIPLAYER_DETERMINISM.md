# PHASE 62 — MULTIPLAYER DETERMINISM & CACHING 🌐

## 1. Zero-Variance Multiplayer Synchronization
To prevent desynchronization where Player 1 sees Question A while Player 2 sees Question B:
- The match seed is formed deterministically: `hashSeed(`${roomId}_${matchId}_${gameId}`)`.
- `ContentPoolService` caches match payload in `matchCache` under `${roomId}:${matchId}`.
- When any client queries the service for an active `matchId`, the identical sequence and option positions are returned immediately.
- Option order is randomized per question using seeded PRNG so the correct answer is not in a predictable index for any player, while remaining identical across all players in that room.
