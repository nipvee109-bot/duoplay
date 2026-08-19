# 📈 DUOPLAY — PHASE 39 CAPACITY PLANNING SPECIFICATION

## 1. Measured vs Safe vs Estimated Capacity

- **Maximum Measured Capacity**: 25 Concurrent Rooms, 100 Simultaneous Synthetic Players `[MEASURED]`.
- **Safe Operating Capacity**: 100 Concurrent Rooms, 500 Concurrent Active Players `[ESTIMATED]`.
- **Infrastructure Limit Threshold**: Single Firebase Realtime Database shard handles up to 200,000 concurrent connections, providing over 100x headroom.
