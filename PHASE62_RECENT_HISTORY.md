# PHASE 62 — RECENT HISTORY & EXHAUSTION MANAGEMENT ⏳

## 1. Sliding Window History Queue
To guarantee variety without causing unbounded memory growth, `ContentPoolService` maintains a bounded queue of recently served item IDs:
- **Scope**: Keyed by `${roomId}:${gameId}`
- **Capacity**: `MAX_RECENT_HISTORY = 50`
- **Eviction Strategy**: First-In, First-Out (FIFO) sliding window.

## 2. Graceful Pool Exhaustion Protocol
When a game with a small or medium pool is played repeatedly:
1. `available = filteredPool.filter(id => !recentIds.includes(id))`
2. If `available.length < roundCount`:
   - `recentIds = []` (History reset)
   - `available = [...filteredPool]`
   - Shuffle occurs with the new match seed.
3. **Zero Deadlocks**: The engine is mathematically guaranteed to return the exact requested round count at all times.
