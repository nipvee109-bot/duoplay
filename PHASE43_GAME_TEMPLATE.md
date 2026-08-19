# 🧩 DUOPLAY — PHASE 43 NEW GAME SCAFFOLD TEMPLATE

## 1. Modular Game Blueprint
```typescript
export interface UniversalGameModule {
  id: GameType;
  metadata: GameDefinitionFull;
  getQuestions: (count: number) => UniversalQuestion[];
  validateAction: (action: unknown) => boolean;
  scoreAction: (action: unknown, context: unknown) => number;
}
```
- **Structure**: Reusable archetype engines powered by rich content pools in `src/games/content/gameData.ts`.
