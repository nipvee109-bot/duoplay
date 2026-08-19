# 💬 DUOPLAY — PHASE 37 ROOM CHAT & ISOLATION REPORT

## 1. Room Chat Architecture (`src/services/chatService.ts`)
- **Room Scoping**: Messages are keyed strictly under `/chats/$roomId/$msgId`. Zero cross-room data leakage.
- **Message Constraints**:
  - Max text length: 200 characters (enforced in client & `database.rules.json`).
  - Rate limiting: 800ms cooldown per message.
- **Moderation & Filter**: Automatically filters messages sent by blocked players.
- **Ephemeral Storage**: Retains max 50 recent messages in memory/local storage per room.
