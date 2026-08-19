# 🔧 DUOPLAY — PHASE 46 GAME REGISTRY FIX

## 1. Source of Truth Architecture
The single source of truth for the DuoPlay catalog is `src/games/gameDefinitions.ts`.

### Updated Registry Schema (`GameDefinitionFull`)
```typescript
export interface GameDefinitionFull extends GameDefinition {
  status?: 'PRODUCTION' | 'CANARY' | 'STAGING' | 'DISABLED' | 'RETIRED';
  version?: string;
  genre?: string;
  duration?: { min: number; max: number };
  supportsRealtime?: boolean;
  supportsRecovery?: boolean;
  supportsRematch?: boolean;
}
```

## 2. Roster Breakdown
- **Base Production Games (57)**: All status `PRODUCTION`.
- **Phase 44 Promoted Games (3)**:
  - `brain-rush` (Brain / Quiz, 2-10 players) — `status: 'PRODUCTION'`
  - `who-is-lying` (Social Deduction, 3-10 players) — `status: 'PRODUCTION'`
  - `beat-tap` (Rhythm / Reflex, 2-8 players) — `status: 'PRODUCTION'`
- **Phase 45 Promoted Games (4)**:
  - `sketch-and-guess` (Drawing / Party, 3-12 players) — `status: 'PRODUCTION'`
  - `reaction-duel-pro` (Fast Duel, 2 players) — `status: 'PRODUCTION'`
  - `wrong-answer-wins` (Humor / Party, 3-12 players) — `status: 'PRODUCTION'`
  - `target-rush` (Speed / Tapping, 2-8 players) — `status: 'PRODUCTION'`
- **Canary Staging Games (3)**:
  - `puzzle-relay` (Co-op Puzzle, 2-6 players) — `status: 'CANARY'`
  - `bluff-master-2` (Betting / Trivia, 3-10 players) — `status: 'CANARY'`
  - `code-breaker` (Logical Deduction, 2-6 players) — `status: 'CANARY'`

## 3. Query Helper Functions
- `getProductionGames()`: Returns all built-in games where `status === 'PRODUCTION'` plus user custom games.
- `getCanaryGames()`: Returns only games where `status === 'CANARY'`.
- `getAllGames()`: Public alias to `getProductionGames()` so public UI views never leak Canary games.
- `getAllGamesIncludingCanary()`: Admin-only function to inspect all 67 registered entries.
