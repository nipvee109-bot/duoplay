# ⚙️ DUOPLAY — PHASE 60 QUESTION SESSION ENGINE

## 1. Architecture
- `src/games/utils/questionSessionEngine.ts` maintains an in-memory session object tracking `usedQuestionIds`.
- **Anti-Immediate Repetition**: Filters out any previously served question in the active session.
- **Pool Exhaustion Handling**: Resets the pool smoothly with a new iteration counter when all 200 questions have been served.
- **Deterministic Option Shuffling**: Shuffles multiple-choice option order based on a round hash seed, ensuring all multiplayer clients display identical options while avoiding static answer slot bias.
