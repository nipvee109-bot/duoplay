# 🔁 DUOPLAY — PHASE 47 REMATCH & STATE CLEANSING AUDIT

## 1. Rematch Workflow
When a game reaches `finished` status, the host can trigger `switchGame` (or rematch).

```
[Game Finished] ──> [Host clicks Rematch] ──> [State Cleansing] ──> [Round 1 Started]
```

## 2. State Cleansing Verification
| State Variable | State Before Rematch | State After Rematch | Verification |
|---|---|---|---|
| `status` | `finished` | `playing` | ✅ Reset |
| `gamePhase` | `finished` | `starting` | ✅ Reset |
| `currentRound` | `10` | `1` | ✅ Clean Slate |
| `answers` | `{ p1: '...', p2: '...' }` | `{}` | ✅ 100% Purged |
| `submittedPlayers` | `['p1', 'p2']` | `[]` | ✅ 100% Purged |
| `revealed` | `true` | `false` | ✅ Reset |

## 3. Rapid Double-Click Protection
- Rapid concurrent calls to `switchGame` resolve idempotently without state duplication or round skipping.
