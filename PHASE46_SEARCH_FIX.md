# 🔎 DUOPLAY — PHASE 46 SEARCH & DISCOVERY FIX

## 1. Search Indexing
The in-memory search index queries the unified production game list (`getAllGames()`).

### Test Queries for 7 Promoted Games
| Query String | Expected Found Game | Verified Result |
|---|---|---|
| `"Brain"` / `"คิดเร็ว"` | `brain-rush` | ✅ FOUND (Rank 1) |
| `"Lying"` / `"โกหก"` | `who-is-lying` | ✅ FOUND (Rank 1) |
| `"Beat"` / `"จังหวะ"` | `beat-tap` | ✅ FOUND (Rank 1) |
| `"Sketch"` / `"วาด"` | `sketch-and-guess` | ✅ FOUND (Rank 1) |
| `"Duel"` / `"ดวล"` | `reaction-duel-pro` | ✅ FOUND (Rank 1) |
| `"Wrong"` / `"ผิด"` | `wrong-answer-wins` | ✅ FOUND (Rank 1) |
| `"Target"` / `"เป้า"` | `target-rush` | ✅ FOUND (Rank 1) |

### Canary Exclusion in Search
- Query `"puzzle-relay"`: 0 results (Blocked)
- Query `"bluff-master"`: 0 results (Blocked)
- Query `"code-breaker"`: 0 results (Blocked)
