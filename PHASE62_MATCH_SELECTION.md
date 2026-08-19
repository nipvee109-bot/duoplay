# PHASE 62 — MATCH SELECTION & DETERMINISTIC SLICING 🎯

## 1. Match Generation Pipeline
When a game starts or "Play Again" is triggered:
1. `matchId` is created (e.g. `match_1723820491_a8f9`).
2. `ContentPoolService.createMatchContent` takes the full pool and filters out IDs present in the room's `recentHistoryMap`.
3. If the available candidate pool has fewer items than `roundCount`, the history is recycled to prevent starvation.
4. Candidates are deterministically shuffled with composite seed `roomId_matchId_gameId`.
5. The first `roundCount` questions are extracted.
6. For multiple-choice questions, option arrays are shuffled with seeded random per question (`questionSeed_opts`).
7. Resulting match content is cached and dispatched to all connected players.

## 2. Play Again Flow Comparison

| Metric | Phase 61 (Legacy) | Phase 62 (Upgraded) |
| :--- | :--- | :--- |
| **Match 1 (Round 1–10)** | Sliced index [0..9] | Seeded subset A [10 unique] |
| **Play Again Trigger** | Reset round index to 0 | Generate new `matchId` |
| **Match 2 (Round 1–10)** | Sliced index [0..9] (100% Repeat) | Seeded subset B [10 fresh unique] (0% Repeat) |
| **Match 3 (Round 1–10)** | Sliced index [0..9] (100% Repeat) | Seeded subset C [10 fresh unique] (0% Repeat) |
