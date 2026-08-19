# 🏛️ DUOPLAY — PHASE 37 SOCIAL DATA ARCHITECTURE

## 1. Social Topology & Scoped Listeners
- **Scoped Subscriptions**: Clients only subscribe to `/chats/$roomId` and their own active `/presence` node. No unbounded global listeners.
- **Data Models**:
  - `FriendEntry`: `{ name, avatar, level, status, addedAt }`
  - `FriendRequest`: `{ id, fromName, fromAvatar, fromLevel, toName, timestamp }`
  - `PlayerPresence`: `{ playerId, name, avatar, status, lastSeen, roomId, gameId }`
  - `Party`: `{ partyId, partyCode, ownerId, ownerName, members, status, createdAt }`
  - `ChatMessage`: `{ id, roomId, senderId, senderName, senderAvatar, text, timestamp }`
  - `PlayerReport`: `{ id, targetPlayerId, reporterName, reason, details, timestamp }`
