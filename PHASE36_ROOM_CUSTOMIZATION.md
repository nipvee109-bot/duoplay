# ⚙️ DUOPLAY — PHASE 36 ROOM CUSTOMIZATION REPORT

## 1. Customization Architecture
- **Configurable Settings**:
  - `gameType`: Pre-selected from 57 games or Random Game.
  - `maxRounds`: Configurable from 3 to 20 rounds (defaults to standard game round limit).
  - `timer`: Configurable turn timer limits.
  - `allowRematch`: Enabled by default for seamless replay.
- **Authority Barrier**: Only the room Host is permitted to start the game, configure rules, or change rounds.
- **Safety Fallbacks**: Default values are automatically injected if custom settings are omitted.
