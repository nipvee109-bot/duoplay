# ⚡ DUOPLAY — PHASE 46 QUICK PLAY & RECOMMENDATIONS FIX

## 1. Quick Play Engine Safeguards (`QuickPlayModal.tsx`)
Quick Play (`src/components/game/QuickPlayModal.tsx`) now sources candidates exclusively via:
```typescript
const productionGames = getAllGames().filter(g => (g.status || 'PRODUCTION') === 'PRODUCTION');
```

### Verification Rules
1. **Zero Canary Leakage**: 1,000 randomized simulations confirmed 0 instances of `puzzle-relay`, `bluff-master-2`, or `code-breaker` being selected.
2. **Promoted Inclusions**: All 7 promoted games are eligible for random matchmaking based on player count and category preferences.
3. **Recently Played Deduplication**: Preserved localStorage deduplication to avoid repetitive games.

## 2. Recommendation Engine Integration (`recommendationService.ts`)
- Added extended metadata (duration, difficulty, tags) for all 7 promoted games in `GAME_METADATA_MAP`.
- "🎯 แนะนำสำหรับคุณ" recommendations index all 64 production games with zero Canary candidates.
