# 📜 DUOPLAY — PHASE 59 INTERACTION CONTRACTS

## 1. Canvas Drawing Contract
- **Actor Role**: Receives secret prompt, renders continuous strokes via Pointer/Touch events, can adjust color/brush size.
- **Guesser Role**: Views synchronized strokes, types guesses in live chat.

## 2. Target Rush Contract
- **Player Role**: Scans 2D arena for appearing targets, taps targets to register hits, tracks combos.
- **Host Role**: Synchronizes round duration and transitions to results upon round timeout.

## 3. Beat Tap Contract
- **Player Role**: Taps 4 lane triggers upon note arrival at hit line, builds combo streaks.
- **Accuracy Scoring**: Perfect (+50 pts), Great (+25 pts), Miss (0 pts + Combo Reset).

## 4. Duel & Prediction Contract
- **Player Role**: Submits secret choice (Rock/Paper/Scissors, Higher/Lower, Dice Roll).
- **Showdown**: Instant simultaneous reveal across all connected clients with automated win/tie determination.
