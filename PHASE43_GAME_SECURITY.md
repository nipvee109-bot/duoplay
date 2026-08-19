# 🔒 DUOPLAY — PHASE 43 GAME FACTORY SECURITY & ANTI-EXPLOIT

## 1. Factory Security Controls
- **Client Action Sanitization**: Input validation predicates prevent payload injection.
- **Server Score Authoring**: Host computes scores and dispatches state updates; client score spoofing rejected.
- **Privilege Separation**: Zero access to admin APIs from game actions.
