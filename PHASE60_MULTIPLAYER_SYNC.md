# 🌐 DUOPLAY — PHASE 60 MULTIPLAYER SYNCHRONIZATION

## 1. Synchronization Guarantees
- **Host-Authoritative Questions**: The room host generates the question/round data via `useHostRoundTransition` and commits to Firebase RTDB `currentQuestion`.
- **Option Order Consistency**: Multiple choice options are shuffled with deterministic seeding so all connected guests observe identical options in identical visual positions.
- **Drawing Stream Efficiency**: Drawing canvas snapshots are compressed and synchronized on stroke end, avoiding high-frequency network write bottlenecks.
