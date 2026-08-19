# PHASE 62 — CONTENT POOL SERVICE ⚙️

## 1. Service Overview
`ContentPoolService` (`src/services/contentPoolService.ts`) is the unified, high-performance content engine managing question banks, drawing prompt pools, word databases, and procedural generators across all 67 games.

## 2. API Contract

```typescript
interface MatchContentConfig {
  gameId: string;
  roomId: string;
  matchId: string;
  roundCount?: number;
  category?: string;
  difficulty?: string;
  recentIds?: string[];
}

class ContentPoolService {
  public static getInstance(): ContentPoolService;
  public getContentModel(gameId: string): ContentModelType;
  public getPool(gameId: string): UniversalQuestion[];
  public getPoolSize(gameId: string): number;
  public createMatchContent(config: MatchContentConfig): UniversalQuestion[];
  public resetRoomHistory(roomId: string, gameId?: string): void;
  public validatePool(gameId: string): PoolValidationResult;
}
```

## 3. Key Algorithmic Implementations
- **Seeded Fisher-Yates Shuffle**: Powered by 32-bit Murmur/FNV-1a PRNG.
- **Recent History Sliding Window**: Tracks the last 50 served item IDs per `roomId:gameId`.
- **Match Cache**: Stores exact match configurations per `roomId:matchId` for idempotent queries across multiple clients.
- **Graceful Pool Exhaustion**: Automatically flushes session history and recycles the full pool when remaining items < requested round count.
