# 🚩 DUOPLAY — PHASE 46 FEATURE FLAGS GOVERNANCE

## 1. Feature Flag Alignment
Feature flags ensure that the 7 promoted games are fully enabled in Production, while the 3 Canary games remain safely gated.

| Game ID | Game Name | Feature Flag | Target Status | Feature Flag State |
|---|---|---|---|---|
| `brain-rush` | Brain Rush 🧠 | `game_wave1_brain_rush` | PRODUCTION | `ENABLED (100%)` |
| `who-is-lying` | Who Is Lying? 🕵️ | `game_wave1_who_is_lying` | PRODUCTION | `ENABLED (100%)` |
| `beat-tap` | Beat Tap 🎵 | `game_wave1_beat_tap` | PRODUCTION | `ENABLED (100%)` |
| `sketch-and-guess` | Sketch & Guess 🎨 | `game_wave1_sketch_guess` | PRODUCTION | `ENABLED (100%)` |
| `reaction-duel-pro` | Reaction Duel Pro ⚡ | `game_wave1_reaction_pro` | PRODUCTION | `ENABLED (100%)` |
| `wrong-answer-wins` | Wrong Answer Wins 😂 | `game_wave1_wrong_answer` | PRODUCTION | `ENABLED (100%)` |
| `target-rush` | Target Rush 🎯 | `game_wave1_target_rush` | PRODUCTION | `ENABLED (100%)` |
| `puzzle-relay` | Puzzle Relay 🧩 | `game_wave1_puzzle_relay` | CANARY | `GATED / STAGING (Admin Only)` |
| `bluff-master-2` | Bluff Master 2.0 🃏 | `game_wave1_bluff_master` | CANARY | `GATED / STAGING (Admin Only)` |
| `code-breaker` | Code Breaker 🔐 | `game_wave1_code_breaker` | CANARY | `GATED / STAGING (Admin Only)` |

## 2. Rollback Safety
- Any promoted game can be reverted to `DISABLED` in $< 10\text{ms}$ via Admin Panel or flag toggle without requiring a deployment restart.
- Canary games are prevented from automatic promotion.
