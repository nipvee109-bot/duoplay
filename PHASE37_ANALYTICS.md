# 📊 DUOPLAY — PHASE 37 SOCIAL TELEMETRY & ANALYTICS TAXONOMY

## 1. Social Event Mapping

| Event Name | Trigger Context | Payload |
|---|---|---|
| `friend_request_sent` | Player sends a friend request | `{ targetPlayerName }` |
| `friend_removed` | Player removes a friend from list | `{}` |
| `party_created` | Player forms a party | `{ partyId, partyCode }` |
| `party_joined` | Player joins existing party | `{ partyCode }` |
| `party_left` | Player departs party | `{ partyId }` |
| `room_chat_sent` | Player sends a room chat message | `{ roomId }` (Zero text content logged) |
| `player_blocked` | Player blocks another user | `{ targetPlayerId }` |
| `player_reported` | Player submits a moderation report | `{ targetPlayerId, reason }` |
