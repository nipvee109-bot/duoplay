# 📋 DUOPLAY — PHASE 52 TELEMETRY SCHEMA

## 1. Universal Event Record Schema
```typescript
interface AnalyticsRecord {
  event: AnalyticsEvent;      // e.g. 'GAME_STARTED', 'ROOM_CREATED', 'ERROR'
  timestamp: number;          // UTC epoch milliseconds
  sessionId: string;          // Ephemeral anonymous session ID
  url: string;                // Client pathname (e.g. '/games', '/lobby')
  payload: Record<string, any>; // Event-specific metadata
}
```

## 2. Core Event Types
- **Room Lifecycle**: `CREATE_ROOM`, `JOIN_ROOM`, `ROOM_CREATED`, `ROOM_JOINED`, `HOST_MIGRATION`
- **Game Lifecycle**: `GAME_STARTED`, `GAME_COMPLETED`, `GAME_REPLAY`, `ROUND_TRANSITION_SUCCESS`
- **Resilience**: `RECONNECT`, `DISCONNECT`, `GAME_STUCK_DETECTED`, `GAME_RECOVERY_SUCCESS`
- **Errors**: `ERROR`, `STATE_MISMATCH_DETECTED`
