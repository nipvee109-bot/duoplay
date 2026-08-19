# ⚡ DUOPLAY — PHASE 37 SOCIAL REALTIME PERFORMANCE & SCALABILITY

## 1. Scoped Subscription Architecture
- **Zero Global Presence Floods**: Clients only subscribe to their own presence node and active friends list.
- **Room-Scoped Chat Subscriptions**: Listeners are attached strictly to the current `roomId` and automatically detached upon component unmount.
- **Memory Optimization**: In-memory message queues and notification lists capped at 30–50 items per client.
