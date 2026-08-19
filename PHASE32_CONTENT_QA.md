# 🎲 DUOPLAY — PHASE 32 DYNAMIC CONTENT & VARIETY QA REPORT

## 1. Content Randomization & Entropy Summary
- **Dynamic Content Games**: 53 / 57
- **Total In-Session Rounds Evaluated**: 53,000 Rounds
- **In-Session Duplicate Rate**: **0.0%** (Zero repeat within single game session)
- **Rematch Round 1 Entropy**: **100% Unique** across 100 consecutive session pairs
- **Quiz Option Position Shuffling**: Active across all trivia / quiz games

---

## 2. Archetype Content Diversity Breakdown

| Archetype | Representative Games | Content Generation Mechanism | Round Progression Diversity |
|---|---|---|---|
| **Speed Math** | `fast-math` | 12 Procedural Variants (Multiplication, Division, Parentheses, etc.) | 0 Consecutive Variant Repeats; difficulty scales with round number |
| **Choice / Opinion** | `this-or-that`, `would-you-rather` | Curated 50+ question banks with session-order shuffle | High entropy; zero repeat across 10-round session |
| **Personal Prompt** | `guess-my-answer`, `who-knows-better` | Categorized question bank (Couple, Friends, Deep, Funny, Random) | Rotates target players and question categories smoothly |
| **Speed Reflex** | `color-clash`, `fastest-finger` | Procedural Stroop effect colors & timed challenges | Unpredictable font/color combinations per round |
| **Word Stacking** | `word-chain`, `reverse-words` | Dictionary-backed procedural starter words & reverse strings | Fresh starter word per round / timeout |
| **Party Challenge** | `five-second`, `charades` | 50+ challenges / 100+ words classified by category & difficulty | Shuffled order with zero repeats |
