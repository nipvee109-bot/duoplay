# 🏷️ DUOPLAY — PHASE 46 CATEGORY FIX

## 1. Category Distribution
The 64 production games are distributed across the 3 core platform categories:

| Category | Base (57) Count | Promoted Additions | Final 64 Production Count |
|---|---|---|---|
| **Couple (💕 กับแฟน)** | 13 | 0 | **13 Games** |
| **Friends (😂 กับเพื่อน)** | 20 | 3 (`brain-rush`, `who-is-lying`, `beat-tap`) | **23 Games** |
| **Group / Party (👥 กลุ่ม)** | 24 | 4 (`sketch-and-guess`, `reaction-duel-pro`, `wrong-answer-wins`, `target-rush`) | **28 Games** |
| **Total Built-in Production** | **57** | **7** | **64 Games** |

## 2. Category Tab Filtering
- All category tabs in `src/pages/Home.tsx` and `src/pages/Games.tsx` dynamically filter by `game.category`.
- Switching between tabs updates the grid instantly without layout shift.
