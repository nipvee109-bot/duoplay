# 📡 DUOPLAY — PHASE 39 REALTIME SCALABILITY REPORT

## 1. Scoped Subscription Architecture
- **Isolated Room Streams**: Each game session operates in complete isolation on `/rooms/$roomId`.
- **Ephemeral Chat Teardown**: Chat listeners detached immediately when players leave the room.
- **Heartbeat Throttling**: Presence heartbeats interval locked to 30 seconds to prevent unnecessary network chatter.
